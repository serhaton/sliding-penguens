/**
 * Uygulamanın tek cüzdanı ve React bağlantısı.
 *
 *   const { balance } = useWallet();          // ekranda bakiye
 *   await wallet().recordLevelResult('7', 3); // işlem
 *
 * Cüzdan ilk kullanıldığında kurulur. Cihaz kimliği ve yerel veri senkron
 * okunduğu için bakiye, bulut beklenmeden hemen hazırdır; `startWallet()`
 * uygulama açılışında bulutla eşitlemeyi başlatır.
 *
 * Bulut deposu iOS'ta iCloud anahtar-değer deposu, Android'de Google Play
 * Games kayıtlı oyunlarıdır. Kütüphaneler yalnızca kendi platformunda yüklenir.
 */
import { useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';

import { getDeviceId } from '@/services/deviceId';

import { ICloudKVSWalletBackend } from './backends/ICloudKVSWalletBackend';
import { createMmkvLocalStore } from './backends/MmkvLocalStore';
import { PlayGamesWalletBackend } from './backends/PlayGamesWalletBackend';
import { WalletService, type WalletSnapshot } from './WalletService';

type CloudBackend = ICloudKVSWalletBackend | PlayGamesWalletBackend;

let instance: WalletService | null = null;
let backend: CloudBackend | null = null;
let started = false;

function createBackend(): CloudBackend {
  /* eslint-disable @typescript-eslint/no-require-imports */
  if (Platform.OS === 'android') {
    const { playGamesStore } = require('@/services/playGamesCloud') as typeof import('@/services/playGamesCloud');
    return new PlayGamesWalletBackend(playGamesStore);
  }
  const { icloudStore } = require('@/services/icloudKVS') as typeof import('@/services/icloudKVS');
  return new ICloudKVSWalletBackend(icloudStore);
  /* eslint-enable @typescript-eslint/no-require-imports */
}

export function wallet(): WalletService {
  if (!instance) {
    backend = createBackend();
    instance = new WalletService({
      deviceId: getDeviceId(),
      backend,
      local: createMmkvLocalStore(),
    });
  }
  return instance;
}

/**
 * Uygulama açılışında bir kez çağrılır (kök yerleşimden). Bulutla eşitler,
 * değişiklik bildirimlerini dinler ve uygulama her öne geldiğinde yeniden
 * eşitler: iCloud bildirimi yalnızca uygulama çalışırken gelir, Play Games hiç
 * bildirmez; arka plandayken olan değişiklikler böyle yakalanır.
 */
export function startWallet(): void {
  if (started) return;
  started = true;
  const service = wallet();
  // İlk eşitlemeden sonra: ödül tablosu düşürüldüyse eski kazançların farkı bir kez verilir.
  void service.start().then(() => service.grantLegacyDifference());
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void service.sync();
  });
}

/** Bakiye ve durum; değişince bileşeni yeniden çizer. */
export function useWallet(): WalletSnapshot {
  const service = wallet();
  return useSyncExternalStore(
    (listener) => service.subscribe(listener),
    () => service.getSnapshot(),
  );
}

/** Geliştirici ekranı için tanılama bilgisi. */
export function walletDiagnostics(): { deviceId: string; quotaExceeded: boolean } {
  wallet();
  return { deviceId: getDeviceId(), quotaExceeded: backend?.quotaExceeded ?? false };
}
