/** Çöl mekanikleri: bataklık kum, rüzgâr karosu ve yılan. */
import { applyMove } from '../applyMove';
import { deserialize, serialize, stateKey } from '../serialize';
import { game, penguin, play, types } from './helpers';

const TURN = { rules: { turnOnBump: true } };

describe('bataklık kum', () => {
  it('üstüne gelen penguen durur; çarpma sayılmaz, dönmez', () => {
    const s = game(['..:..', '.....'], [{ id: 'a', color: 'blue', dir: 'right', x: 0, y: 0 }], [
      { color: 'blue', x: 0, y: 1 },
    ], TURN);
    const { state, events } = applyMove(s, { penguinId: 'a' });
    expect(penguin(state, 'a')).toMatchObject({ x: 2, y: 0, dir: 'right' });
    expect(types(events)).toEqual(['slide', 'sink']);
  });

  it('sonraki dokunuşta yoluna devam eder', () => {
    const s = game(['..:..', '.....'], [{ id: 'a', color: 'blue', dir: 'right', x: 0, y: 0 }], [
      { color: 'blue', x: 0, y: 1 },
    ]);
    expect(penguin(play(s, 'a', 'a'), 'a')).toMatchObject({ x: 4, y: 0 });
  });

  it('art arda iki bataklıkta iki kez durur', () => {
    const s = game(['.::..'], [{ id: 'a', color: 'blue', dir: 'right', x: 0, y: 0 }], [{ color: 'blue', x: 4, y: 0 }]);
    expect(penguin(play(s, 'a'), 'a').x).toBe(1);
    expect(penguin(play(s, 'a', 'a'), 'a').x).toBe(2);
    expect(play(s, 'a', 'a', 'a').result?.winner).toBe(0);
  });
});

describe('rüzgâr karosu', () => {
  it('pengueni okun yönüne çevirir ve kayma sürer', () => {
    const s = game(['..v..', '.....', '.....'], [{ id: 'a', color: 'blue', dir: 'right', x: 0, y: 0 }], [
      { color: 'blue', x: 4, y: 2 },
    ]);
    const { state, events } = applyMove(s, { penguinId: 'a' });
    expect(penguin(state, 'a')).toMatchObject({ x: 2, y: 2, dir: 'down' });
    expect(events[0]).toMatchObject({
      type: 'slide',
      dir: 'right',
      distance: 4,
      path: [{ x: 1, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 1 }, { x: 2, y: 2 }],
    });
    expect(events).toContainEqual({ type: 'gust', penguinId: 'a', at: { x: 2, y: 0 }, from: 'right', to: 'down', step: 2 });
  });

  it('rüzgârla yuvaya girilebilir', () => {
    const s = game(['..v', '...', '...'], [{ id: 'a', color: 'blue', dir: 'right', x: 0, y: 0 }], [{ color: 'blue', x: 2, y: 2 }]);
    expect(play(s, 'a').result?.winner).toBe(0);
  });

  it('çarpınca dön: dönüş rüzgârın verdiği yönden hesaplanır', () => {
    const s = game(['..v', '...'], [{ id: 'a', color: 'blue', dir: 'right', x: 0, y: 0 }], [{ color: 'blue', x: 0, y: 1 }], TURN);
    const { state, events } = applyMove(s, { penguinId: 'a' });
    // Aşağı döndü, (2,1)'de kenara çarptı, saat yönünde sola döndü.
    expect(penguin(state, 'a')).toMatchObject({ x: 2, y: 1, dir: 'left' });
    expect(events).toContainEqual({ type: 'turn', penguinId: 'a', from: 'down', to: 'left' });
  });

  it('aynı yöne esen rüzgâr bir şey değiştirmez', () => {
    const s = game(['.>..'], [{ id: 'a', color: 'blue', dir: 'right', x: 0, y: 0 }], [{ color: 'blue', x: 3, y: 0 }]);
    const { events } = applyMove(s, { penguinId: 'a' });
    expect(types(events)).not.toContain('gust');
  });

  it('halka kuran rüzgârlar sonsuz döngüye sokmaz', () => {
    const s = game(['.>v', '.^<', '...'], [{ id: 'a', color: 'blue', dir: 'right', x: 0, y: 0 }], [{ color: 'blue', x: 0, y: 2 }]);
    const { state, accepted } = applyMove(s, { penguinId: 'a' });
    expect(accepted).toBe(true);
    expect(penguin(state, 'a').status).toBe('active');
  });

  it('rüzgâr karosunda duran penguene dokununca kendi yönünde kayar', () => {
    const s = game(['.v.', '.#.', '...'], [{ id: 'a', color: 'blue', dir: 'right', x: 0, y: 0 }], [{ color: 'blue', x: 0, y: 2 }], TURN);
    const stopped = play(s, 'a');
    expect(penguin(stopped, 'a')).toMatchObject({ x: 1, y: 0, dir: 'left' });
    expect(penguin(play(stopped, 'a'), 'a')).toMatchObject({ x: 0, y: 0 });
  });
});

describe('yılan', () => {
  const snakeLevel = () =>
    game(
      ['.....', '.....', '.....'],
      [{ id: 'a', color: 'blue', dir: 'right', x: 0, y: 2 }],
      [{ color: 'blue', x: 0, y: 0 }],
      { snakes: [{ id: 'k', x: 3, y: 0, dir: 'down' }], ...TURN },
    );

  it('her hamleden sonra bir hücre ilerler, önü kapanınca geri döner', () => {
    let s = snakeLevel();
    const first = applyMove(s, { penguinId: 'a' });
    // Penguen (4,2)'ye kaydı; yılan (3,1)'e indi.
    expect(first.state.snakes[0]).toMatchObject({ x: 3, y: 1, dir: 'down' });
    expect(first.events).toContainEqual({
      type: 'snakeMove', snakeId: 'k', from: { x: 3, y: 0 }, to: { x: 3, y: 1 }, dir: 'down', reversed: false,
    });
    s = play(first.state, 'a'); // penguen yukarı: (4,0); yılan (3,2)
    expect(s.snakes[0]).toMatchObject({ x: 3, y: 2 });
    s = play(s, 'a'); // yılanın önü kenar: geri döner, (3,1)
    expect(s.snakes[0]).toMatchObject({ x: 3, y: 1, dir: 'up' });
  });

  it('penguen için engeldir', () => {
    const s = game(['.....'], [{ id: 'a', color: 'blue', dir: 'right', x: 0, y: 0 }], [{ color: 'blue', x: 4, y: 0 }], {
      snakes: [{ id: 'k', x: 2, y: 0, dir: 'up' }],
    });
    const { state, events } = applyMove(s, { penguinId: 'a' });
    expect(penguin(state, 'a').x).toBe(1);
    expect(events).toContainEqual({ type: 'bump', penguinId: 'a', at: { x: 1, y: 0 }, obstacle: { kind: 'snake', snakeId: 'k' } });
    // İki yanı da kapalı (tek satır): yılan yerinde kalır.
    expect(state.snakes[0]).toMatchObject({ x: 2, y: 0, dir: 'up' });
  });

  it('penguen yılanın yolunu keser: yılan geri döner', () => {
    const s = game(
      ['...', '...', '...'],
      [{ id: 'a', color: 'blue', dir: 'right', x: 0, y: 1 }],
      [{ color: 'blue', x: 0, y: 0 }],
      { snakes: [{ id: 'k', x: 2, y: 0, dir: 'down' }] },
    );
    const after = play(s, 'a'); // penguen (2,1)'e gelir, yılanın önü kapanır
    expect(after.snakes[0]).toMatchObject({ x: 2, y: 0, dir: 'down' });
  });

  it('yalnızca düz zeminde ilerler; yuvaya ve kuma girmez', () => {
    const s = game(
      ['.:...'],
      [{ id: 'a', color: 'blue', dir: 'right', x: 3, y: 0 }],
      [{ color: 'blue', x: 0, y: 0 }],
      { snakes: [{ id: 'k', x: 2, y: 0, dir: 'left' }], ...TURN },
    );
    // Penguen (4,0)'a kayar. Yılanın solu kum: geri döner, (3,0)'a gider.
    expect(play(s, 'a').snakes[0]).toMatchObject({ x: 3, y: 0, dir: 'right' });
  });

  it('durum anahtarı ve serileştirme yılanı taşır', () => {
    const s = snakeLevel();
    const moved = play(s, 'a');
    expect(stateKey(moved)).not.toBe(stateKey({ ...moved, snakes: s.snakes }));
    expect(deserialize(serialize(moved))).toEqual(moved);
  });

  it('oyun bitince yılan kıpırdamaz', () => {
    const s = game(['...', '...'], [{ id: 'a', color: 'blue', dir: 'right', x: 0, y: 0 }], [{ color: 'blue', x: 2, y: 0 }], {
      snakes: [{ id: 'k', x: 0, y: 1, dir: 'right' }],
    });
    const { state, events } = applyMove(s, { penguinId: 'a' });
    expect(state.result?.winner).toBe(0);
    expect(types(events)).not.toContain('snakeMove');
  });
});
