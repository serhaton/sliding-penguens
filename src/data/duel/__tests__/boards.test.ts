import { playGame, simulateFairness } from '@/ai/simulate';
import { createGame, DUEL_RULES } from '@/engine';
import { createRng, DUEL_CRITERIA, DUEL_TEAM_COLORS, duelLayoutKey, isRotationSymmetric, soloPar } from '@/generator';

import { desertDuelBoards, desertDuelPool, duelBoardAt, duelBoards, duelTeamColors, getDuelBoard } from '../index';

describe('düello tahtaları', () => {
  it('ilk sürümde 30 tahta var', () => {
    expect(duelBoards).toHaveLength(30);
  });

  it('kimlikler ve düzenler benzersiz', () => {
    expect(new Set(duelBoards.map((b) => b.id)).size).toBe(duelBoards.length);
    expect(new Set(duelBoards.map(duelLayoutKey)).size).toBe(duelBoards.length);
  });

  it.each(duelBoards.map((board) => [board.id, board] as const))('%s geçerli ve adil', (_id, board) => {
    // Motor tahtayı kabul ediyor (hatalı tanımda createGame fırlatır).
    const state = createGame(board);
    expect(board.mode).toBe('duel');
    expect(state.rules).toEqual(DUEL_RULES);

    // Boyut belgede verilen aralıkta: 5×6 ile 6×8 arası.
    expect(state.width).toBeGreaterThanOrEqual(5);
    expect(state.width).toBeLessThanOrEqual(6);
    expect(state.height).toBeGreaterThanOrEqual(6);
    expect(state.height).toBeLessThanOrEqual(8);

    // İki takım, üçer penguen ve üçer igloo.
    expect(state.teams).toEqual([0, 1]);
    for (const team of state.teams) {
      expect(state.penguins.filter((p) => p.team === team)).toHaveLength(3);
      expect(state.igloos.filter((g) => g.team === team)).toHaveLength(3);
    }

    // Tahta simetrik değil; adalet ölçümle sağlanır. Ucuz denetim: iki takımın
    // tek başına en kısa yolu aşağı yukarı aynı uzunlukta.
    expect(isRotationSymmetric(board)).toBe(false);
    const solo = [soloPar(board, 0), soloPar(board, 1)];
    expect(solo[0]).not.toBeNull();
    expect(solo[1]).not.toBeNull();
    expect(Math.abs(solo[0]! - solo[1]!)).toBeLessThanOrEqual(DUEL_CRITERIA.maxSoloGap);
  });

  it.each([
    ['buz', duelBoards],
    ['çöl', desertDuelBoards],
  ] as const)('%s havuzu adil: iki taraf da, ilk oynayan da %%50 dolayında kazanır', (_name, pool) => {
    // Her tahtada dört maç (ikisini alttaki, ikisini üstteki başlatır); havuzun toplamına bakılır.
    const rng = createRng(11);
    let bottom = 0;
    let top = 0;
    let first = 0;
    for (const board of pool) {
      const stats = simulateFairness(board, rng, 4, { players: ['hard', 'hard'], randomOpening: 2 });
      bottom += stats.teamWins[0];
      top += stats.teamWins[1];
      first += stats.firstWinShare * (stats.teamWins[0] + stats.teamWins[1]);
    }
    const decided = bottom + top;
    expect(bottom / decided).toBeGreaterThan(0.38);
    expect(bottom / decided).toBeLessThan(0.62);
    expect(first / decided).toBeGreaterThan(0.38);
    expect(first / decided).toBeLessThan(0.62);
  });

  it('takım renkleri üreticiyle aynı', () => {
    expect(duelTeamColors).toEqual(DUEL_TEAM_COLORS);
    for (const p of duelBoards[0]!.penguins) expect(p.color).toBe(duelTeamColors[p.team ?? 0]);
  });

  it('her tahtada bir maç sonuna kadar oynanabiliyor', () => {
    const rng = createRng(1);
    for (const board of duelBoards) {
      const record = playGame(board, rng, { players: ['medium', 'medium'] });
      expect(record.moves).toBeGreaterThan(0);
      expect(record.moves).toBeLessThanOrEqual(DUEL_RULES.moveLimit!);
    }
  });

  it('kimlikle ve sıra numarasıyla tahta bulunur; sıra sona gelince baştan döner', () => {
    expect(getDuelBoard('duel-1')).toBe(duelBoards[0]);
    expect(getDuelBoard('yok')).toBeUndefined();
    expect(duelBoardAt(0)).toBe(duelBoards[0]);
    expect(duelBoardAt(duelBoards.length)).toBe(duelBoards[0]);
    expect(duelBoardAt(-1)).toBe(duelBoards[duelBoards.length - 1]);
  });
});

describe('takım renkleri', () => {
  const { randomRivalColor, recolorDuelBoard } = jest.requireActual('../index') as typeof import('../index');

  it('rakibin rengi oyuncununkinden hep farklıdır', () => {
    for (const mine of ['blue', 'orange', 'red', 'yellow', 'green', 'purple'] as const) {
      for (const r of [0, 0.2, 0.5, 0.99, 1]) expect(randomRivalColor(mine, () => r)).not.toBe(mine);
    }
  });

  it('tahta boyanınca penguenler ve iglolar takım rengini alır, düzen değişmez', () => {
    const board = duelBoards[0]!;
    const painted = recolorDuelBoard(board, ['green', 'red']);
    for (const p of painted.penguins) expect(p.color).toBe(p.team === 1 ? 'red' : 'green');
    for (const g of painted.igloos) expect(g.color).toBe(g.team === 1 ? 'red' : 'green');
    expect(painted.grid).toEqual(board.grid);
    expect(painted.penguins.map((p) => [p.x, p.y, p.dir])).toEqual(board.penguins.map((p) => [p.x, p.y, p.dir]));
    // Boyanmış her tahta motor için geçerlidir ve takımlar aynı kalır.
    for (const each of duelBoards) {
      const game = createGame(recolorDuelBoard(each, ['purple', 'yellow']));
      expect(game.penguins.map((p) => p.team)).toEqual(createGame(each).penguins.map((p) => p.team));
    }
    // Asıl tahta bozulmaz.
    expect(board.penguins[0]!.color).toBe('blue');
  });
});

describe('çöl düello tahtaları', () => {
  const hasWind = (board: (typeof desertDuelBoards)[number]) => board.grid.some((row) => /[\^>v<]/.test(row));
  const hasSand = (board: (typeof desertDuelBoards)[number]) => board.grid.some((row) => row.includes(':'));
  const hasSnake = (board: (typeof desertDuelBoards)[number]) => (board.snakes?.length ?? 0) > 0;

  it('30 tahta; kimlikler ve düzenler benzersiz, buz tahtalarıyla çakışmaz', () => {
    expect(desertDuelBoards).toHaveLength(30);
    expect(new Set(desertDuelBoards.map((b) => b.id)).size).toBe(30);
    expect(new Set(desertDuelBoards.map(duelLayoutKey)).size).toBe(30);
    for (const board of desertDuelBoards) expect(duelBoards.some((b) => b.id === board.id)).toBe(false);
  });

  it.each(desertDuelBoards.map((board) => [board.id, board] as const))('%s geçerli ve çöle özgü', (_id, board) => {
    const state = createGame(board);
    expect(state.rules).toEqual(DUEL_RULES);
    expect(state.teams).toEqual([0, 1]);
    expect(isRotationSymmetric(board)).toBe(false);
    // Her tahtada en az bir çöl kuralı var.
    expect(hasSand(board) || hasWind(board) || hasSnake(board)).toBe(true);
  });

  it('her tahtada bir maç sonuna kadar oynanabiliyor', () => {
    const rng = createRng(1);
    for (const board of desertDuelBoards) {
      const record = playGame(board, rng, { players: ['medium', 'medium'] });
      expect(record.moves).toBeGreaterThan(0);
      expect(record.moves).toBeLessThanOrEqual(DUEL_RULES.moveLimit!);
    }
  });

  it('oyuncu macerada görmediği kuralla karşılaşmaz', () => {
    // Macera 4: yalnızca bataklık kum.
    const early = desertDuelPool(95);
    expect(early.length).toBeGreaterThanOrEqual(3);
    for (const board of early) expect(hasWind(board) || hasSnake(board)).toBe(false);
    // Macera 5: rüzgâr da gelir, yılan gelmez.
    const mid = desertDuelPool(130);
    expect(mid.some(hasWind)).toBe(true);
    for (const board of mid) expect(hasSnake(board)).toBe(false);
    // Macera 6: hepsi.
    expect(desertDuelPool(160)).toHaveLength(30);
    expect(desertDuelPool(160).some(hasSnake)).toBe(true);
  });

  it('çölde sıra çöl havuzunda döner; getDuelBoard iki havuzu da bulur', () => {
    expect(duelBoardAt(0, true).id).toBe(desertDuelBoards[0]!.id);
    expect(duelBoardAt(0).id).toBe(duelBoards[0]!.id);
    expect(getDuelBoard(desertDuelBoards[3]!.id)).toBe(desertDuelBoards[3]);
  });
});
