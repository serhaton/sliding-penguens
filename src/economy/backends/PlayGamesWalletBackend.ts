/**
 * Google Play Games "kayıtlı oyunlar" (Saved Games) üstünde bulut deposu:
 * iOS'taki ICloudKVSWalletBackend'in Android karşılığı.
 *
 * Her cihaz anahtarı (`dev.v1.<deviceId>`) ayrı bir kayıttır; değer aynı JSON
 * metnidir. Native erişim `PlayGamesStore` arayüzünün arkasında: cihazda yerel
 * Play Games modülü (bkz. services/playGamesCloud.ts), testlerde sahte bir depo.
 *
 * iCloud'dan farkı: Play Games başka cihazdan gelen değişikliği bildirmez.
 * Değişiklikler uygulama her öne geldiğinde yapılan eşitlemeyle alınır
 * (bkz. economy/wallet.ts); buradaki bildirim yalnızca oyuncu giriş yaptığında
 * tetiklenir, çünkü depo ancak o zaman kullanılabilir olur.
 *
 * Bir kayıt aynı anda iki kez açılırsa Play Games çakışma bildirir. Bu yüzden
 * okuma ve yazmalar sıraya konur; aynı anahtara sırada bekleyen bir yazma varsa
 * yenisi onun yerine geçer (yalnızca son değer yazılır).
 */
import type { WalletBackend } from './WalletBackend';

/** Play Games kayıtlı oyunlarının bize gereken kısmı. */
export interface PlayGamesStore {
  /** Oyuncu Play Games'e giriş yapmış mı? */
  isSignedIn(): boolean;
  /** Önekle başlayan bütün kayıtlar (ad → metin). Okunamazsa hata fırlatır. */
  readAll(prefix: string): Promise<Record<string, string>>;
  /** Yazılamazsa hata fırlatır. */
  write(name: string, value: string): Promise<void>;
  /** Giriş durumu değişince çağrılır. Dönen fonksiyon aboneliği bitirir. */
  onSignInChange(callback: () => void): () => void;
}

export class PlayGamesWalletBackend implements WalletBackend {
  /** iCloud'daki kota uyarısının karşılığı yok: Play Games kota bildirmez. */
  readonly quotaExceeded = false;

  constructor(private readonly store: PlayGamesStore) {}

  async isAvailable(): Promise<boolean> {
    try {
      return this.store.isSignedIn();
    } catch {
      return false;
    }
  }

  /** Sıradaki işler: aynı anda tek Play Games çağrısı. */
  private chain: Promise<unknown> = Promise.resolve();
  /** Henüz başlamamış yazmalar: anahtar → yazılacak son değer. */
  private readonly queued = new Map<string, { value: string; done: Promise<void> }>();

  private enqueue<T>(job: () => Promise<T>): Promise<T> {
    const run = this.chain.then(job, job);
    this.chain = run.catch(() => undefined);
    return run;
  }

  readAll(prefix: string): Promise<Record<string, string>> {
    return this.enqueue(async () => {
      if (!(await this.isAvailable())) return {};
      return this.store.readAll(prefix);
    });
  }

  write(key: string, value: string): Promise<void> {
    const waiting = this.queued.get(key);
    if (waiting) {
      waiting.value = value;
      return waiting.done;
    }
    const entry = { value, done: Promise.resolve() };
    this.queued.set(key, entry);
    entry.done = this.enqueue(async () => {
      this.queued.delete(key);
      if (!(await this.isAvailable())) throw new Error('Play Games kullanılamıyor');
      await this.store.write(key, entry.value);
    });
    return entry.done;
  }

  subscribe(onChange: () => void): () => void {
    return this.store.onSignInChange(onChange);
  }
}
