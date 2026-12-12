/**
 * Macera 3 (Uyuyan Penguen) zorluk eğrisi. Kural: uyuyan penguen engel gibi
 * durur, oynanamaz; başka bir penguen ona çarpınca uyanır. Uyuyan da yuvasına
 * girmeden bölüm bitmez: önce ona ulaşacak bir çarpma kurmak gerekir.
 * "Çarpınca dön" kuralı bütün macerada açıktır.
 *
 *   A (61–70) Uyku Vadisi: önce iki, sonra üç penguen; biri uyuyor. 61 elle yazılmış öğretici.
 *   B (71–80) Horultu Tepesi: üç penguen; sonra çatlak buzla birlikte, sonra iki uykucu.
 *   C (81–90) Rüya Koyu: dalgalar; uykucular ve çatlak buz bir arada.
 *
 * Üretim: npm run levels:generate -- --part 3a|3b|3c --write
 */
import type { GenParams } from './generate';
import type { Slot } from './select';
import type { WaveLevelParams, WaveSpec } from './waves';

const TURN = { turnOnBump: true } as const;

const gen = (
  width: number,
  height: number,
  penguins: number,
  rocks: number,
  sleepers: number,
  cracked = 0,
): GenParams => ({
  width,
  height,
  penguins,
  rocks,
  water: 0,
  freeIgloos: true,
  rules: TURN,
  sleepers,
  ...(cracked > 0 ? { cracked } : {}),
});

const slot = (level: number, g: GenParams, par: readonly [number, number], extra: Partial<Slot> = {}): Slot => ({
  level,
  gen: g,
  par,
  blocked: [0, 99],
  extraTaps: [0, 99],
  allowDeadEnds: true,
  maxSpins: 0,
  pick: 0.5,
  ...extra,
});

const TWO = gen(5, 6, 2, 2, 1);
const SMALL_THREE = gen(5, 6, 3, 2, 1);
const THREE = gen(6, 6, 3, 3, 1);
const THREE_CRACKED = gen(6, 7, 3, 2, 1, 2);
const THREE_TWO_ASLEEP = gen(6, 7, 3, 3, 2);
const two = { candidates: 40000 } as const;
const three = { candidates: 60000, maxStates: 4000, maxSpins: 1 } as const;
const cracked = { minCracks: 1, cracksMatter: true } as const;
/** Rastgele oyuncunun bitirme oranı aralığı (bkz. `Slot.randomSolve`). */
const r = (min: number, max: number) => ({ randomSolve: [min, max] as const });

// 1.3.0: 61 elle yazılmış öğretici, 62 pekiştirme; 63'ten sonra her bölüm bir
// öncekinden daha az "düşünmeden geçilir". Bölge başlarında tek ısınma bölümü var.
export const WORLD3_A_SLOTS: readonly Slot[] = [
  // İki penguen, biri uyuyor: tek yol var, kuralı pekiştirir.
  slot(62, TWO, [3, 4], { ...two, allowDeadEnds: false, ...r(0.7, 1) }),
  // Üç penguen, biri uyuyor: kim uyandıracak, kim nerede duracak?
  slot(63, SMALL_THREE, [5, 6], { ...three, ...r(0.4, 0.7) }),
  slot(64, SMALL_THREE, [6, 7], { ...three, ...r(0.3, 0.5) }),
  slot(65, SMALL_THREE, [6, 7], { ...three, ...r(0.2, 0.35) }),
  slot(66, SMALL_THREE, [7, 8], { ...three, ...r(0.15, 0.3) }),
  slot(67, SMALL_THREE, [7, 8], { ...three, ...r(0.1, 0.2) }),
  slot(68, SMALL_THREE, [8, 9], { ...three, ...r(0.06, 0.15) }),
  slot(69, SMALL_THREE, [9, 10], { ...three, ...r(0.03, 0.1) }),
  slot(70, SMALL_THREE, [10, 12], { ...three, ...r(0, 0.06) }),
];

export const WORLD3_B_SLOTS: readonly Slot[] = [
  slot(71, THREE, [7, 8], { ...three, ...r(0.2, 0.4) }),
  slot(72, THREE, [8, 9], { ...three, ...r(0.12, 0.25) }),
  slot(73, THREE, [9, 10], { ...three, ...r(0.08, 0.18) }),
  slot(74, THREE, [10, 11], { ...three, ...r(0.04, 0.12), minTeamwork: 2 }),
  // Çatlak buz geri döner: zorluk düşmez.
  slot(75, THREE_CRACKED, [9, 10], { ...three, ...cracked, ...r(0.08, 0.2) }),
  slot(76, THREE_CRACKED, [10, 11], { ...three, ...cracked, ...r(0.05, 0.14) }),
  slot(77, THREE_CRACKED, [11, 13], { ...three, ...cracked, ...r(0.02, 0.1) }),
  // İki uykucu: biri uyanıp ötekini uyandırır.
  slot(78, THREE_TWO_ASLEEP, [9, 11], { ...three, ...r(0.08, 0.2) }),
  slot(79, THREE_TWO_ASLEEP, [10, 12], { ...three, ...r(0.04, 0.12) }),
  slot(80, THREE_TWO_ASLEEP, [12, 14], { ...three, ...r(0, 0.06) }),
];

/** İki penguen, biri uyuyor. `rnd`: rastgele oyuncunun en çok bitirme oranı. */
const nap = (min: number, max: number, rnd = 1): WaveSpec => ({
  penguins: 2,
  par: [min, max],
  sleepers: 1,
  minTeamwork: 1,
  maxRandomSolve: rnd,
  allowDeadEnds: true,
});
/** İki uyanık penguen; çatlak işe karışır. */
const crack = (min: number, max: number, rnd = 1): WaveSpec => ({
  penguins: 2,
  par: [min, max],
  cracksMatter: true,
  maxRandomSolve: rnd,
  allowDeadEnds: true,
});
/** Üç penguen, `sleepers` tanesi uyuyor. */
const trio = (min: number, max: number, rnd = 1, sleepers = 1): WaveSpec => ({
  penguins: 3,
  par: [min, max],
  sleepers,
  minTeamwork: 1,
  maxSpins: 1,
  maxRandomSolve: rnd,
  allowDeadEnds: true,
});

const waves = (
  level: number,
  width: number,
  height: number,
  colors: number,
  cracked: number,
  specs: WaveSpec[],
): WaveLevelParams & { level: number } => ({
  level,
  width,
  height,
  rocks: Math.round((width * height) / 16),
  ...(cracked > 0 ? { cracked } : {}),
  colors,
  rules: TURN,
  maxStates: 4000,
  triesScale: 4,
  waves: specs,
});

export const WORLD3_C_LEVELS: readonly (WaveLevelParams & { level: number })[] = [
  // Tek ısınma bölümü; "rahatlatıcı" yok.
  waves(81, 5, 6, 3, 0, [nap(3, 4), nap(4, 5, 0.6), nap(5, 6, 0.5), nap(5, 6, 0.5)]),
  waves(82, 5, 6, 3, 0, [nap(4, 5, 0.5), nap(5, 6, 0.45), nap(5, 6, 0.45), nap(6, 7, 0.45)]),
  waves(83, 6, 6, 4, 0, [nap(5, 6, 0.4), nap(5, 6, 0.4), trio(6, 7, 0.4), nap(6, 7, 0.4), nap(6, 8, 0.4)]),
  waves(84, 6, 6, 4, 3, [nap(5, 6, 0.35), crack(5, 6, 0.35), nap(6, 7, 0.35), crack(6, 7, 0.35), nap(6, 8, 0.35)]),
  waves(85, 6, 6, 4, 3, [nap(5, 6, 0.3), crack(6, 7, 0.3), trio(6, 7, 0.3), nap(6, 8, 0.3), crack(6, 8, 0.3)]),
  waves(86, 6, 6, 4, 3, [nap(6, 7, 0.3), crack(6, 7, 0.3), trio(6, 8, 0.3), nap(6, 8, 0.25), crack(7, 8, 0.25)]),
  waves(87, 6, 7, 4, 3, [nap(6, 7, 0.25), trio(6, 8, 0.25), crack(6, 8, 0.25), nap(7, 8, 0.25), trio(7, 9, 0.25)]),
  waves(88, 6, 7, 4, 3, [nap(6, 7, 0.25), trio(7, 8, 0.25), crack(7, 8, 0.2), trio(7, 10, 0.25, 2), nap(7, 9, 0.2)]),
  waves(89, 6, 7, 4, 4, [crack(6, 7, 0.2), trio(7, 8, 0.2), nap(7, 9, 0.2), trio(7, 9, 0.2, 2), trio(8, 10, 0.2)]),
  // Kıta finali.
  waves(90, 6, 8, 5, 4, [nap(6, 7, 0.2), crack(6, 8, 0.15), trio(7, 8, 0.2), nap(7, 9, 0.15), trio(8, 10, 0.2, 2), trio(8, 11, 0.15)]),
];
