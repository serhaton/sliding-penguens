/**
 * Macera 6 (Yılan) zorluk eğrisi. Kural: yılan her hamleden sonra bir hücre
 * ilerler; önü kapanınca geri döner. Penguenler için hareketli bir kayadır:
 * doğru anda doğru yerde olursa durak, yanlış anda yolun ortasında engel.
 * Hamlenin zamanı önem kazanır: bazen beklemek (başka bir pengueni oynatmak,
 * hatta yerinde dönmek) en iyi hamledir. Penguen de yılanın yolunu kesebilir.
 *
 *   A (151–160) Yılan Kanyonu: iki penguen, bir yılan. 151 elle yazılmış öğretici.
 *   B (161–170) Kobra Geçidi: üç penguen; sonra rüzgârla, sonra iki yılan.
 *   C (171–180) Kayıp Vaha: dalgalar; yılan, rüzgâr ve bataklık kum bir arada.
 *
 * Üretim: npm run levels:generate -- --part 6a|6b|6c --write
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
  snakes: number,
  extra: Partial<GenParams> = {},
): GenParams => ({
  width,
  height,
  penguins,
  rocks,
  water: 0,
  freeIgloos: true,
  rules: TURN,
  snakes,
  ...extra,
});

/**
 * Yılan süs olamaz: bulmacayı değiştirmeli. Yerinde dönme burada "bekleme"
 * hamlesidir, o yüzden bir taneye izin var.
 */
const slot = (level: number, g: GenParams, par: readonly [number, number], extra: Partial<Slot> = {}): Slot => ({
  level,
  gen: g,
  par,
  blocked: [0, 99],
  extraTaps: [0, 99],
  allowDeadEnds: true,
  maxSpins: 1,
  desertMatters: true,
  pick: 0.5,
  ...extra,
});

const TWO = gen(5, 6, 2, 2, 1);
const THREE = gen(6, 6, 3, 3, 1);
const THREE_WIND = gen(6, 7, 3, 2, 1, { wind: 2 });
const THREE_TWO_SNAKES = gen(6, 7, 3, 3, 2);
const two = { candidates: 40000, maxStates: 12000 } as const;
const three = { candidates: 30000, maxStates: 6000 } as const;
const r = (min: number, max: number) => ({ randomSolve: [min, max] as const });

// 151 elle yazılmış tanıtım, 152 pekiştirme.
export const WORLD6_A_SLOTS: readonly Slot[] = [
  slot(152, TWO, [3, 4], { ...two, ...r(0.6, 1), minSnakeBumps: 1 }),
  slot(153, TWO, [4, 5], { ...two, ...r(0.35, 0.6), minSnakeBumps: 1 }),
  slot(154, TWO, [5, 6], { ...two, ...r(0.25, 0.45), minSnakeBumps: 1 }),
  slot(155, TWO, [5, 6], { ...two, ...r(0.18, 0.32) }),
  slot(156, TWO, [6, 7], { ...two, ...r(0.12, 0.25), minSnakeBumps: 1 }),
  slot(157, TWO, [6, 7], { ...two, ...r(0.08, 0.18) }),
  slot(158, TWO, [7, 8], { ...two, ...r(0.05, 0.14), minSnakeBumps: 1 }),
  slot(159, TWO, [7, 9], { ...two, ...r(0.03, 0.1), minSnakeBumps: 2 }),
  slot(160, TWO, [8, 10], { ...two, ...r(0, 0.06), minSnakeBumps: 2 }),
];

export const WORLD6_B_SLOTS: readonly Slot[] = [
  slot(161, THREE, [6, 7], { ...three, ...r(0.2, 0.4) }),
  slot(162, THREE, [7, 8], { ...three, ...r(0.12, 0.25), minSnakeBumps: 1 }),
  slot(163, THREE, [8, 9], { ...three, ...r(0.08, 0.18), minSnakeBumps: 1 }),
  slot(164, THREE, [9, 11], { ...three, ...r(0.04, 0.12), minSnakeBumps: 1, minTeamwork: 1 }),
  // Rüzgâr geri döner.
  slot(165, THREE_WIND, [8, 9], { ...three, ...r(0.08, 0.2), minGusts: 1 }),
  slot(166, THREE_WIND, [9, 10], { ...three, ...r(0.05, 0.14), minGusts: 1 }),
  slot(167, THREE_WIND, [10, 12], { ...three, ...r(0.02, 0.1), minGusts: 1, minSnakeBumps: 1 }),
  // İki yılan.
  slot(168, THREE_TWO_SNAKES, [8, 10], { ...three, ...r(0.08, 0.2), minSnakeBumps: 1 }),
  slot(169, THREE_TWO_SNAKES, [9, 11], { ...three, ...r(0.04, 0.12), minSnakeBumps: 1 }),
  slot(170, THREE_TWO_SNAKES, [10, 13], { ...three, ...r(0, 0.06), minSnakeBumps: 2 }),
];

/** İki penguen; yılan (ve varsa rüzgâr, kum) işe karışır. */
const hiss = (min: number, max: number, rnd = 1): WaveSpec => ({
  penguins: 2,
  par: [min, max],
  desertMatters: true,
  maxSpins: 1,
  maxRandomSolve: rnd,
  allowDeadEnds: true,
});
const solo = (min: number, max: number): WaveSpec => ({ penguins: 1, par: [min, max], maxSpins: 1 });
const trio = (min: number, max: number, rnd = 1): WaveSpec => ({
  penguins: 3,
  par: [min, max],
  desertMatters: true,
  maxSpins: 1,
  maxRandomSolve: rnd,
  allowDeadEnds: true,
});

const waves = (
  level: number,
  width: number,
  height: number,
  colors: number,
  snakes: number,
  wind: number,
  quicksand: number,
  specs: WaveSpec[],
): WaveLevelParams & { level: number } => ({
  level,
  width,
  height,
  rocks: Math.round((width * height) / 16),
  snakes,
  ...(wind > 0 ? { wind } : {}),
  ...(quicksand > 0 ? { quicksand } : {}),
  colors,
  rules: TURN,
  maxStates: 6000,
  triesScale: 4,
  waves: specs,
});

export const WORLD6_C_LEVELS: readonly (WaveLevelParams & { level: number })[] = [
  // Tek ısınma bölümü.
  waves(171, 5, 6, 3, 1, 0, 0, [solo(2, 3), hiss(3, 4), hiss(4, 5, 0.7), hiss(4, 5, 0.7)]),
  waves(172, 5, 6, 3, 1, 0, 0, [hiss(4, 5, 0.6), hiss(4, 5, 0.6), hiss(5, 6, 0.55), hiss(5, 6, 0.5)]),
  waves(173, 5, 6, 3, 1, 1, 0, [hiss(4, 5, 0.5), hiss(5, 6, 0.5), hiss(5, 6, 0.5), hiss(5, 6, 0.45), hiss(6, 7, 0.45)]),
  waves(174, 6, 6, 4, 1, 2, 0, [hiss(4, 5, 0.45), hiss(5, 6, 0.45), hiss(5, 6, 0.4), hiss(6, 7, 0.4), hiss(6, 7, 0.4)]),
  waves(175, 6, 6, 4, 1, 2, 1, [hiss(5, 6, 0.4), hiss(5, 6, 0.4), trio(5, 7, 0.4), hiss(6, 7, 0.35), hiss(6, 7, 0.35)]),
  waves(176, 6, 6, 4, 1, 2, 2, [hiss(5, 6, 0.35), hiss(6, 7, 0.35), trio(6, 7, 0.35), hiss(6, 7, 0.3), hiss(6, 8, 0.3)]),
  waves(177, 6, 7, 4, 2, 2, 1, [hiss(5, 6, 0.3), hiss(6, 7, 0.3), trio(6, 7, 0.3), hiss(6, 8, 0.3), trio(6, 8, 0.3)]),
  waves(178, 6, 7, 4, 2, 2, 2, [hiss(6, 7, 0.3), trio(6, 7, 0.3), hiss(6, 8, 0.25), trio(7, 8, 0.3), hiss(7, 8, 0.25)]),
  waves(179, 6, 7, 4, 2, 2, 2, [hiss(6, 7, 0.25), trio(6, 8, 0.25), hiss(7, 8, 0.25), trio(7, 8, 0.25), trio(7, 9, 0.25)]),
  // Kıta finali.
  waves(180, 6, 8, 5, 2, 3, 2, [hiss(5, 6, 0.25), hiss(6, 7, 0.2), trio(6, 8, 0.25), hiss(7, 8, 0.2), trio(7, 9, 0.2), trio(8, 10, 0.2)]),
];
