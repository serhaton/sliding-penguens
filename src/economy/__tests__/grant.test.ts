/** 1.3.0 ödül düşürmesi: yeni sayılar ve eski oyuncuya verilen tek seferlik telafi. */
import { MemoryCloud, MemoryLocalStore, MemoryWalletBackend } from '../backends/MemoryWalletBackend';
import { economy } from '../economy.config';
import { EARN_TABLE_1_2, LEGACY_GRANT_VERSION } from '../economy.legacy';
import { mergeDocs } from '../merge';
import { computeBalance, grantKey, grantRewards, hasGrant, levelReward, tableEarnings } from '../rewards';
import { emptyDoc } from '../types';
import { WalletService } from '../WalletService';

const newWallet = (deviceId: string) =>
  new WalletService({ deviceId, backend: new MemoryWalletBackend(new MemoryCloud()), local: new MemoryLocalStore(), now: () => 1 });

describe('1.3.0 ödülleri', () => {
  it('bölüm ödülü: 1 / 2 / 3 yıldız = 6 / 8 / 12', () => {
    expect([1, 2, 3].map((s) => levelReward(s))).toEqual([6, 8, 12]);
  });

  it('hiçbir ödül eski tablodakinden büyük değil (telafi asla eksiye düşmez)', () => {
    expect(levelReward(3)).toBeLessThanOrEqual(levelReward(3, EARN_TABLE_1_2));
    expect(economy.dailyPuzzle).toBeLessThanOrEqual(EARN_TABLE_1_2.dailyPuzzle);
    economy.loginStreak.forEach((coins, i) => expect(coins).toBeLessThanOrEqual(EARN_TABLE_1_2.loginStreak[i]!));
    for (const [id, coins] of Object.entries(economy.achievements)) {
      // 1.2'den sonra eklenen başarımlar (çöl) eski tabloda yok: o sürümde kazanılmış olamazlar.
      const before = EARN_TABLE_1_2.achievements[id];
      if (before === undefined) continue;
      expect(coins).toBeLessThanOrEqual(before);
    }
    for (const [id, coins] of Object.entries(economy.duel.cpuFirstWin)) {
      expect(coins).toBeLessThanOrEqual(EARN_TABLE_1_2.duel.cpuFirstWin[id]!);
    }
    expect(economy.duel.dailyWin).toBeLessThanOrEqual(EARN_TABLE_1_2.duel.dailyWin);
  });
});

describe('telafi kaydı', () => {
  it('sürüm başına bir kez sayılır: iki cihaz farklı tutar yazdıysa büyüğü', () => {
    expect(grantRewards([grantKey('1.3.0', 400), grantKey('1.3.0', 900), 'daily:2026-12-01'])).toBe(900);
    expect(grantRewards([grantKey('1.3.0', 400), grantKey('2.0.0', 50)])).toBe(450);
    expect(grantRewards(['grant:1.3.0:abc', 'grant::5', 'grant:1.3.0:-4'])).toBe(0);
  });

  it('eski oyuncunun bakiyesi güncellemeyle değişmez', async () => {
    const service = newWallet('a');
    await service.start();
    // 1.2.0'da kazanılmış ilerleme (yeni tabloyla kaydedilir, eski tabloyla değerlenmeliydi).
    await service.recordLevelResult('1', 3);
    await service.recordLevelResult('2', 2);
    await service.claimDailyPuzzle('2026-12-01');
    await service.unlockAchievement('first-igloo');
    const state = service.getSnapshot().state;
    const before = tableEarnings(state, EARN_TABLE_1_2);
    expect(before).toBe(35 + 20 + 50 + 20);

    const granted = await service.grantLegacyDifference();
    expect(granted).toBe(before - tableEarnings(state));
    expect(service.getSnapshot().balance.raw).toBe(before);

    // İkinci çağrı bir şey vermez.
    expect(await service.grantLegacyDifference()).toBe(0);
    expect(service.getSnapshot().balance.raw).toBe(before);
    // Sonraki kazanç yeni tabloyla eklenir.
    await service.recordLevelResult('3', 3);
    expect(service.getSnapshot().balance.raw).toBe(before + 12);
  });

  it('yeni oyuncuda telafi 0 ama kayıt yazılır', async () => {
    const service = newWallet('b');
    await service.start();
    expect(await service.grantLegacyDifference()).toBe(0);
    expect(hasGrant(service.getSnapshot().state.dailyClaims, LEGACY_GRANT_VERSION)).toBe(true);
    expect(service.getSnapshot().balance.raw).toBe(0);
  });

  it('iki cihazın telafisi birleşince iki kez sayılmaz', () => {
    const a = { ...emptyDoc(1), stars: { '1': 3 }, dailyClaims: [grantKey('1.3.0', 23)] };
    const b = { ...emptyDoc(1), stars: { '1': 3 }, dailyClaims: [grantKey('1.3.0', 23)] };
    expect(computeBalance(mergeDocs([a, b])).raw).toBe(12 + 23);
  });
});
