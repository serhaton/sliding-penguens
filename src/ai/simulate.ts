/**
 * Bilgisayar-bilgisayara maçlar: tahtaların adil ve keyifli olup olmadığını
 * ölçmek için (geliştirici aracı ve testler; oyunun içinde kullanılmaz).
 */
import { applyMove, createGame, legalMoves, type GameState, type LevelDef, type TeamId } from '@/engine';
import type { Rng } from '@/generator/rng';

import { chooseMove, type Difficulty } from './index';

export interface GameRecord {
  /** Kazanan takım; berabere ise null. */
  winner: TeamId | null;
  /** Toplam hamle (iki takım birlikte). */
  moves: number;
  reason: NonNullable<GameState['result']>['reason'];
}

export interface PlayOptions {
  /** Takım 0 ve takım 1'in zorlukları. */
  players: readonly [Difficulty, Difficulty];
  /**
   * Maçın başında rastgele oynanan hamle sayısı (toplam). Zor yapay zekâ
   * neredeyse belirlenimci olduğundan, farklı maçlar görmek için açılışlar
   * rastgele seçilir.
   */
  randomOpening?: number;
  /** İlk hamleyi yapan takım (verilmezse tahtanın ilk takımı). */
  starter?: TeamId;
  /** Sonsuz döngüye karşı emniyet (hamle sınırı olmayan tahtalar için). */
  maxMoves?: number;
}

/** Tek bir maçı sonuna kadar oynatır. */
export function playGame(board: LevelDef, rng: Rng, options: PlayOptions): GameRecord {
  let state = createGame(board);
  if (options.starter !== undefined && options.starter !== state.turn) state = { ...state, turn: options.starter };
  const maxMoves = options.maxMoves ?? 200;
  const opening = options.randomOpening ?? 0;

  while (!state.result && state.moveCount < maxMoves) {
    const move =
      state.moveCount < opening
        ? rng.pick(legalMoves(state))
        : chooseMove(state, options.players[state.teams.indexOf(state.turn)]!, rng);
    if (!move) break;
    state = applyMove(state, move).state;
  }
  return {
    winner: state.result?.winner ?? null,
    moves: state.moveCount,
    reason: state.result?.reason ?? 'moveLimit',
  };
}

export interface BoardStats {
  games: number;
  /** İlk oynayan (takım 0), ikinci oynayan (takım 1) ve beraberlik sayıları. */
  firstWins: number;
  secondWins: number;
  draws: number;
  /** Sonuçlanan maçlarda ilk oynayanın kazanma oranı (0–1); hiç sonuç yoksa 0.5. */
  firstWinShare: number;
  drawRate: number;
  averageMoves: number;
  shortestGame: number;
  longestGame: number;
  /** Hamle sınırına takılan maçların oranı. */
  limitRate: number;
}

/** Aynı tahtada `games` maç oynatır ve özetler. */
export function simulateBoard(board: LevelDef, rng: Rng, games: number, options: PlayOptions): BoardStats {
  const records = Array.from({ length: games }, () => playGame(board, rng, options));
  const firstWins = records.filter((r) => r.winner === 0).length;
  const secondWins = records.filter((r) => r.winner === 1).length;
  const draws = games - firstWins - secondWins;
  const decided = firstWins + secondWins;
  const lengths = records.map((r) => r.moves);
  return {
    games,
    firstWins,
    secondWins,
    draws,
    firstWinShare: decided > 0 ? firstWins / decided : 0.5,
    drawRate: draws / games,
    averageMoves: lengths.reduce((sum, n) => sum + n, 0) / games,
    shortestGame: Math.min(...lengths),
    longestGame: Math.max(...lengths),
    limitRate: records.filter((r) => r.reason !== 'allHome').length / games,
  };
}

export interface FairnessStats {
  games: number;
  /** Takım 0 (alttaki oyuncu) ve takım 1'in galibiyetleri; maçların yarısını biri, yarısını öteki başlatır. */
  teamWins: readonly [number, number];
  draws: number;
  /** Sonuçlanan maçlarda takım 0'ın payı (0–1): tahtanın bir tarafı kayırıp kayırmadığı. */
  teamShare: number;
  /** Sonuçlanan maçlarda ilk oynayanın payı (0–1): başlamanın avantajı. */
  firstWinShare: number;
  averageMoves: number;
  shortestGame: number;
  /** Hamle sınırına takılan maçların oranı. */
  limitRate: number;
}

/**
 * Simetrik olmayan tahtanın adaleti: `games` maçın yarısını takım 0, yarısını
 * takım 1 başlatır. Hem tarafların (alt / üst) hem de başlamanın payı ölçülür.
 */
export function simulateFairness(board: LevelDef, rng: Rng, games: number, options: PlayOptions): FairnessStats {
  const records = Array.from({ length: games }, (_, i) => {
    const starter: TeamId = i % 2 === 0 ? 0 : 1;
    return { starter, ...playGame(board, rng, { ...options, starter }) };
  });
  const wins = (team: TeamId) => records.filter((r) => r.winner === team).length;
  const teamWins = [wins(0), wins(1)] as const;
  const decided = teamWins[0] + teamWins[1];
  const firstWins = records.filter((r) => r.winner === r.starter).length;
  const lengths = records.map((r) => r.moves);
  return {
    games,
    teamWins,
    draws: games - decided,
    teamShare: decided > 0 ? teamWins[0] / decided : 0.5,
    firstWinShare: decided > 0 ? firstWins / decided : 0.5,
    averageMoves: lengths.reduce((sum, n) => sum + n, 0) / games,
    shortestGame: Math.min(...lengths),
    limitRate: records.filter((r) => r.reason !== 'allHome').length / games,
  };
}
