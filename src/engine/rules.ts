/**
 * Kayma kuralları — durumu değiştirmeyen saf sorgular.
 * `applyMove`, çözücü, yapay zekâ ve arayüz (ipucu oku, "hayır" animasyonu)
 * hepsi buradaki `computeSlide` üzerinden aynı kuralı okur.
 */
import { DIR_VECTORS, OPPOSITE, WIND_DIRS, cellIndex, inBounds } from './grid';
import type { Direction, GameState, Igloo, Move, Obstacle, Penguin, Snake, TeamId, Vec } from './types';

export interface SlideResult {
  /** Penguenin sırayla girdiği hücreler (igloya girdiyse sonuncusu igloo hücresi). */
  readonly path: readonly Vec[];
  /** Çarpıp durduğu engel; igloya girdiyse null. */
  readonly obstacle: Obstacle | null;
  /** Girdiği igloo; girmediyse null. */
  readonly enteredIglooId: string | null;
  /** Kayma bittiğinde baktığı yön (rüzgâr karosu çevirmediyse başlangıç yönü). */
  readonly dir: Direction;
  /** Rüzgârın çevirdiği yerler: `step` = `path` içindeki sıra (1'den başlar). */
  readonly gusts: readonly { readonly step: number; readonly from: Direction; readonly to: Direction }[];
  /** Bataklık kuma saplanıp durdu (engel yok, çarpma yok). */
  readonly sunk: boolean;
}

/** Penguen bu igloya girebilir mi? */
export function canEnterIgloo(state: GameState, penguin: Penguin, igloo: Igloo): boolean {
  if (igloo.capacity !== null && igloo.occupants >= igloo.capacity) return false;
  return state.rules.iglooMatch === 'color'
    ? igloo.color === penguin.color
    : igloo.team === penguin.team;
}

/**
 * Penguen dokunulsa ne olurdu? Baktığı yönde hücre hücre ilerler:
 * - tahta kenarı, kaya, su, yılan, tahtadaki başka bir penguen (uyuyan dahil)
 *   ya da giremeyeceği bir igloo → hemen önündeki hücrede durur;
 * - kendi igloosu → içeri girer;
 * - bataklık kum → üstüne girer ve orada durur;
 * - rüzgâr karosu → üstüne girer, okun yönüne döner ve kaymayı sürdürür.
 * `path` boşsa penguen hiç kıpırdayamıyor demektir.
 */
export function computeSlide(state: GameState, penguin: Penguin): SlideResult {
  let dir = penguin.dir;
  const path: Vec[] = [];
  const gusts: { step: number; from: Direction; to: Direction }[] = [];
  let x = penguin.x;
  let y = penguin.y;
  /** Rüzgâr karoları halka kurarsa sonsuz döngü olmasın: aynı karoya aynı yönde ikinci giriş durdurur. */
  let seen: Set<number> | null = null;
  const stop = (obstacle: Obstacle | null, enteredIglooId: string | null = null, sunk = false): SlideResult => ({
    path,
    obstacle,
    enteredIglooId,
    dir,
    gusts,
    sunk,
  });

  for (;;) {
    const step = DIR_VECTORS[dir];
    const nx = x + step.x;
    const ny = y + step.y;

    if (!inBounds(state, nx, ny)) return stop({ kind: 'wall' });

    const index = cellIndex(state, nx, ny);
    const cell = state.cells[index]!;
    if (cell === 'rock' || cell === 'water') return stop({ kind: cell });

    const other = state.penguins.find((p) => p.status !== 'home' && p.x === nx && p.y === ny);
    if (other) return stop({ kind: 'penguin', penguinId: other.id });

    const snake = state.snakes.find((k) => k.x === nx && k.y === ny);
    if (snake) return stop({ kind: 'snake', snakeId: snake.id });

    const igloo = state.igloos.find((g) => g.x === nx && g.y === ny);
    if (igloo) {
      if (canEnterIgloo(state, penguin, igloo)) {
        path.push({ x: nx, y: ny });
        return stop(null, igloo.id);
      }
      return stop({ kind: 'igloo', iglooId: igloo.id });
    }

    path.push({ x: nx, y: ny });
    x = nx;
    y = ny;

    if (cell === 'quicksand') return stop(null, null, true);

    const wind = WIND_DIRS[cell];
    if (wind) {
      const mark = index * 4 + ['up', 'right', 'down', 'left'].indexOf(dir);
      seen ??= new Set();
      if (seen.has(mark)) return stop(null);
      seen.add(mark);
      if (wind !== dir) {
        gusts.push({ step: path.length, from: dir, to: wind });
        dir = wind;
      }
    }
  }
}

/** Yılan bu hücreye girebilir mi? Yalnızca boş, düz zemin. */
function snakeCanEnter(state: GameState, snakes: readonly Snake[], self: Snake, x: number, y: number): boolean {
  if (!inBounds(state, x, y)) return false;
  if (state.cells[cellIndex(state, x, y)] !== 'ice') return false;
  if (state.penguins.some((p) => p.status !== 'home' && p.x === x && p.y === y)) return false;
  if (state.igloos.some((g) => g.x === x && g.y === y)) return false;
  return !snakes.some((k) => k.id !== self.id && k.x === x && k.y === y);
}

export interface SnakeStep {
  readonly snake: Snake;
  readonly from: Vec;
  readonly moved: boolean;
  readonly reversed: boolean;
}

/**
 * Yılanların bir sonraki adımı (hamleden sonraki durumda çağrılır). Sırayla
 * ilerlerler: listede önce gelen yılan önce kıpırdar, sonraki onun yeni yerini görür.
 * Arayüz de yılanın bir sonraki hamlede nereye gideceğini buradan okur.
 */
export function stepSnakes(state: GameState): SnakeStep[] {
  const snakes = [...state.snakes];
  return snakes.map((snake, i) => {
    const from = { x: snake.x, y: snake.y };
    for (const [dir, reversed] of [[snake.dir, false], [OPPOSITE[snake.dir], true]] as const) {
      const v = DIR_VECTORS[dir];
      if (snakeCanEnter(state, snakes, snake, snake.x + v.x, snake.y + v.y)) {
        const next = { ...snake, x: snake.x + v.x, y: snake.y + v.y, dir };
        snakes[i] = next;
        return { snake: next, from, moved: true, reversed };
      }
    }
    return { snake, from, moved: false, reversed: false };
  });
}

/** Penguen şu an kayabilir mi (sıra ve oyun sonu hesaba katılmadan)? */
export function canSlide(state: GameState, penguin: Penguin): boolean {
  return penguin.status === 'active' && computeSlide(state, penguin).path.length > 0;
}

/**
 * Penguene dokunmak geçerli bir hamle mi? "Çarpınca dön" kuralında önü kapalı
 * penguen de oynanabilir: yerinde döner.
 */
export function canAct(state: GameState, penguin: Penguin): boolean {
  if (penguin.status !== 'active') return false;
  return state.rules.turnOnBump || computeSlide(state, penguin).path.length > 0;
}

/** Bir takımın yapabileceği hamleler (sıra kimde olursa olsun). */
export function legalMovesFor(state: GameState, team: TeamId): Move[] {
  if (state.result) return [];
  return state.penguins
    .filter((p) => p.team === team && canAct(state, p))
    .map((p) => ({ penguinId: p.id }));
}

/** Sırası gelen takımın yapabileceği hamleler. Oyun bittiyse boş. */
export function legalMoves(state: GameState): Move[] {
  return legalMovesFor(state, state.turn);
}

/** Takım → yuvadaki penguen sayısı. */
export function homeCounts(state: GameState): Record<TeamId, number> {
  const counts: Record<TeamId, number> = {};
  for (const team of state.teams) counts[team] = 0;
  for (const p of state.penguins) {
    if (p.status === 'home') counts[p.team] = (counts[p.team] ?? 0) + 1;
  }
  return counts;
}

export function isTeamHome(state: GameState, team: TeamId): boolean {
  return state.penguins.every((p) => p.team !== team || p.status === 'home');
}

/**
 * Tek oyunculuda: oyun bitmedi ama hiçbir penguen kıpırdayamıyor.
 * Kaybetmek yok — arayüz oyuncuyu "geri al / baştan başla"ya yönlendirir.
 */
export function isStuck(state: GameState): boolean {
  return !state.result && state.teams.length === 1 && legalMoves(state).length === 0;
}
