/**
 * Düello tahtaları. Simetrik değildirler: iki takımın yerleşimi rastgeledir.
 * Adaleti ölçüm sağlar: bilgisayar-bilgisayara maçlarda iki tarafın da %50'ye
 * yakın kazandığı tahtalar seçilmiştir (`npm run duel:generate`).
 * Ekranlar tahtalara yalnızca buradan ulaşır.
 */
import type { LevelDef, PenguinColor } from '@/engine';

import boards from './boards.json';
import desertBoards from './desert-boards.json';

export const duelBoards: readonly LevelDef[] = boards as LevelDef[];
/** Çöl kıtasındaki oyuncuların tahtaları: bataklık kum, rüzgâr ve yılan çiftleri içerir. */
export const desertDuelBoards: readonly LevelDef[] = desertBoards as LevelDef[];

export function getDuelBoard(id: string): LevelDef | undefined {
  return [...duelBoards, ...desertDuelBoards].find((board) => board.id === id);
}

/** Rüzgâr 121. bölümde, yılan 151. bölümde tanıtılır. */
const WIND_FROM = 121;
const SNAKE_FROM = 151;

/** Oyuncunun bildiği kurallarla oynanabilen çöl tahtaları. */
export function desertDuelPool(reached: number): readonly LevelDef[] {
  const pool = desertDuelBoards.filter(
    (board) =>
      (reached >= WIND_FROM || !board.grid.some((row) => /[\^>v<]/.test(row))) &&
      (reached >= SNAKE_FROM || !board.snakes?.length),
  );
  return pool.length > 0 ? pool : desertDuelBoards;
}

/**
 * Sıra numarasına göre tahta; sona gelince baştan döner. Rövanşlarda ve art
 * arda maçlarda farklı tahtalar gelsin diye kullanılır. `desert`: oyuncu çöl
 * kıtasındaysa çöl tahtaları; `reached` (sıradaki bölüm numarası) verilirse
 * oyuncunun macerada henüz görmediği kuralı içeren tahtalar çıkmaz.
 */
export function duelBoardAt(index: number, desert = false, reached = Infinity): LevelDef {
  const pool = desert ? desertDuelPool(reached) : duelBoards;
  const count = pool.length;
  return pool[((index % count) + count) % count]!;
}

/** Tahta dosyalarındaki varsayılan takım renkleri: takım 0 mavi, takım 1 turuncu. */
export const duelTeamColors: readonly PenguinColor[] = ['blue', 'orange'];

/** Bir düellonun iki takım rengi: [takım 0 (cihaz sahibi), takım 1 (rakip)]. */
export type DuelColors = readonly [PenguinColor, PenguinColor];

const ALL_COLORS: readonly PenguinColor[] = ['blue', 'orange', 'red', 'yellow', 'green', 'purple'];

export function isPenguinColor(value: unknown): value is PenguinColor {
  return ALL_COLORS.includes(value as PenguinColor);
}

/** Rakibin rengi: oyuncununkinden farklı, rastgele bir renk. */
export function randomRivalColor(mine: PenguinColor, random: () => number = Math.random): PenguinColor {
  const others = ALL_COLORS.filter((color) => color !== mine);
  return others[Math.min(others.length - 1, Math.floor(random() * others.length))]!;
}

/**
 * Tahtayı verilen takım renklerine boyar: penguenler ve iglolar takımlarının
 * rengini alır. Tahtanın düzeni ve kuralları değişmez (düelloda eşleşme takıma
 * göredir, renge göre değil).
 */
export function recolorDuelBoard(board: LevelDef, colors: DuelColors): LevelDef {
  return {
    ...board,
    penguins: board.penguins.map((p) => ({ ...p, color: colors[p.team ?? 0] ?? p.color })),
    igloos: board.igloos.map((g) => ({ ...g, color: colors[g.team ?? 0] ?? g.color })),
  };
}
