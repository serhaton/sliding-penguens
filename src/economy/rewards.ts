/**
 * Bakiye formülü. Bakiye hiçbir yerde saklanmaz; her seferinde birleşik
 * veriden yeniden hesaplanır:
 *
 *   bakiye = bölümÖdülleri(stars) + günlükÖdüller(dailyClaims) + telafi(dailyClaims)
 *          + başarımÖdülleri(achievements) + düelloÖdülleri(duelRewards)
 *          + Σ adBonus + Σ purchases (iade edilenler hariç)
 *          − Σ spent − Σ kostüm bedelleri
 *
 * Bölüm, günlük, başarım ve düello coinleri sayaçta tutulmadığı için aynı ödül
 * iki cihazda kazanılsa bile bir kez sayılır.
 */
import { economy, type CpuDifficulty } from './economy.config';
import type { MergedState } from './types';

/** Oynayarak kazanılan ödüllerin tablosu (ekonomi ayarının kazanç kısmı). */
export interface EarnTable {
  level: { firstClear: number; perStar: number; threeStarBonus: number };
  dailyPuzzle: number;
  loginStreak: readonly number[];
  wheel: { segments: readonly { id: string; coins: number }[]; itemFallback: number; spinsPerDay: number };
  duel: { cpuFirstWin: Readonly<Record<string, number>>; dailyWin: number; dailyWinLimit: number };
  achievements: Readonly<Record<string, number>>;
}

/** Bir bölümde `stars` yıldızla kazanılmış toplam coin (0 yıldız = oynanmamış). */
export function levelReward(stars: number, table: EarnTable = economy): number {
  if (stars <= 0) return 0;
  const s = Math.min(3, Math.floor(stars));
  return table.level.firstClear + s * table.level.perStar + (s === 3 ? table.level.threeStarBonus : 0);
}

export function levelRewards(stars: Record<string, number>, table: EarnTable = economy): number {
  return Object.values(stars).reduce((sum, s) => sum + levelReward(s, table), 0);
}

// --- Günlük kayıt anahtarları ---

export const dailyPuzzleKey = (date: string) => `daily:${date}`;
/** `day`: 7 günlük döngüdeki gün (1–7). */
export const loginKey = (date: string, day: number) => `login:${date}:${day}`;
/**
 * Şans çarkı. `spin`: o günün kaçıncı çevirmesi (1 = karşılıksız, 2 = videoyla).
 * `prize`: çıkan dilimin kimliği; kostüm çıkması gerekirken oyuncu hepsine
 * sahipse `WHEEL_ITEM_FALLBACK` yazılır.
 */
export const wheelKey = (date: string, spin: number, prize: string) => `wheel:${date}:${spin}:${prize}`;
export const WHEEL_ITEM_FALLBACK = 'itemc';

/** Bir çark ödülünün coin karşılığı (kostüm ve bilinmeyen kimlik 0). */
export function wheelCoins(prize: string, table: EarnTable = economy): number {
  if (prize === WHEEL_ITEM_FALLBACK) return table.wheel.itemFallback;
  return table.wheel.segments.find((segment) => segment.id === prize)?.coins ?? 0;
}

/**
 * Telafi kaydı: ödül tablosu düşürüldüğünde oyuncunun o güne kadar kazandıklarının
 * eski ve yeni tablodaki farkı ('grant:1.3.0:1840'). Günlük kayıtların arasında
 * durur: küme olduğu için cihazlar arasında birleşir; aynı sürüm için iki cihaz
 * farklı tutar yazdıysa büyük olanı sayılır (bir kez). Eski sürümler bu kaydı
 * tanımaz ve yok sayar.
 */
export const grantKey = (version: string, amount: number) => `grant:${version}:${Math.max(0, Math.floor(amount))}`;

/** Bu sürümün telafisi kaydedilmiş mi? */
export function hasGrant(claims: readonly string[], version: string): boolean {
  return claims.some((claim) => claim.startsWith(`grant:${version}:`));
}

/** Telafi kayıtlarının toplamı: sürüm başına en büyük tutar. */
export function grantRewards(claims: readonly string[]): number {
  const grants = new Map<string, number>();
  for (const claim of claims) {
    const [kind, version, amount] = claim.split(':');
    if (kind !== 'grant' || !version) continue;
    const coins = Number(amount);
    if (Number.isFinite(coins) && coins > 0) grants.set(version, Math.max(grants.get(version) ?? 0, Math.floor(coins)));
  }
  let total = 0;
  for (const coins of grants.values()) total += coins;
  return total;
}

/**
 * Günlük ödüller. Aynı gün için iki cihaz farklı seri günü kaydetmiş olabilir
 * (biri çevrimdışıyken seriyi yanlış saymış olabilir): gün başına tek ödül
 * verilir, büyük olanı. Çark da öyle: iki cihaz aynı günün aynı çevirmesini
 * ayrı ayrı yaptıysa çevirme başına tek ödül sayılır, büyük olanı.
 */
export function dailyRewards(claims: readonly string[], table: EarnTable = economy): number {
  const puzzles = new Set<string>();
  const logins = new Map<string, number>();
  const spins = new Map<string, number>();
  for (const claim of claims) {
    const [kind, date, day, prize] = claim.split(':');
    if (!date) continue;
    if (kind === 'wheel') {
      const spin = Number(day);
      if (!prize || !(spin >= 1 && spin <= table.wheel.spinsPerDay)) continue;
      const key = `${date}:${spin}`;
      spins.set(key, Math.max(spins.get(key) ?? 0, wheelCoins(prize, table)));
    }
    if (kind === 'daily') puzzles.add(date);
    if (kind === 'login') {
      const index = Math.min(table.loginStreak.length, Math.max(1, Number(day) || 1));
      logins.set(date, Math.max(logins.get(date) ?? 0, table.loginStreak[index - 1]!));
    }
  }
  let total = puzzles.size * table.dailyPuzzle;
  for (const reward of logins.values()) total += reward;
  for (const reward of spins.values()) total += reward;
  return total;
}

export function achievementRewards(ids: readonly string[], table: EarnTable = economy): number {
  // Bilinmeyen kimlik (daha yeni bir sürümün başarımı) 0 sayılır.
  return [...new Set(ids)].reduce((sum, id) => sum + (table.achievements[id] ?? 0), 0);
}

// --- Düello ödül kimlikleri ---

export const cpuFirstWinKey = (difficulty: CpuDifficulty) => `cpu-${difficulty}-first-win`;
/** `n`: o günün kaçıncı ödüllü galibiyeti (1–dailyWinLimit). */
export const dailyDuelKey = (date: string, n: number) => `daily-duel-${date}-${n}`;

export function duelRewards(ids: readonly string[], table: EarnTable = economy): number {
  let total = 0;
  for (const id of new Set(ids)) {
    const cpu = /^cpu-(\w+)-first-win$/.exec(id);
    if (cpu) {
      total += table.duel.cpuFirstWin[cpu[1]!] ?? 0;
      continue;
    }
    const daily = /^daily-duel-\d{4}-\d{2}-\d{2}-(\d+)$/.exec(id);
    if (daily && Number(daily[1]) >= 1 && Number(daily[1]) <= table.duel.dailyWinLimit) {
      total += table.duel.dailyWin;
    }
  }
  return total;
}

/** İade edilmemiş satın alımların coin toplamı. */
export function purchasedCoins(state: Pick<MergedState, 'purchases' | 'revoked'>): number {
  const revoked = new Set(state.revoked);
  return Object.entries(state.purchases).reduce((sum, [id, coins]) => (revoked.has(id) ? sum : sum + coins), 0);
}

export interface Balance {
  /** Gerçek bakiye. Çevrimdışı çift harcamada negatif olabilir (borç). */
  raw: number;
  /** Ekranda gösterilecek değer: max(0, raw). */
  display: number;
  /** Oynayarak kazanılanlar (bölüm + günlük + başarım + düello + reklam). */
  earned: number;
  /** Satın alınanlar (iadeler düşülmüş). */
  purchased: number;
  /** Harcananlar (tüketilenler + kostümler). */
  spent: number;
}

/** Tablodan hesaplanan kazanç: bölüm + günlük + başarım + düello (telafi ve reklam hariç). */
export function tableEarnings(
  state: Pick<MergedState, 'stars' | 'dailyClaims' | 'achievements' | 'duelRewards'>,
  table: EarnTable = economy,
): number {
  return (
    levelRewards(state.stars, table) +
    dailyRewards(state.dailyClaims, table) +
    achievementRewards(state.achievements, table) +
    duelRewards(state.duelRewards, table)
  );
}

export function computeBalance(state: MergedState): Balance {
  const earned = tableEarnings(state) + grantRewards(state.dailyClaims) + state.adBonus;
  const purchased = purchasedCoins(state);
  const spent = state.spent + Object.values(state.cosmetics).reduce((sum, paid) => sum + paid, 0);
  const raw = earned + purchased - spent;
  return { raw, display: Math.max(0, raw), earned, purchased, spent };
}
