/**
 * Bir bölümün zorluk ölçütleri. Üretici bunlarla adayları sıralar ve seçer.
 *
 * Bu oyunda zorluk nereden gelir? Penguenler tek bir çizgide ilerlediği için
 * bulmaca bir "doğru sıra" bulmacasıdır:
 *  - blocked   : başlangıçta yuvasına tek dokunuşla varamayan penguenler
 *                (önünde biri var → önce o çekilmeli),
 *  - extraTaps : en iyi çözümde bile iki kez dokunulması gereken penguenler
 *                (karşılıklı engelleme: biri yarı yolda "park eder"),
 *  - optimalFirstRatio : ilk hamlelerin ne kadarı en iyi çözüme götürüyor
 *                (düşükse rastgele dokunmak yıldız kaybettirir),
 *  - deadEnds  : kilitlenme tuzakları.
 */
import { computeSlide, createGame, applyMove, legalMoves, replay, type GameState, type LevelDef } from '@/engine';

import { createRng } from './rng';
import { analyzeLevel, solve } from '@/solver';

export interface Metrics {
  par: number;
  solution: string[];
  penguins: number;
  /** par − penguen sayısı. */
  extraTaps: number;
  blocked: number;
  /** Başlangıçta oynanabilen penguen sayısı. */
  openingMoves: number;
  /** İlk hamlelerden en iyi çözümü koruyanların oranı (0–1). */
  optimalFirstRatio: number;
  /** Ulaşılabilen durum sayısı (sınır aşıldıysa alt sınır). */
  states: number;
  /** Çıkmaz sayısı; durum uzayı tamamen gezilemediyse -1 (bilinmiyor). */
  deadEnds: number;
  losingFirstMoves: number;
  /**
   * En iyi çözümde bir penguenin başka bir penguene çarpıp durduğu hamle
   * sayısı: "park et, çarptır" stratejisinin gerektiği yerler.
   */
  teamwork: number;
  /** En iyi çözümde yerinde dönme (kaymadan) hamlesi sayısı: azı iyidir. */
  spins: number;
  /** En iyi çözümde kırılan çatlak buz sayısı. */
  cracks: number;
  /**
   * Çatlaklar bulmacayı değiştiriyor mu: aynı tahta düz buzla kurulunca en az
   * hamle sayısı farklı çıkıyorsa (ya da çözülemiyorsa) evet. Süs çatlakları eler.
   */
  cracksMatter: boolean;
  /** En iyi çözümde uyandırılan penguen sayısı. */
  wakes: number;
  /** En iyi çözümde bataklık kuma saplanma, rüzgârla dönme ve yılana çarpma sayıları (çöl). */
  sinks: number;
  gusts: number;
  snakeBumps: number;
  /**
   * Çöl parçaları (kum, rüzgâr, yılan) bulmacayı değiştiriyor mu: aynı tahta
   * onlarsız kurulunca en az hamle sayısı farklı çıkıyorsa (ya da çözülemiyorsa) evet.
   */
  desertMatters: boolean;
  /**
   * Rastgele dokunan bir oyuncunun bölümü "makul sürede" (par'ın iki katı hamlede)
   * bitirme oranı (0–1). Yüksekse bölüm düşünmeden de geçilir: par uzun olsa bile
   * kolaydır. Zorluğun oyuncunun hissettiğine en yakın ölçütü budur.
   */
  randomSolve: number;
  /** Tek sayılık zorluk puanı (yalnızca sıralama için). */
  difficulty: number;
}

export const MEASURE_MAX_STATES = 30_000;

/** Rastgele oyuncu benzetimi: deneme sayısı ve hamle bütçesi (par'ın katı). */
const RANDOM_WALKS = 80;
const RANDOM_BUDGET = 2;

/**
 * Rastgele dokunan oyuncu benzetimi. Tohum bölümün içeriğinden türetilir:
 * aynı bölüm her ölçümde aynı sonucu verir.
 */
function randomSolveRate(level: LevelDef, start: GameState, par: number): number {
  let seed = 2166136261;
  for (const ch of JSON.stringify(level.snakes ? [level.grid, level.penguins, level.igloos, level.snakes] : [level.grid, level.penguins, level.igloos])) {
    seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  }
  const rng = createRng(seed >>> 0);
  const budget = par * RANDOM_BUDGET;
  let wins = 0;
  for (let walk = 0; walk < RANDOM_WALKS; walk++) {
    let state = start;
    for (let move = 0; move < budget && !state.result; move++) {
      const moves = legalMoves(state);
      if (moves.length === 0) break;
      state = applyMove(state, moves[rng.int(0, moves.length - 1)]!).state;
    }
    if (state.result) wins++;
  }
  return wins / RANDOM_WALKS;
}

/**
 * Bölüm geçersiz, çözümsüz ya da ölçülemeyecek kadar büyükse null.
 * `maxStates`: gezilecek en fazla durum; düşükse hızlıdır ama büyük durum
 * uzaylı bölümler ölçülemez (çıkmaz sayısı "bilinmiyor" olur ya da null döner).
 */
export function measure(level: LevelDef, maxStates: number = MEASURE_MAX_STATES): Metrics | null {
  const MAX_STATES = maxStates;
  let start;
  try {
    start = createGame(level);
  } catch {
    return null;
  }

  const solved = solve(start, { maxStates: MAX_STATES });
  if (solved.status !== 'solved' || solved.par === 0) return null;
  const analysis = analyzeLevel(start, MAX_STATES);

  const blocked = start.penguins.filter((p) => computeSlide(start, p).enteredIglooId === null).length;

  const firstMoves = legalMoves(start);
  const optimalFirst = firstMoves.filter((move) => {
    const next = solve(applyMove(start, move).state, { maxStates: MAX_STATES });
    return next.status === 'solved' && next.par === solved.par - 1;
  }).length;
  const optimalFirstRatio = firstMoves.length > 0 ? optimalFirst / firstMoves.length : 1;

  // En iyi çözümü oynatıp nasıl hamlelerden oluştuğuna bak.
  const events = replay(start, solved.moves.map((penguinId) => ({ penguinId }))).events;
  const teamwork = events.filter((move) =>
    move.some((e) => e.type === 'bump' && e.obstacle.kind === 'penguin'),
  ).length;
  const spins = events.filter((move) => !move.some((e) => e.type === 'slide')).length;

  const flat = events.flat();
  const cracks = flat.filter((e) => e.type === 'crackBreak').length;
  const wakes = flat.filter((e) => e.type === 'wakeUp').length;
  let cracksMatter = false;
  if (level.grid.some((row) => row.includes('+'))) {
    const plain = solve(createGame({ ...level, grid: level.grid.map((row) => row.replaceAll('+', '.')) }), {
      maxStates: MAX_STATES,
    });
    cracksMatter = plain.status !== 'solved' || plain.par !== solved.par;
  }

  const sinks = flat.filter((e) => e.type === 'sink').length;
  const gusts = flat.filter((e) => e.type === 'gust').length;
  const snakeBumps = flat.filter((e) => e.type === 'bump' && e.obstacle.kind === 'snake').length;
  let desertMatters = false;
  if (level.snakes?.length || level.grid.some((row) => /[:^>v<]/.test(row))) {
    const plain = solve(
      createGame({ ...level, snakes: [], grid: level.grid.map((row) => row.replace(/[:^>v<]/g, '.')) }),
      { maxStates: MAX_STATES },
    );
    desertMatters = plain.status !== 'solved' || plain.par !== solved.par;
  }

  const randomSolve = randomSolveRate(level, start, solved.par);

  const penguins = start.penguins.length;
  const extraTaps = solved.par - penguins;
  const difficulty =
    solved.par +
    blocked * 0.8 +
    extraTaps * 1.5 +
    (1 - optimalFirstRatio) * 3 +
    Math.log2(analysis.states) * 0.4 +
    cracks * 0.5 +
    wakes * 0.5 +
    (sinks + gusts + snakeBumps) * 0.4 +
    (!analysis.truncated && analysis.deadEnds > 0 ? 2 + Math.min(3, analysis.losingFirstMoves) : 0) +
    // Düşünmeden geçilemeyen bölüm, aynı uzunluktaki bir bölümden belirgin biçimde zordur.
    (1 - randomSolve) * 8;

  return {
    par: solved.par,
    solution: solved.moves,
    penguins,
    extraTaps,
    blocked,
    openingMoves: analysis.openingMoves,
    optimalFirstRatio,
    states: analysis.states,
    deadEnds: analysis.truncated ? -1 : analysis.deadEnds,
    losingFirstMoves: analysis.losingFirstMoves,
    teamwork,
    spins,
    cracks,
    cracksMatter,
    wakes,
    sinks,
    gusts,
    snakeBumps,
    desertMatters,
    randomSolve,
    difficulty: Math.round(difficulty * 10) / 10,
  };
}
