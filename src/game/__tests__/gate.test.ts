import type { LevelDef } from '@/engine';

import { computeProgress, type GateOptions } from '../progress';

jest.mock('@/economy/wallet', () => ({ useWallet: () => ({ state: { stars: {} } }), wallet: () => ({}) }));
jest.mock('@/store/settings', () => ({ useSettings: Object.assign(() => -1, { getState: () => ({ gateFreeUntil: -1 }) }) }));

const levels = Array.from({ length: 30 }, (_, i) => ({ id: String(i + 1) }) as LevelDef);
const sections = [
  { first: 1, count: 10, need: 24 },
  { first: 11, count: 10, need: 27 },
  { first: 21, count: 10, need: 27 },
];
const gates = (freeUntil: number): GateOptions => ({ sections, freeUntil });
/** İlk `count` bölüm `each` yıldızla bitmiş. */
const cleared = (count: number, each: number) =>
  Object.fromEntries(Array.from({ length: count }, (_, i) => [String(i + 1), each]));

describe('yıldız kapısı', () => {
  it('bölgede yıldız yetmiyorsa sıradaki bölge kapalıdır', () => {
    const gate = computeProgress(cleared(10, 2), levels, gates(1)).gate;
    expect(gate).toEqual({ levelId: '11', from: 1, to: 10, have: 20, need: 24 });
  });

  it('yeterli yıldızla kapı açılır', () => {
    expect(computeProgress({ ...cleared(10, 2), '1': 3, '2': 3, '3': 3, '4': 3 }, levels, gates(1)).gate).toBeNull();
  });

  it('bölge ortasında kapı yoktur', () => {
    expect(computeProgress(cleared(5, 1), levels, gates(1)).gate).toBeNull();
  });

  it('kapılar gelmeden önce ulaşılan bölüm kilitlenmez', () => {
    // Oyuncu güncellemeden önce 11. bölüme gelmişti: muaf.
    expect(computeProgress(cleared(10, 1), levels, gates(11)).gate).toBeNull();
    // Ama sonraki kapı (21) onun için de geçerli.
    expect(computeProgress(cleared(20, 1), levels, gates(11)).gate?.levelId).toBe('21');
  });

  it('bölgeye bir kez girildiyse kapı kalkar', () => {
    expect(computeProgress({ ...cleared(11, 1) }, levels, gates(1)).gate).toBeNull();
  });

  it('eşik bölgeye göre değişir', () => {
    // İkinci bölgeden çıkmak için 27 gerekir: 24 yetmez.
    const stars = { ...cleared(20, 3), '11': 1, '12': 1, '13': 1 };
    expect(computeProgress(stars, levels, gates(1)).gate).toMatchObject({ levelId: '21', have: 24, need: 27 });
  });

  it('kapı ayarı verilmezse kapı uygulanmaz', () => {
    expect(computeProgress(cleared(10, 1), levels).gate).toBeNull();
  });
});

describe('kapı eşikleri (katalog)', () => {
  it('tek tahtalı bölgeler 27, dalgalı bölgeler 21 yıldız ister', () => {
    const { gateStars } = jest.requireActual('@/data/levels');
    expect(gateStars('A', 10)).toBe(27);
    expect(gateStars('B', 10)).toBe(27);
    expect(gateStars('C', 10)).toBe(21);
  });
});
