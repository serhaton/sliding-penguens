/**
 * Macera 5 (Rüzgâr) zorluk eğrisi. Kural: rüzgâr karosuna giren penguen okun
 * yönüne döner ve durmadan o yönde kaymayı sürdürür. Rüzgâr tahtada kestirme
 * yollar açar: kaya ya da başka bir penguen olmadan yön değiştirmenin tek yolu.
 * Aynı karo yanlış yönden gelen pengueni yolundan da çıkarır.
 *
 *   A (121–130) Rüzgâr Geçidi: iki penguen, birkaç rüzgâr karosu. 121 elle yazılmış öğretici.
 *   B (131–140) Fırtına Tepesi: rüzgâr ve bataklık kum birlikte; sonra üç penguen.
 *   C (141–150) Kum Fırtınası: dalgalar.
 *
 * Üretim: npm run levels:generate -- --part 5a|5b|5c --write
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
  wind: number,
  quicksand = 0,
): GenParams => ({
  width,
  height,
  penguins,
  rocks,
  water: 0,
  freeIgloos: true,
  rules: TURN,
  wind,
  ...(quicksand > 0 ? { quicksand } : {}),
});

/** Rüzgâr süs olamaz: bulmacayı değiştirmeli ve en iyi çözümde en az bir kez çevirmeli. */
const slot = (level: number, g: GenParams, par: readonly [number, number], extra: Partial<Slot> = {}): Slot => ({
  level,
  gen: g,
  par,
  blocked: [0, 99],
  extraTaps: [0, 99],
  allowDeadEnds: true,
  maxSpins: 0,
  minGusts: 1,
  desertMatters: true,
  pick: 0.5,
  ...extra,
});

const TWO = gen(5, 6, 2, 2, 3);
const TWO_SAND = gen(6, 6, 2, 3, 3, 2);
const THREE = gen(6, 6, 3, 3, 3);
const THREE_SAND = gen(6, 7, 3, 3, 3, 2);
const two = { candidates: 40000 } as const;
const three = { candidates: 30000, maxStates: 4000, maxSpins: 1 } as const;
const r = (min: number, max: number) => ({ randomSolve: [min, max] as const });

// 121 elle yazılmış tanıtım, 122 pekiştirme.
export const WORLD5_A_SLOTS: readonly Slot[] = [
  slot(122, TWO, [3, 4], { ...two, allowDeadEnds: false, ...r(0.6, 1) }),
  slot(123, TWO, [4, 5], { ...two, ...r(0.35, 0.6) }),
  slot(124, TWO, [5, 6], { ...two, ...r(0.25, 0.45), maxOptimalFirst: 0.5 }),
  slot(125, TWO, [5, 6], { ...two, ...r(0.18, 0.32) }),
  slot(126, TWO, [6, 7], { ...two, ...r(0.12, 0.25) }),
  slot(127, TWO, [6, 7], { ...two, ...r(0.08, 0.18), minGusts: 2 }),
  slot(128, TWO, [7, 8], { ...two, ...r(0.05, 0.14), minGusts: 2 }),
  slot(129, TWO, [7, 9], { ...two, ...r(0.03, 0.1), minGusts: 2 }),
  slot(130, TWO, [8, 10], { ...two, ...r(0, 0.06), minGusts: 2 }),
];

export const WORLD5_B_SLOTS: readonly Slot[] = [
  // Bataklık kum geri döner: rüzgârla savrulup kuma saplanmak.
  slot(131, TWO_SAND, [5, 7], { ...two, ...r(0.2, 0.5), minSinks: 1 }),
  slot(132, TWO_SAND, [6, 7], { ...two, ...r(0.12, 0.25), minSinks: 1 }),
  slot(133, TWO_SAND, [7, 8], { ...two, ...r(0.06, 0.15), minSinks: 1, minTeamwork: 1 }),
  slot(134, TWO_SAND, [8, 10], { ...two, ...r(0, 0.08), minSinks: 1, minTeamwork: 1 }),
  // Üç penguen.
  slot(135, THREE, [6, 7], { ...three, ...r(0.15, 0.3) }),
  slot(136, THREE, [7, 8], { ...three, ...r(0.1, 0.2) }),
  slot(137, THREE, [8, 9], { ...three, ...r(0.06, 0.15), minTeamwork: 1 }),
  slot(138, THREE_SAND, [9, 10], { ...three, ...r(0.04, 0.12), minTeamwork: 1 }),
  slot(139, THREE_SAND, [10, 11], { ...three, ...r(0.02, 0.08), minTeamwork: 1 }),
  slot(140, THREE_SAND, [11, 13], { ...three, ...r(0, 0.05), minTeamwork: 1, minGusts: 2 }),
];

const solo = (min: number, max: number): WaveSpec => ({ penguins: 1, par: [min, max], desertMatters: true });
/** Rüzgârın (ve varsa kumun) işe karıştığı iki penguenli dalga. */
const gust = (min: number, max: number, rnd = 1): WaveSpec => ({
  penguins: 2,
  par: [min, max],
  desertMatters: true,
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
  wind: number,
  quicksand: number,
  specs: WaveSpec[],
): WaveLevelParams & { level: number } => ({
  level,
  width,
  height,
  rocks: Math.round((width * height) / 16),
  wind,
  ...(quicksand > 0 ? { quicksand } : {}),
  colors,
  rules: TURN,
  maxStates: 4000,
  triesScale: 4,
  waves: specs,
});

export const WORLD5_C_LEVELS: readonly (WaveLevelParams & { level: number })[] = [
  // Tek ısınma bölümü.
  waves(141, 5, 6, 3, 2, 0, [solo(1, 3), gust(3, 4), duo(4, 5, 0.7), gust(4, 5, 0.7)]),
  waves(142, 5, 6, 3, 3, 0, [gust(4, 5, 0.6), duo(4, 5, 0.6), gust(5, 6, 0.55), gust(5, 6, 0.5)]),
  waves(143, 5, 6, 3, 3, 0, [gust(4, 5, 0.5), gust(5, 6, 0.5), duo(5, 6, 0.5), gust(5, 6, 0.45), gust(6, 7, 0.45)]),
  waves(144, 6, 6, 4, 3, 0, [gust(4, 5, 0.45), duo(5, 6, 0.45), gust(5, 6, 0.4), gust(6, 7, 0.4), duo(6, 7, 0.4, 2)]),
  waves(145, 6, 6, 4, 3, 2, [gust(5, 6, 0.4), duo(5, 6, 0.4), trio(5, 7, 0.4), gust(6, 7, 0.35), gust(6, 7, 0.35)]),
  waves(146, 6, 6, 4, 3, 2, [gust(5, 6, 0.35), gust(6, 7, 0.35), trio(6, 7, 0.35), gust(6, 7, 0.3), duo(6, 8, 0.3, 2)]),
  waves(147, 6, 7, 4, 4, 2, [gust(5, 6, 0.3), gust(6, 7, 0.3), trio(6, 7, 0.3), gust(6, 8, 0.3), trio(6, 8, 0.3)]),
  waves(148, 6, 7, 4, 4, 2, [gust(6, 7, 0.3), trio(6, 7, 0.3), gust(6, 8, 0.25), trio(7, 8, 0.3), gust(7, 8, 0.25)]),
  waves(149, 6, 7, 4, 4, 3, [gust(6, 7, 0.25), trio(6, 8, 0.25), gust(7, 8, 0.25), trio(7, 8, 0.25), trio(7, 9, 0.25)]),
  // Macera finali.
  waves(150, 6, 8, 5, 5, 3, [gust(5, 6, 0.25), gust(6, 7, 0.2), trio(6, 8, 0.25), gust(7, 8, 0.2), trio(7, 9, 0.2), trio(8, 10, 0.2)]),
];
