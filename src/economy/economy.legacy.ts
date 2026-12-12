/**
 * Eski ödül tabloları. Bakiye her seferinde tablodan yeniden hesaplandığı için
 * bir ödülü düşürmek, onu önceden kazanmış oyuncunun bakiyesini de düşürür.
 * Bunu önlemek için düşürülen tablo burada dondurulur ve oyuncunun o güne kadar
 * kazandıklarının eski ve yeni tablodaki farkı bir kez geri verilir
 * (bkz. `WalletService.grantLegacyDifference`).
 *
 * Buradaki sayılar ASLA değiştirilmez: bir sürümün gerçekte ne ödediğinin kaydıdır.
 */
import type { EarnTable } from './rewards';

/** 1.0–1.2.0 arasında geçerli olan ödüller. */
export const EARN_TABLE_1_2: EarnTable = {
  level: { firstClear: 10, perStar: 5, threeStarBonus: 10 },
  dailyPuzzle: 50,
  loginStreak: [10, 15, 20, 25, 30, 40, 100],
  wheel: {
    segments: [
      { id: 'c10', coins: 10 },
      { id: 'c50', coins: 50 },
      { id: 'c15', coins: 15 },
      { id: 'c500', coins: 500 },
      { id: 'c20', coins: 20 },
      { id: 'item', coins: 0 },
      { id: 'c30', coins: 30 },
      { id: 'c100', coins: 100 },
    ],
    itemFallback: 300,
    spinsPerDay: 2,
  },
  duel: { cpuFirstWin: { easy: 30, medium: 60, hard: 120 }, dailyWin: 15, dailyWinLimit: 3 },
  achievements: {
    'first-igloo': 20,
    'levels-10': 50,
    'levels-30': 100,
    'levels-60': 150,
    'levels-90': 250,
    'three-stars-10': 50,
    'three-stars-50': 200,
    'no-undo-10': 75,
    'turn-master': 100,
    'cracked-ice-master': 100,
    'sleepy-friend': 100,
    'streak-7': 100,
    'streak-30': 300,
    'first-duel-win': 50,
    'beat-hard-cpu': 150,
    'duel-wins-25': 200,
    'block-3': 75,
    'collector-5': 100,
  },
};

/** Telafi kaydının sürümü: yeni bir düşürmede yeni sürüm ve yeni tablo eklenir. */
export const LEGACY_GRANT_VERSION = '1.3.0';
