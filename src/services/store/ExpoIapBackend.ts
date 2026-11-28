/**
 * Gerçek mağaza: expo-iap (iOS'ta StoreKit 2, Android'de Google Play Billing).
 * Kütüphaneye dokunan tek dosya.
 *
 * Akış: `requestPurchase` yalnızca satın almayı başlatır; sonuç dinleyicilere
 * gelir. Tamamlanan her alım önce teslim edilir (cüzdana yazılır), sonra
 * `finishTransaction` ile bitirilir (Android'de: coin paketi "tüketilir",
 * kalıcı ürün "onaylanır").
 *
 * Uygulama kapalıyken tamamlanan ya da yarım kalan alımlar iOS'ta açılışta aynı
 * dinleyiciden gelir. Android'de gelmez: `owned()` her çağrıldığında Play'de
 * bekleyen alımlar da teslim edilip bitirilir. Bitirilmeyen alımı Play üç gün
 * sonra iade eder; tüketilmeyen coin paketi de yeniden satın alınamaz.
 */
import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto';
import type { Purchase } from 'expo-iap';
import { Platform } from 'react-native';

import type { BuyResult, Deliver, StoreBackend, StorePurchase } from './types';

type Iap = typeof import('expo-iap');

/** Kütüphane yerel modülü bu derlemede yoksa null (eski geliştirme derlemesi). */
function loadIap(): Iap | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-iap') as Iap;
  } catch {
    return null;
  }
}

/**
 * İşlem kimliği: coinlerin iki kez verilmesini bu engeller, o yüzden aynı alım
 * için hep aynı olmalıdır. iOS'ta App Store işlem kimliği. Android'de alımın
 * belirtecinden (purchaseToken) türetilir: sipariş numarası promosyon koduyla
 * alımlarda boş gelir, belirteç her alımda vardır ve tektir. Belirteç çok uzun
 * olduğu için (cüzdan belgesine yazılır) özeti kullanılır.
 */
async function transactionIdOf(purchase: Purchase): Promise<string> {
  if (Platform.OS !== 'android' || !purchase.purchaseToken) return purchase.id;
  const digest = await digestStringAsync(CryptoDigestAlgorithm.SHA256, purchase.purchaseToken);
  return `gp.${digest.slice(0, 32)}`;
}

export class ExpoIapBackend implements StoreBackend {
  readonly simulated = false;
  private iap: Iap | null = null;
  private deliver: Deliver | null = null;
  private consumable: (productId: string) => boolean = () => false;
  /** Devam eden satın almalar: ürün → sonucu bekleyen çağrı. */
  private readonly waiting = new Map<string, (result: BuyResult) => void>();

  async connect(deliver: Deliver, consumable: (productId: string) => boolean): Promise<boolean> {
    const iap = loadIap();
    if (!iap) return false;
    try {
      if (!(await iap.initConnection())) return false;
    } catch {
      return false;
    }
    this.iap = iap;
    this.deliver = deliver;
    this.consumable = consumable;

    iap.purchaseUpdatedListener((purchase: Purchase) => {
      void (async () => {
        // Onay bekleyen alım ("Satın Almak İçin Sor"): ödül verilmez, sonuç sonra gelir.
        if (purchase.purchaseState !== 'purchased') {
          this.settle(purchase.productId, { status: 'pending' });
          return;
        }
        try {
          await deliver({ productId: purchase.productId, transactionId: await transactionIdOf(purchase) });
          await iap.finishTransaction({ purchase, isConsumable: consumable(purchase.productId) });
          this.settle(purchase.productId, { status: 'purchased' });
        } catch {
          // Teslim edilemedi: işlem bitirilmez, bir sonraki açılışta yeniden gelir.
          this.settle(purchase.productId, { status: 'failed' });
        }
      })();
    });

    iap.purchaseErrorListener((error) => {
      const result: BuyResult = iap.isUserCancelledError(error) ? { status: 'cancelled' } : { status: 'failed' };
      const productId = (error as { productId?: string | null }).productId;
      if (productId) this.settle(productId, result);
      else for (const id of [...this.waiting.keys()]) this.settle(id, result);
    });
    return true;
  }

  async prices(productIds: readonly string[]): Promise<Record<string, string>> {
    if (!this.iap) return {};
    try {
      const found = (await this.iap.fetchProducts({ skus: [...productIds], type: 'in-app' })) ?? [];
      return Object.fromEntries(found.map((product) => [product.id, product.displayPrice]));
    } catch {
      return {};
    }
  }

  buy(productId: string): Promise<BuyResult> {
    const iap = this.iap;
    if (!iap) return Promise.resolve({ status: 'failed' });
    return new Promise<BuyResult>((resolve) => {
      this.waiting.set(productId, resolve);
      iap
        .requestPurchase({ request: { apple: { sku: productId }, google: { skus: [productId] } }, type: 'in-app' })
        // Sonuç dinleyicilerden gelir; burada yalnızca başlatılamayan istek yakalanır.
        .catch((error: unknown) =>
          this.settle(productId, iap.isUserCancelledError(error) ? { status: 'cancelled' } : { status: 'failed' }),
        );
    });
  }

  async owned(): Promise<StorePurchase[] | null> {
    if (!this.iap) return null;
    try {
      const purchases = await this.iap.getAvailablePurchases({ onlyIncludeActiveItemsIOS: true });
      const owned: StorePurchase[] = [];
      for (const purchase of purchases) {
        if (Platform.OS === 'android') {
          // Onay bekleyen alım (nakit ödeme vb.) henüz oyuncunun değildir.
          if (purchase.purchaseState === 'pending') continue;
          if (!(await this.settleAndroid(purchase))) continue;
        }
        owned.push({ productId: purchase.productId, transactionId: await transactionIdOf(purchase) });
      }
      return owned;
    } catch {
      return null;
    }
  }

  /**
   * Mağazayla eşitleme. iOS'ta StoreKit'in cihazdaki kaydı eksik olabilir
   * (yeni kurulum, başka cihazda yapılan alım): `owned()` yalnızca o yerel
   * kayda bakar, bu yüzden geri yüklemeden önce App Store'dan tazelenmelidir
   * (`AppStore.sync()`). Eşitlenmeden bakılırsa oyuncunun aldığı ürün "yok" görünür.
   */
  async sync(): Promise<boolean> {
    if (!this.iap) return false;
    try {
      await this.iap.restorePurchases();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Android: Play'de bekleyen alımı bitirir. Coin paketi teslim edilip
   * tüketilir ve "sahip olunanlar"a girmez (`false`); kalıcı ürün henüz
   * onaylanmadıysa teslim edilip onaylanır (`true`). Bitirilemeyen alım bir
   * sonraki denemede yeniden gelir; ödül idempotent olduğu için iki kez verilmez.
   */
  private async settleAndroid(purchase: Purchase): Promise<boolean> {
    const isConsumable = this.consumable(purchase.productId);
    const acknowledged = 'isAcknowledgedAndroid' in purchase && purchase.isAcknowledgedAndroid === true;
    if (!isConsumable && acknowledged) return true;
    try {
      await this.deliver?.({ productId: purchase.productId, transactionId: await transactionIdOf(purchase) });
      await this.iap?.finishTransaction({ purchase, isConsumable });
    } catch {
      // Sonraki açılışta ya da "geri yükle"de yeniden denenir.
    }
    return !isConsumable;
  }

  private settle(productId: string, result: BuyResult): void {
    const resolve = this.waiting.get(productId);
    if (!resolve) return;
    this.waiting.delete(productId);
    resolve(result);
  }
}
