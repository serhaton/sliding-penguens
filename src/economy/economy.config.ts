/**
 * Ekonominin bütün sayıları tek yerde. Ödül ya da fiyat ayarlamak için yalnızca
 * bu dosya değişir; hiçbir ekran ya da servis içinde sabit coin sayısı olmamalı.
 *
 * Dikkat: bölüm, günlük, başarım ve düello coinleri ayrı bir sayaçta tutulmaz,
 * her seferinde bu tablodan yeniden hesaplanır. Yani buradaki bir ödülü
 * değiştirmek, o ödülü daha önce kazanmış oyuncuların bakiyesini de değiştirir.
 * Ödülleri düşürürken eski tabloyu economy.legacy.ts'e taşı: aradaki fark
 * oyuncuya bir kez geri verilir (bkz. `WalletService.grantLegacyDifference`).
 *
 * 1.3.0: kazanç kısıldı (bölüm 35 → 12, başarımlar ve günlük ödüller kabaca
 * yarıya). Oyuncular 90 bölümü bir günde bitirip kataloğun dörtte birini
 * alabiliyordu; coin paketlerinin anlamı kalmamıştı.
 */
export const economy = {
  /**
   * Günlük ücretsiz yardım hakları (bölüme değil güne bağlı; bkz. game/helps.ts).
   * Bitince coin ya da ödüllü videoyla yenisi alınır.
   */
  dailyFree: { hints: 3, undos: 5 },

  // --- Kazanma ---
  level: {
    /** Bölümü ilk kez bitirme. */
    firstClear: 4,
    /** O bölümde ilk kez kazanılan her yıldız. */
    perStar: 2,
    /** İlk kez 3 yıldız. */
    threeStarBonus: 2,
  },
  /** Günlük bulmaca. */
  dailyPuzzle: 30,
  /** Günlük giriş serisi: 7 günlük döngü, 7. gün büyük ödül. */
  loginStreak: [5, 10, 10, 15, 15, 20, 50],
  /**
   * Şans çarkı (Günlük sayfası): günde bir çevirme, istenirse bir ödüllü
   * videoyla bir çevirme daha. Dilimler çarktaki sırayla yazılır; `weight`
   * olasılıktır (toplam 100). Küçük ödüller sık, büyükler seyrek çıkar;
   * ortalama çevirme başına yaklaşık 28 coin.
   *
   * `item`: coinle satılan kostümlerden rastgele biri (pakete özel olanlar
   * hariç). Oyuncu hepsine sahipse yerine `itemFallback` coin verilir.
   */
  wheel: {
    segments: [
      { id: 'c10', coins: 10, weight: 26 },
      { id: 'c50', coins: 50, weight: 9 },
      { id: 'c15', coins: 15, weight: 24 },
      { id: 'c500', coins: 500, weight: 1 },
      { id: 'c20', coins: 20, weight: 20 },
      { id: 'item', coins: 0, weight: 2 },
      { id: 'c30', coins: 30, weight: 14 },
      { id: 'c100', coins: 100, weight: 4 },
    ],
    itemFallback: 300,
    /** Günde en fazla çevirme: 1 karşılıksız + 1 videoyla. */
    spinsPerDay: 2,
  },
  duel: {
    /** Bilgisayara karşı her zorlukta ilk galibiyet. */
    cpuFirstWin: { easy: 20, medium: 40, hard: 80 },
    /** Günün ilk galibiyetleri için küçük ödül; günde en fazla bu kadar kez. */
    dailyWin: 10,
    dailyWinLimit: 3,
  },
  /** Başarımlar: tek seferlik ödüller. (Game Center kimlikleri 17. aşamada eşlenir.) */
  achievements: {
    'first-igloo': 10,
    'levels-10': 25,
    'levels-30': 50,
    'levels-60': 75,
    'levels-90': 150,
    'three-stars-10': 25,
    'three-stars-50': 100,
    'no-undo-10': 40,
    'turn-master': 50,
    'cracked-ice-master': 50,
    'sleepy-friend': 50,
    'streak-7': 75,
    'streak-30': 200,
    'first-duel-win': 25,
    'beat-hard-cpu': 75,
    'duel-wins-25': 100,
    'block-3': 40,
    'collector-5': 50,
    // Çöl kıtası
    'desert-arrival': 25,
    'quicksand-master': 60,
    'wind-master': 60,
    'snake-charmer': 60,
    'desert-stars': 150,
    'desert-wardrobe': 75,
  },

  // --- Harcama ---
  prices: {
    hint: 100,
    /** Ekstra geri alma paketi ve içindeki hak sayısı. */
    undoPack: 60,
    undoPackSize: 3,
  },

  // --- Satın alınabilir coin paketleri (StoreKit ürün kimliği → coin) ---
  coinPacks: {
    'coins.small': 500,
    'coins.medium': 1500,
    'coins.large': 4000,
    /** Başlangıç paketinin coin kısmı (reklamsız + kostüm ayrıca verilir). */
    'starter.pack': 1000,
    /** Kutup Işığı paketinin coin kısmı (özel atkı ayrıca verilir). */
    'bundle.aurora': 2500,
  },
} as const;

export type AchievementId = keyof typeof economy.achievements;
export type CpuDifficulty = keyof typeof economy.duel.cpuFirstWin;
