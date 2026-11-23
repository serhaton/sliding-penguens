/** Play Games deposu: sahte bir kayıtlı oyun deposuyla sınanır. */
import { MemoryLocalStore } from '../backends/MemoryWalletBackend';
import { PlayGamesWalletBackend, type PlayGamesStore } from '../backends/PlayGamesWalletBackend';
import { WalletService } from '../WalletService';

/** Play Games kayıtlı oyunlarını taklit eden sahte depo: aynı anda iki çağrıya dayanamaz. */
function fakeStore() {
  const data = new Map<string, string>();
  const listeners = new Set<() => void>();
  const state = { signedIn: true, busy: false, overlaps: 0, writes: 0 };
  const guard = async <T>(job: () => T): Promise<T> => {
    if (state.busy) state.overlaps++;
    state.busy = true;
    await Promise.resolve();
    try {
      return job();
    } finally {
      state.busy = false;
    }
  };
  const store: PlayGamesStore = {
    isSignedIn: () => state.signedIn,
    readAll: (prefix) => guard(() => Object.fromEntries([...data].filter(([key]) => key.startsWith(prefix)))),
    write: (name, value) =>
      guard(() => {
        state.writes++;
        data.set(name, value);
      }),
    onSignInChange: (callback) => {
      listeners.add(callback);
      return () => void listeners.delete(callback);
    },
  };
  return {
    store,
    data,
    state,
    signIn() {
      state.signedIn = true;
      for (const listener of listeners) listener();
    },
  };
}

const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

describe('PlayGamesWalletBackend', () => {
  it('giriş yapılmadıysa okuma boş döner, yazma hata fırlatır', async () => {
    const fake = fakeStore();
    fake.state.signedIn = false;
    const backend = new PlayGamesWalletBackend(fake.store);
    expect(await backend.isAvailable()).toBe(false);
    expect(await backend.readAll('dev.v1.')).toEqual({});
    await expect(backend.write('dev.v1.a', '{}')).rejects.toThrow();
  });

  it('çağrıları sıraya koyar ve bekleyen yazmaları birleştirir', async () => {
    const fake = fakeStore();
    const backend = new PlayGamesWalletBackend(fake.store);
    await Promise.all([
      backend.readAll('dev.v1.'),
      backend.write('dev.v1.a', '1'),
      backend.write('dev.v1.a', '2'),
      backend.write('dev.v1.a', '3'),
      backend.write('dev.v1.b', 'x'),
      backend.readAll('dev.v1.'),
    ]);
    expect(fake.state.overlaps).toBe(0);
    expect(fake.data.get('dev.v1.a')).toBe('3');
    expect(fake.data.get('dev.v1.b')).toBe('x');
    // 'a' için üç istek tek yazmaya iner.
    expect(fake.state.writes).toBe(2);
  });

  it('bir yazma başarısız olsa da sıra tıkanmaz', async () => {
    const fake = fakeStore();
    const backend = new PlayGamesWalletBackend(fake.store);
    fake.state.signedIn = false;
    await expect(backend.write('dev.v1.a', '1')).rejects.toThrow();
    fake.state.signedIn = true;
    await backend.write('dev.v1.a', '2');
    expect(fake.data.get('dev.v1.a')).toBe('2');
  });

  it('cüzdan: çevrimdışı kazanılan coin girişten sonra buluta gider ve yeni cihazda geri gelir', async () => {
    const fake = fakeStore();
    fake.state.signedIn = false;
    const first = new WalletService({
      deviceId: 'phone',
      backend: new PlayGamesWalletBackend(fake.store),
      local: new MemoryLocalStore(),
    });
    await first.start();
    await first.recordLevelResult('1', 3);
    expect(first.getSnapshot().cloudAvailable).toBe(false);
    expect(fake.data.size).toBe(0);

    // Oyuncu Play Games'e girer: depo açılır, bekleyen veri gönderilir.
    fake.signIn();
    await flush();
    expect(first.getSnapshot().cloudAvailable).toBe(true);
    expect(first.getSnapshot().pendingSync).toBe(false);
    expect(fake.data.has('dev.v1.phone')).toBe(true);

    // Aynı hesapla ikinci cihaz: ilerleme ve bakiye buluttan gelir.
    const second = new WalletService({
      deviceId: 'tablet',
      backend: new PlayGamesWalletBackend(fake.store),
      local: new MemoryLocalStore(),
    });
    await second.start();
    expect(second.getSnapshot().state.stars['1']).toBe(3);
    expect(second.getSnapshot().balance).toEqual(first.getSnapshot().balance);
    expect(fake.state.overlaps).toBe(0);
  });
});
