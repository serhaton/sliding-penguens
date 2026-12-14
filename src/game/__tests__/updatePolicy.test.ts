/** "Yeni sürüm var" penceresinin kuralları. */
import { compareVersions, shouldPromptUpdate, UPDATE_PROMPT_GAP_MS } from '../updatePolicy';

describe('compareVersions', () => {
  it('sayı sayı karşılaştırır', () => {
    expect(compareVersions('1.3.2', '1.3.1')).toBe(1);
    expect(compareVersions('1.3.10', '1.3.9')).toBe(1);
    expect(compareVersions('1.3.1', '1.3.1')).toBe(0);
    expect(compareVersions('1.3', '1.3.0')).toBe(0);
    expect(compareVersions('1.2.9', '1.3.0')).toBe(-1);
  });
});

describe('shouldPromptUpdate', () => {
  const now = 1_000_000_000_000;

  it('mağaza yeni değilse hiç sormaz (inceleyici eski mağaza sürümünü görür)', () => {
    expect(shouldPromptUpdate({ storeVersion: '1.3.1', newer: false, record: null, now })).toBe(false);
  });

  it('yeni sürüm için ilk kez sorar', () => {
    expect(shouldPromptUpdate({ storeVersion: '1.3.2', newer: true, record: null, now })).toBe(true);
    const old = { version: '1.3.1', shown: 2, lastAt: now };
    expect(shouldPromptUpdate({ storeVersion: '1.3.2', newer: true, record: old, now })).toBe(true);
  });

  it('aynı sürüm için üç gün beklemeden ve ikiden fazla sormaz', () => {
    const once = { version: '1.3.2', shown: 1, lastAt: now };
    expect(shouldPromptUpdate({ storeVersion: '1.3.2', newer: true, record: once, now: now + 1000 })).toBe(false);
    expect(
      shouldPromptUpdate({ storeVersion: '1.3.2', newer: true, record: once, now: now + UPDATE_PROMPT_GAP_MS }),
    ).toBe(true);
    const twice = { version: '1.3.2', shown: 2, lastAt: now };
    expect(
      shouldPromptUpdate({ storeVersion: '1.3.2', newer: true, record: twice, now: now + 10 * UPDATE_PROMPT_GAP_MS }),
    ).toBe(false);
  });
});
