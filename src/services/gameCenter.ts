/**
 * Oyun servisi: giriş, liderlik tabloları, başarımlar. iOS'ta Game Center,
 * Android'de Google Play Games. Yalnızca skor ve başarım gösterimi içindir;
 * coin ve ilerleme burada saklanmaz (onlar bulut yedeğinde).
 *
 * Çağıranlar her iki platformda Game Center kimliklerini kullanır (`sp_ach_…`,
 * `sp_lb_…`); Android'de bunlar Play Games kimliklerine çevrilir
 * (bkz. playGames.config.ts).
 *
 * Oyuncu giriş yapmadıysa ya da yerel modül bu derlemede yoksa bütün çağrılar
 * sessizce hiçbir şey yapmaz: oyun bu servis olmadan da eksiksiz çalışır.
 */
import { AppState, Platform } from 'react-native';
import { create } from 'zustand';

import native from '../../modules/game-center/src/PenguinGameCenterModule';
import { playGamesIds } from './playGames.config';

export interface GameCenterState {
  /** Yerel modül bu derlemede var mı (Android'de: Play Games kimliği de tanımlı mı)? */
  available: boolean;
  signedIn: boolean;
  /** Bir giriş denemesi sürüyor (sistem penceresi açık olabilir). */
  signingIn: boolean;
  /** Oyuncunun takma adı. */
  alias: string | null;
}

function isAvailable(): boolean {
  if (!native) return false;
  try {
    return native.isConfigured?.() ?? true;
  } catch {
    return false;
  }
}

export const useGameCenter = create<GameCenterState>(() => ({ available: isAvailable(), signedIn: false, signingIn: false, alias: null }));

/** Mağazadaki kimlik: iOS'ta olduğu gibi, Android'de Play Games karşılığı (yoksa `null`). */
function platformId(id: string): string | null {
  if (Platform.OS !== 'android') return id;
  return playGamesIds[id] || null;
}

let signing: Promise<boolean> | null = null;

export const gameCenter = {
  /**
   * Giriş yapar. Oyuncu cihazda servise girmişse sessizce tamamlanır.
   * Girmemişse: iOS'ta sistemin giriş penceresi açılabilir; Android'de pencere
   * yalnızca `interactive` verildiğinde (oyuncu bir butona dokunduğunda) açılır.
   * Asla hata fırlatmaz.
   */
  signIn(interactive = false): Promise<boolean> {
    if (!native || !useGameCenter.getState().available) return Promise.resolve(false);
    const module = native;
    if (!signing) useGameCenter.setState({ signingIn: true });
    signing ??= (interactive && module.signInInteractive ? module.signInInteractive() : module.authenticate())
      .then((result) => {
        useGameCenter.setState({ signedIn: result.authenticated, alias: result.alias ?? null });
        return result.authenticated;
      })
      .catch(() => false)
      .finally(() => {
        signing = null;
        useGameCenter.setState({ signingIn: false });
      });
    return signing;
  },

  submitScore(leaderboardId: string, score: number): Promise<boolean> {
    const id = platformId(leaderboardId);
    if (!native || !id || !useGameCenter.getState().signedIn) return Promise.resolve(false);
    return native.submitScore(id, Math.max(0, Math.floor(score))).catch(() => false);
  },

  /** Başarımı tamamlanmış olarak bildirir (tekrar bildirmek zararsızdır). */
  reportAchievement(achievementId: string): Promise<boolean> {
    const id = platformId(achievementId);
    if (!native || !id || !useGameCenter.getState().signedIn) return Promise.resolve(false);
    return native.reportAchievement(id, 100).catch(() => false);
  },

  /** Liderlik tabloları ya da başarımlar ekranını açar. Giriş yapılmadıysa önce giriş denenir. */
  async show(kind: 'leaderboards' | 'achievements'): Promise<boolean> {
    if (!native) return false;
    if (!useGameCenter.getState().signedIn) {
      // Sessiz giriş sürüyorsa önce onun bitmesi beklenir, sonra pencereyle denenir.
      if (signing) await signing;
      if (!useGameCenter.getState().signedIn && !(await gameCenter.signIn(true))) return false;
    }
    return native.show(kind, null).catch(() => false);
  },
};

// Oyuncu cihazın Ayarlar bölümünden giriş yapıp oyuna dönerse durum kendiliğinden
// güncellenir (iOS'ta giriş penceresi bir kez kapatıldıysa tek giriş yolu budur).
if (native) {
  const module = native;
  AppState.addEventListener('change', (state) => {
    if (state !== 'active' || useGameCenter.getState().signedIn) return;
    try {
      if (module.isAuthenticated()) void gameCenter.signIn();
    } catch {
      // Modül bu çağrıyı desteklemiyorsa durum bir sonraki girişte güncellenir.
    }
  });
}
