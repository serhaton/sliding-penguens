/**
 * Macera 2 (Çatlak Buz) zorluk eğrisi. Kural: çatlak buz bir kez taşır; üstünden
 * ayrılan penguenin ardından suya döner ve engel olur. Çatlak hem tuzaktır
 * (kendi yolunu kesersin) hem araçtır (kırıp bir durak yaratırsın).
 * "Çarpınca dön" kuralı bütün macerada açıktır.
 *
 *   A (31–40) İnce Buz: iki penguen, birkaç çatlak. 31–32 elle yazılmış öğretici.
 *   B (41–50) Kırık Geçit: daha büyük tahta, "park et, çarptır" ile birlikte; sonra üç penguen.
 *   C (51–60) Buzul Gölü: dalgalar. Her dalgada buz yeniden donar.
 *
 * Üretim: npm run levels:generate -- --part 2a|2b|2c --write
 */
import type { GenParams } from './generate';
import type { Slot } from './select';
import type { WaveLevelParams, WaveSpec } from './waves';

const TURN = { turnOnBump: true } as const;

const gen = (width: number, height: number, penguins: number, rocks: number, cracked: number): GenParams => ({
  width,
  height,
  penguins,
  rocks,
  water: 0,
  freeIgloos: true,
  rules: TURN,
  cracked,
});

/** Çatlaklar süs olamaz: bulmacayı değiştirmeli ve en iyi çözümde en az biri kırılmalı. */
const slot = (level: number, g: GenParams, par: readonly [number, number], extra: Partial<Slot> = {}): Slot => ({
  level,
  gen: g,
  par,
  blocked: [0, 99],
  extraTaps: [0, 99],
  allowDeadEnds: true,
  maxSpins: 0,
  minCracks: 1,
  cracksMatter: true,
  pick: 0.5,
  ...extra,
});

const TWO = gen(5, 6, 2, 2, 3);
const TWO_WIDE = gen(6, 6, 2, 3, 4);
const THREE = gen(6, 6, 3, 3, 3);
const two = { candidates: 40000 } as const;
const three = { candidates: 30000, maxStates: 4000, maxSpins: 1 } as const;
/** Rastgele oyuncunun bitirme oranı aralığı (bkz. `Slot.randomSolve`). */
const r = (min: number, max: number) => ({ randomSolve: [min, max] as const });

// 1.3.0: her bölüm bir öncekinden belirgin biçimde daha az "düşünmeden geçilir".
// 31–32 elle yazılmış tanıtımdır; 33'ten sonra rahatlatıcı bölüm yok.
export const WORLD2_A_SLOTS: readonly Slot[] = [
  slot(33, TWO, [3, 4], { ...two, ...r(0.35, 0.6) }),
  slot(34, TWO, [4, 5], { ...two, ...r(0.25, 0.45), maxOptimalFirst: 0.5 }),
  slot(35, TWO, [5, 6], { ...two, ...r(0.2, 0.35), maxOptimalFirst: 0.5 }),
  slot(36, TWO, [5, 6], { ...two, ...r(0.12, 0.25) }),
  slot(37, TWO, [6, 7], { ...two, ...r(0.1, 0.2) }),
  slot(38, TWO, [6, 7], { ...two, ...r(0.05, 0.15), minCracks: 2 }),
  slot(39, TWO, [7, 8], { ...two, ...r(0.03, 0.1), minCracks: 2 }),
  slot(40, TWO, [8, 9], { ...two, ...r(0, 0.06), minCracks: 2 }),
];

export const WORLD2_B_SLOTS: readonly Slot[] = [
  // Geniş tahta: tek ısınma bölümü, sonra sıkılaşır.
  slot(41, TWO_WIDE, [5, 7], { ...two, ...r(0.2, 0.55), minTeamwork: 1 }),
  slot(42, TWO_WIDE, [6, 7], { ...two, ...r(0.12, 0.25), minTeamwork: 1 }),
  slot(43, TWO_WIDE, [7, 8], { ...two, ...r(0.06, 0.15), minTeamwork: 1, minCracks: 2 }),
  slot(44, TWO_WIDE, [8, 9], { ...two, ...r(0, 0.08), minTeamwork: 1, minCracks: 2 }),
  // Üç penguen: ilk bölümü biraz nefes aldırır, sonra maceranın en zorlarına çıkar.
  slot(45, THREE, [6, 7], { ...three, ...r(0.15, 0.3) }),
  slot(46, THREE, [7, 8], { ...three, ...r(0.1, 0.2) }),
  slot(47, THREE, [8, 9], { ...three, ...r(0.06, 0.15) }),
  slot(48, THREE, [9, 10], { ...three, ...r(0.04, 0.12), minTeamwork: 1 }),
  slot(49, THREE, [10, 11], { ...three, ...r(0.02, 0.08), minTeamwork: 1 }),
  slot(50, THREE, [11, 13], { ...three, ...r(0, 0.05), minTeamwork: 1, minCracks: 2 }),
];

const solo = (min: number, max: number): WaveSpec => ({ penguins: 1, par: [min, max] });
/** Çatlağın işe karıştığı iki penguenli dalga. `rnd`: rastgele oyuncunun en çok bitirme oranı. */
const crack = (min: number, max: number, rnd = 1): WaveSpec => ({
  penguins: 2,
  par: [min, max],
  cracksMatter: true,
  maxRandomSolve: rnd,
  allowDeadEnds: true,
});
const duo = (min: number, max: number, rnd = 1, minTeamwork = 1): WaveSpec => ({
  penguins: 2,
  par: [min, max],
  minTeamwork,
  maxRandomSolve: rnd,
  allowDeadEnds: true,
});
const trio = (min: number, max: number, rnd = 1): WaveSpec => ({
  penguins: 3,
  par: [min, max],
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
  cracked,
  colors,
  rules: TURN,
  maxStates: 4000,
  triesScale: 4,
  waves: specs,
});

export const WORLD2_C_LEVELS: readonly (WaveLevelParams & { level: number })[] = [
  // Tek ısınma bölümü; "rahatlatıcı" yok.
  waves(51, 5, 6, 3, 2, [solo(2, 3), crack(3, 4), duo(4, 5, 0.7), crack(4, 5, 0.7)]),
  waves(52, 5, 6, 3, 3, [crack(4, 5, 0.6), duo(4, 5, 0.6), crack(5, 6, 0.55), crack(5, 6, 0.5)]),
  waves(53, 5, 6, 3, 3, [crack(4, 5, 0.5), crack(5, 6, 0.5), duo(5, 6, 0.5), crack(5, 6, 0.45), crack(6, 7, 0.45)]),
  waves(54, 6, 6, 4, 3, [crack(4, 5, 0.45), duo(5, 6, 0.45), crack(5, 6, 0.4), crack(6, 7, 0.4), duo(6, 7, 0.4, 2)]),
  waves(55, 6, 6, 4, 3, [crack(5, 6, 0.4), duo(5, 6, 0.4), trio(5, 7, 0.4), crack(6, 7, 0.35), crack(6, 7, 0.35)]),
  waves(56, 6, 6, 4, 3, [crack(5, 6, 0.35), crack(6, 7, 0.35), trio(6, 7, 0.35), crack(6, 7, 0.3), duo(6, 8, 0.3, 2)]),
  waves(57, 6, 7, 4, 4, [crack(5, 6, 0.3), crack(6, 7, 0.3), trio(6, 7, 0.3), crack(6, 8, 0.3), trio(6, 8, 0.3)]),
  waves(58, 6, 7, 4, 4, [crack(6, 7, 0.3), trio(6, 7, 0.3), crack(6, 8, 0.25), trio(7, 8, 0.3), crack(7, 8, 0.25)]),
  waves(59, 6, 7, 4, 4, [crack(6, 7, 0.25), trio(6, 8, 0.25), crack(7, 8, 0.25), trio(7, 8, 0.25), trio(7, 9, 0.25)]),
  // Macera finali.
  waves(60, 6, 8, 5, 5, [crack(5, 6, 0.25), crack(6, 7, 0.2), trio(6, 8, 0.25), crack(7, 8, 0.2), trio(7, 9, 0.2), trio(8, 10, 0.2)]),
];
