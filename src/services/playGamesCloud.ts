/**
 * Play Games kayıtlı oyunlarının native bağlantısı (yalnızca Android).
 * Yerel modül yalnızca burada ve services/gameCenter.ts'te kullanılır.
 */
import type { PlayGamesStore } from '@/economy/backends/PlayGamesWalletBackend';

import native from '../../modules/game-center/src/PenguinGameCenterModule';
import { useGameCenter } from './gameCenter';

export const playGamesStore: PlayGamesStore = {
  isSignedIn: () => !!native?.cloudReadAll && !!native.cloudWrite && useGameCenter.getState().signedIn,

  readAll(prefix) {
    if (!native?.cloudReadAll) return Promise.reject(new Error('Play Games modülü yok'));
    return native.cloudReadAll(prefix);
  },

  async write(name, value) {
    if (!native?.cloudWrite) throw new Error('Play Games modülü yok');
    await native.cloudWrite(name, value);
  },

  onSignInChange(callback) {
    return useGameCenter.subscribe((now, before) => {
      if (now.signedIn !== before.signedIn) callback();
    });
  },
};
