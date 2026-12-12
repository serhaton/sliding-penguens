import { economy } from '@/economy/economy.config';

import { EMPTY_HELPS, freeHintsLeft, rollover, spendHint, spendUndo, undosLeft } from '../helps';

jest.mock('@/services/storage', () => ({
  zustandKvStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
}));

const DAY = '2026-12-12';
const NEXT = '2026-12-13';

describe('günlük yardım hakları', () => {
  it('yeni günde haklar dolu başlar', () => {
    expect(freeHintsLeft(EMPTY_HELPS, DAY)).toBe(economy.dailyFree.hints);
    expect(undosLeft(EMPTY_HELPS, DAY)).toBe(economy.dailyFree.undos);
  });

  it('ipucu hakkı günlük sınırda biter', () => {
    let data = EMPTY_HELPS;
    for (let i = 0; i < economy.dailyFree.hints; i++) data = spendHint(data, DAY)!;
    expect(freeHintsLeft(data, DAY)).toBe(0);
    expect(spendHint(data, DAY)).toBeNull();
  });

  it('geri alma: önce ücretsizler, sonra satın alınanlar harcanır', () => {
    let data = { ...EMPTY_HELPS, paidUndos: 2 };
    for (let i = 0; i < economy.dailyFree.undos; i++) data = spendUndo(data, DAY)!;
    expect(data.paidUndos).toBe(2);
    expect(undosLeft(data, DAY)).toBe(2);
    data = spendUndo(spendUndo(data, DAY)!, DAY)!;
    expect(spendUndo(data, DAY)).toBeNull();
  });

  it('ertesi gün ücretsiz haklar yenilenir, satın alınanlar kalır', () => {
    const used = { date: DAY, hintsUsed: 3, undosUsed: 5, paidUndos: 1 };
    expect(freeHintsLeft(used, NEXT)).toBe(economy.dailyFree.hints);
    expect(undosLeft(used, NEXT)).toBe(economy.dailyFree.undos + 1);
    expect(rollover(used, NEXT)).toEqual({ date: NEXT, hintsUsed: 0, undosUsed: 0, paidUndos: 1 });
  });
});
