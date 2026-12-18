/**
 * Günlük bulmaca (Günlük sayfasından açılır). Her gün tarihe göre seçilen tek bir bulmaca. Günde bir kez
 * oynanır: çözünce ödül verilir ve seri bir gün uzar; o gün yeniden açılırsa
 * bulmaca yerine "bugünkünü oynadın" diyen üzgün penguen çıkar.
 *
 * Çözünce ana ekrana dönülmez: bugünkü çark hakkı duruyorsa bitiş kartı doğrudan
 * şans çarkına götürür (günlük tur: bulmaca → çark).
 *
 * Geliştirme kolaylığı: `?auto=1` bulmacayı kendi çözümüyle oynatır ve çarka geçer
 * (önizleme videoları, bkz. scripts/record-previews.py).
 */
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '@/components/ui/Icon';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ReminderOffer } from '@/components/daily/ReminderOffer';
import { LevelPlay } from '@/components/level/LevelPlay';
import { Penguin } from '@/components/penguin';
import { AppText, BigButton, IconButton, Screen } from '@/components/ui';
import { economy } from '@/economy/economy.config';
import { dailyPuzzleKey } from '@/economy/rewards';
import { useWallet, wallet } from '@/economy/wallet';
import { playerContinent } from '@/game/biome';
import { DESERT_DAILY_POOL, dailyPuzzleFor, puzzleStreak } from '@/game/daily';
import { useProgress } from '@/game/progress';
import { useAvatar } from '@/game/useAvatar';
import { useDaily } from '@/game/useDaily';
import { useTranslation } from '@/i18n';
import { radii, s, spacing, useTheme } from '@/theme';
import { goBack } from '@/services/navigation';

export default function DailyScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const daily = useDaily();
  const { today } = daily;
  /** Bugünkü ücretsiz çevirme duruyor: sıradaki iş çark. */
  const wheelWaiting = daily.wheel.freeAvailable;
  const { auto } = useLocalSearchParams<{ auto?: string }>();
  const demo = __DEV__ && auto === '1';
  const toWheel = () => router.replace(demo ? '/daily/wheel?auto=1' : '/daily/wheel');
  const avatar = useAvatar();
  const claims = useWallet().state.dailyClaims;
  // Oyuncunun macerada geldiği yer: henüz görmediği mekanik günlük bulmacada çıkmaz.
  const progress = useProgress();
  const reached = progress.currentNumber;
  // Çöl kıtasına geçen oyuncunun bulmacaları çöl havuzundan gelir (kum, rüzgâr, yılan).
  const inDesert = playerContinent(progress).biome === 'desert';
  const level = useMemo(
    () => dailyPuzzleFor(today, reached, inDesert ? DESERT_DAILY_POOL : undefined),
    [today, reached, inDesert],
  );
  const solved = claims.includes(dailyPuzzleKey(today));
  /** Bu ekranda az önce çözülen gün: sonuç kartı dururken "oynadın" ekranına geçilmesin. */
  const [wonOn, setWonOn] = useState<string | null>(null);
  // Bu çözüşten sonraki seri: bugün sayılmış hâliyle.
  const streak = puzzleStreak(solved ? claims : [...claims, dailyPuzzleKey(today)], today);

  // Bugünkü bulmaca daha önce oynandı: ikinci oynayış yok.
  if (solved && wonOn !== today) {
    return (
      <Screen>
        <IconButton icon="chevron.left" label={t('common.back')} onPress={goBack} />
        <View style={styles.center}>
          <Penguin character={avatar.character} costume={avatar.costume} mood="sad" size={s(170)} />
          <AppText variant="title" center>
            {t('daily.played')}
          </AppText>
          <AppText muted center>
            {t('daily.tomorrow')}
          </AppText>
          <View style={[styles.streak, { backgroundColor: colors.surface }]}>
            <Icon name="flame.fill" size={s(18)} weight="bold" tintColor={colors.accent} />
            <AppText variant="label">{t('daily.streak', { n: streak })}</AppText>
          </View>
          <View style={styles.reminder}>
            <ReminderOffer />
          </View>
        </View>
        <View style={styles.action}>
          {wheelWaiting ? (
            <BigButton title={t('daily.spin')} icon="arrow.triangle.2.circlepath" tone="accent" size="medium" onPress={toWheel} />
          ) : (
            <BigButton title={t('level.home')} icon="house.fill" size="medium" onPress={() => router.dismissTo('/')} />
          )}
        </View>
      </Screen>
    );
  }

  return (
    <LevelPlay
      // key: gece yarısını geçince yeni günün bulmacası sıfırdan kurulsun.
      key={level.id}
      level={level}
      title={t('home.daily')}
      mode="daily"
      rewardFor={() => (solved ? 0 : economy.dailyPuzzle)}
      onWin={() => {
        setWonOn(today);
        void wallet().claimDailyPuzzle(today);
      }}
      winNote={() => t('daily.streak', { n: streak })}
      replayable={false}
      autoplay={demo ? level.solution?.join(',') : undefined}
      autoNext={demo ? 3000 : false}
      hasNext={false}
      // Çark bekliyorsa ana buton oraya götürür; ana ekran küçük buton olarak kalır.
      complete={{
        // Seriyi sürdürmek için akşam hatırlatması (kapalıysa teklif edilir).
        extra: <ReminderOffer />,
        ...(wheelWaiting
          ? {
              next: { title: t('daily.spin'), icon: 'arrow.triangle.2.circlepath', tone: 'accent' },
              upNext: { icon: 'sparkles', title: t('daily.nextWheel'), body: t('wheel.ready') },
              onHome: () => router.dismissTo('/'),
            }
          : {}),
      }}
      onNext={() => (wheelWaiting ? toWheel() : router.dismissTo('/'))}
    />
  );
}

const styles = StyleSheet.create({
  reminder: { alignSelf: 'stretch', marginTop: spacing.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  action: { paddingHorizontal: spacing.md, marginBottom: spacing.lg },
});
