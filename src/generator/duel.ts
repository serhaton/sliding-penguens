/**
 * Düello tahtası üreticisi: iki takım için ayrı ayrı, rastgele yerleşim.
 *
 * Tahtalar simetrik DEĞİLDİR. Simetrik tahtada iki oyuncu birebir aynı durumu
 * görür, geriye yalnızca "kim önce oynuyor" farkı kalır ve ilk oynayan öne geçer.
 * Burada her takımın penguenleri, yuvaları ve çevresindeki engeller farklıdır;
 * adaleti yerleşim değil ölçüm sağlar: aday tahtalar iki takım da sırayla
 * başlatılarak oynatılır ve yalnızca iki tarafın da %50'ye yakın kazandığı
 * tahtalar seçilir (bkz. DUEL_CRITERIA, ai/simulate.ts → simulateFairness).
 *
 * Yerleşim: takım 0'ın penguenleri alt yarıda başlar, iglooları üst yarıdadır;
 * takım 1 tersidir. İki takım yuvaya gitmek için birbirinin içinden geçmek
 * zorundadır.
 */
import { createGame, DIR_VECTORS, DIRECTIONS, type Direction, type LevelDef, type PenguinColor, type TeamId } from '@/engine';
import { solve } from '@/solver';

import type { Rng } from './rng';

export interface DuelGenParams {
  width: number;
  height: number;
  /** Takım başına penguen (ve igloo) sayısı. */
  penguins: number;
  rocks: number;
  water: number;
  /**
   * Bir penguenin, tek başına yuvasına varması için gereken en fazla dokunuş
   * (varsayılan 3). Büyüdükçe maçlar uzar ve hamle sınırına takılır.
   */
  maxTaps?: number;
  /** Çöl tahtaları: bataklık kum, rüzgâr ve yılan sayıları (verilmezse yok). */
  quicksand?: number;
  wind?: number;
  snakes?: number;
}

/** Takım renkleri: 0 → mavi, 1 → turuncu (data/duel/index.ts ile aynı olmalı; test denetler). */
export const DUEL_TEAM_COLORS: readonly [PenguinColor, PenguinColor] = ['blue', 'orange'];

const OPPOSITE: Record<Direction, Direction> = { up: 'down', down: 'up', left: 'right', right: 'left' };
const WIND_CHARS: Record<Direction, string> = { up: '^', right: '>', down: 'v', left: '<' };
/** Bir hücre karakterinin 180° döndürülmüş karşılığı (rüzgâr ters yöne eser, gerisi aynı kalır). */
const ROTATED_CHAR: Record<string, string> = { '^': 'v', v: '^', '<': '>', '>': '<' };

/** Bir hücrenin 180° döndürülmüş karşılığı. */
export function rotate180(x: number, y: number, width: number, height: number): { x: number; y: number } {
  return { x: width - 1 - x, y: height - 1 - y };
}

/** Yerleştirme başarısız olursa null döner; çağıran yeniden dener. */
export function generateDuelBoard(rng: Rng, params: DuelGenParams, id = 'duel'): LevelDef | null {
  const { width, height } = params;
  const grid: string[][] = Array.from({ length: height }, () => Array<string>(width).fill('.'));
  const taken = new Set<number>();
  const key = (x: number, y: number) => y * width + x;

  /** Hücre boşsa ayırır. */
  const claim = (x: number, y: number): boolean => {
    if (taken.has(key(x, y))) return false;
    taken.add(key(x, y));
    return true;
  };
  /** Verilen satır aralığında rastgele boş bir hücre ayırır. */
  const pickCell = (rowFrom: number, rowTo: number): { x: number; y: number } | null => {
    for (let attempt = 0; attempt < 40; attempt++) {
      const x = rng.int(0, width - 1);
      const y = rng.int(rowFrom, rowTo);
      if (claim(x, y)) return { x, y };
    }
    return null;
  };

  // --- Engeller: tahtanın her yerine, rastgele ---
  for (const [count, ch] of [[params.rocks, '#'], [params.water, '~']] as const) {
    for (let i = 0; i < count; i++) {
      const cell = pickCell(0, height - 1);
      if (cell) grid[cell.y]![cell.x] = ch;
    }
  }

  // Tek sayılı yükseklikte orta satır kimsenin başlangıç ya da yuva satırı değildir.
  const half = Math.floor(height / 2);
  const penguins: LevelDef['penguins'] = [];
  const igloos: LevelDef['igloos'] = [];

  /**
   * Sabit engel mi? (kenar, kaya, su ya da igloo) Penguenler sayılmaz: onlar
   * maç boyunca yer değiştirir, yolu kalıcı olarak kapatmazlar.
   */
  const iglooCells = new Set<number>();
  const blocked = (x: number, y: number) =>
    x < 0 || y < 0 || x >= width || y >= height || grid[y]![x] !== '.' || iglooCells.has(key(x, y));

  /**
   * Penguenin tek başına izleyeceği yol ("çarpınca dön" kuralıyla): her kaymada
   * ilk kez geçtiği hücreler. `visits[k]`, (k+1). dokunuşta geçilen hücrelerdir.
   */
  const soloRoute = (startX: number, startY: number, startDir: Direction, slides: number) => {
    const visits: { x: number; y: number }[][] = [];
    const seen = new Set<number>([key(startX, startY)]);
    let x = startX;
    let y = startY;
    let d = DIRECTIONS.indexOf(startDir);
    for (let k = 0; k < slides; k++) {
      const step = DIR_VECTORS[DIRECTIONS[d]!];
      const cells: { x: number; y: number }[] = [];
      while (!blocked(x + step.x, y + step.y)) {
        x += step.x;
        y += step.y;
        if (!seen.has(key(x, y))) {
          seen.add(key(x, y));
          cells.push({ x, y });
        }
      }
      visits.push(cells);
      d = (d + 1) % 4;
    }
    return visits;
  };

  // Penguenler sırayla, bir o takımdan bir bu takımdan yerleşir: tahta dolarken
  // iki takım da aynı ölçüde zorlanır.
  for (let i = 0; i < params.penguins; i++) {
    for (const team of [0, 1] as const) {
      // Takım 0 altta başlar, yuvası üsttedir; takım 1 tersi.
      const start = team === 0 ? pickCell(height - half, height - 1) : pickCell(0, half - 1);
      if (!start) return null;
      const dir = rng.pick(DIRECTIONS);
      const inHomeHalf = (y: number) => (team === 0 ? y < half : y >= height - half);

      // Igloo, penguenin kendi yolunun üstüne konur: tek başına birkaç dokunuşta
      // varabileceği, tahtanın karşı yarısındaki bir hücre. Böylece her penguenin
      // yuvası ulaşılabilirdir; işi zorlaştıran, yolların birbirini kesmesidir.
      const route = soloRoute(start.x, start.y, dir, params.maxTaps ?? 3);
      const options = route
        .slice(1)
        .flat()
        .filter((c) => inHomeHalf(c.y) && !taken.has(key(c.x, c.y)));
      const home = rng.shuffle(options).find((option) => claim(option.x, option.y));
      if (!home) return null;
      iglooCells.add(key(home.x, home.y));

      const tag = team === 0 ? 'a' : 'b';
      igloos.push({ id: `g${tag}${i + 1}`, x: home.x, y: home.y, team });
      penguins.push({ id: `${tag}${i + 1}`, color: DUEL_TEAM_COLORS[team], team, dir, x: start.x, y: start.y });
    }
  }

  // --- Çöl: bataklık kum, rüzgâr ve yılanlar, boş kalan hücrelere ---
  for (let i = 0; i < (params.quicksand ?? 0); i++) {
    const cell = pickCell(0, height - 1);
    if (!cell) return null;
    grid[cell.y]![cell.x] = ':';
  }
  for (let i = 0; i < (params.wind ?? 0); i++) {
    const cell = pickCell(0, height - 1);
    if (!cell) return null;
    grid[cell.y]![cell.x] = WIND_CHARS[rng.pick(DIRECTIONS)];
  }
  const snakes: NonNullable<LevelDef['snakes']> = [];
  for (let i = 0; i < (params.snakes ?? 0); i++) {
    const cell = pickCell(0, height - 1);
    if (!cell) return null;
    snakes.push({ id: `s${i + 1}`, x: cell.x, y: cell.y, dir: rng.pick(DIRECTIONS) });
  }

  return {
    id,
    mode: 'duel',
    grid: grid.map((row) => row.join('')),
    penguins,
    igloos,
    ...(snakes.length > 0 ? { snakes } : {}),
  };
}

/** Tahta 180° döndürmeye göre simetrik mi? (Testler: tahtaların simetrik OLMADIĞINI denetler.) */
export function isRotationSymmetric(board: LevelDef): boolean {
  const height = board.grid.length;
  const width = board.grid[0]?.length ?? 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const m = rotate180(x, y, width, height);
      const ch = board.grid[y]![x]!;
      if ((ROTATED_CHAR[ch] ?? ch) !== board.grid[m.y]![m.x]) return false;
    }
  }
  const teamA = board.penguins.filter((p) => (p.team ?? 0) === 0);
  const teamB = board.penguins.filter((p) => p.team === 1);
  if (teamA.length !== teamB.length) return false;
  const penguinsMatch = teamA.every((p) => {
    const m = rotate180(p.x, p.y, width, height);
    return teamB.some((q) => q.x === m.x && q.y === m.y && q.dir === OPPOSITE[p.dir]);
  });
  const homesA = board.igloos.filter((g) => g.team === 0);
  const homesB = board.igloos.filter((g) => g.team === 1);
  const igloosMatch =
    homesA.length === homesB.length &&
    homesA.every((g) => {
      const m = rotate180(g.x, g.y, width, height);
      return homesB.some((h) => h.x === m.x && h.y === m.y);
    });
  const snakes = board.snakes ?? [];
  const snakesMatch = snakes.every((k) => {
    const m = rotate180(k.x, k.y, width, height);
    return snakes.some((q) => q !== k && q.x === m.x && q.y === m.y && q.dir === OPPOSITE[k.dir]);
  });
  return penguinsMatch && igloosMatch && snakesMatch;
}

/**
 * Bir takım, rakip hiç yokmuş gibi, bütün penguenlerini en az kaç hamlede
 * yuvaya sokar? Tahtanın "uzunluğunu" ölçer: çok küçükse maç birkaç hamlede
 * biter, çok büyükse hamle sınırına takılır. Çözüm yoksa (ya da arama sınırı
 * aşılırsa) null.
 */
export function soloPar(board: LevelDef, team: TeamId, maxStates = 20_000): number | null {
  const game = createGame(board);
  const alone = {
    ...game,
    penguins: game.penguins.filter((p) => p.team === team),
    teams: [team],
    turn: team,
    rules: { ...game.rules, moveLimit: null },
  };
  const result = solve(alone, { maxStates });
  return result.status === 'solved' ? result.par : null;
}

/**
 * Bir tahtanın oyuna alınması için ölçütler. Zor'a karşı Zor maçlarla ölçülür;
 * maçların yarısını takım 0, yarısını takım 1 başlatır
 * (bkz. scripts/generate-duel.ts ve ai/simulate.ts → simulateFairness).
 */
export const DUEL_CRITERIA = {
  /** Maç başında rastgele oynanan hamle sayısı: farklı açılışlar denensin. */
  randomOpening: 2,
  /** Kaba eleme ve doğrulama için oynatılan maç sayıları. */
  screenGames: 12,
  verifyGames: 100,
  /** İki takımın tek başına en kısa çözümleri arasındaki en büyük fark (ucuz ön eleme). */
  maxSoloGap: 1,
  /** Sonuçlanan maçlarda takım 0'ın (alttaki oyuncu) kazanma payı: iki taraf da %50'ye yakın. */
  teamShare: [0.42, 0.58],
  /** Hamle sınırına takılan maçların en yüksek oranı (kilitlenen tahtalar düşer). */
  maxLimitRate: 0.3,
  /** Sonuçlanan maçlarda ilk oynayanın kazanma payı bu aralıkta olmalı. */
  firstWinShare: [0.38, 0.62],
  /** Ortalama maç uzunluğu (toplam hamle). */
  averageMoves: [12, 25],
  /** En kısa maç: ilk birkaç hamlede biten maç olmamalı. */
  shortestGame: 8,
} as const;

/** Simülasyon sonucu ölçütleri geçiyor mu? Kaba elemede sınırlar biraz gevşektir. */
export function passesDuelCriteria(
  stats: {
    limitRate: number;
    firstWinShare: number;
    teamShare: number;
    averageMoves: number;
    shortestGame: number;
  },
  stage: 'screen' | 'verify',
): boolean {
  const slack = stage === 'screen' ? 0.1 : 0;
  const [shareMin, shareMax] = DUEL_CRITERIA.firstWinShare;
  const [movesMin, movesMax] = DUEL_CRITERIA.averageMoves;
  const [teamMin, teamMax] = DUEL_CRITERIA.teamShare;
  return (
    stats.teamShare >= teamMin - slack &&
    stats.teamShare <= teamMax + slack &&
    stats.limitRate <= DUEL_CRITERIA.maxLimitRate + slack &&
    stats.firstWinShare >= shareMin - slack &&
    stats.firstWinShare <= shareMax + slack &&
    stats.averageMoves >= movesMin - slack * 20 &&
    stats.averageMoves <= movesMax + slack * 20 &&
    stats.shortestGame >= DUEL_CRITERIA.shortestGame - (stage === 'screen' ? 2 : 0)
  );
}

/** Tahtanın düzenini özetleyen anahtar: birebir aynı iki tahta seçilmesin. */
export function duelLayoutKey(board: LevelDef): string {
  const cells = (items: readonly { x: number; y: number }[]) =>
    items
      .map((item) => `${item.x},${item.y}`)
      .sort()
      .join(';');
  return [
    board.grid.join('/'),
    cells(board.penguins.filter((p) => (p.team ?? 0) === 0)),
    cells(board.penguins.filter((p) => p.team === 1)),
    cells(board.igloos.filter((g) => g.team === 0)),
    cells(board.igloos.filter((g) => g.team === 1)),
    ...(board.snakes?.length ? [board.snakes.map((k) => `${k.x},${k.y},${k.dir}`).sort().join(';')] : []),
  ].join('|');
}
