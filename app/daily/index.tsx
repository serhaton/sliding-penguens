/**
 * Günlük sayfası: her gün yenilenen iki iş, tek bir yol olarak.
 *   1. Günlük bulmaca — çözünce coin verir ve seriyi uzatır.
 *   2. Şans çarkı — günde bir çevirme (istenirse videoyla bir tane daha).
 *
 * İki durak alt alta durur; penguen sıradaki durakta bekler ve alttaki tek
 * büyük düğme hep sıradaki işi başlatır. Bulmaca bitince kart doğrudan çarka
 * götürür (bkz. daily/puzzle), çark bitince buraya dönülür. İkisi de yapılınca
 * yol yerine "Bugün tamam!" ve yarına geri sayım görünür.
 */
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CoinCounter } from '@/components/hud/CoinCounter';
import { Penguin } from '@/components/penguin';
import { AppText, BigButton, IconButton, PressableScale, Screen } from '@/components/ui';
import { Icon, type IconName } from '@/components/ui/Icon';
import { economy } from '@/economy/economy.config';
import { useAvatar } from '@/game/useAvatar';
import { useDaily } from '@/game/useDaily';
import { useTranslation } from '@/i18n';
import { useRewardedReady } from '@/services/ads';
import { untilTomorrow } from '@/services/clock';
import { fonts, isTablet, penguinColors, radii, s, shadows, spacing, useTheme } from '@/theme';
import { goBack } from '@/services/navigation';

/** Durakta bekleyen penguenin boyu. */
const PENGUIN = s(66);

export default function DailyHubScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const avatar = useAvatar();
  const daily = useDaily();
  const rewardedReady = useRewardedReady();

  const wheelDone = !daily.wheel.freeAvailable;
  const allDone = daily.solved && wheelDone;
  const canRetry = daily.wheel.retryAvailable && rewardedReady;
  /** Sıradaki iş: önce bulmaca, sonra çark (çarkı önce çeviren için tersine döner). */
  const current: 'puzzle' | 'wheel' = daily.solved ? 'wheel' : 'puzzle';
  const doneCount = (daily.solved ? 1 : 0) + (wheelDone ? 1 : 0);

  const openPuzzle = () => router.push('/daily/puzzle');
  const openWheel = () => router.push('/daily/wheel');

  // Sıradaki işin yazısı: "1 / 2 · sonra şans çarkı"; son işte yalnızca "2 / 2".
  const then = current === 'puzzle' ? t('daily.thenWheel') : t('daily.thenPuzzle');
  const step = `${doneCount + 1} / 2${doneCount === 0 ? ` · ${then}` : ''}`;

  const penguin = (
    <View pointerEvents="none" style={styles.penguin}>
      <Penguin character={avatar.character} costume={avatar.costume} mood="excited" size={PENGUIN} interactive={false} />
    </View>
  );

  return (
    <Screen narrow>
      <View style={styles.header}>
        <View style={styles.side}>
          <IconButton icon="chevron.left" label={t('common.back')} onPress={goBack} />
        </View>
        <AppText variant="heading" accessibilityRole="header">
          {t('daily.title')}
        </AppText>
        <View style={[styles.side, styles.right]}>
          <CoinCounter />
        </View>
      </View>

      {daily.streak > 0 && (
        <View style={[styles.streak, { backgroundColor: colors.surface }]}>
          <Icon name="flame.fill" size={s(18)} weight="bold" tintColor={colors.accent} />
          <AppText variant="label">{t('daily.streak', { n: daily.streak })}</AppText>
        </View>
      )}

      {allDone ? (
        <>
          <View style={styles.done}>
            <Penguin
              character={avatar.character}
              costume={avatar.costume}
              mood="proud"
              pose="wave"
              size={isTablet ? s(210) : 150}
            />
            <AppText variant="title" center>
              {t('daily.done')}
            </AppText>
            <AppText variant="caption" muted center>
              {t('daily.nextIn')}
            </AppText>
            <Countdown />
            <View style={styles.checks}>
              <Check label={t('daily.checkPuzzle')} />
              <Check label={t('daily.checkWheel')} />
            </View>
          </View>
          {/* Videolu ek çevirme: hak ve reklam varsa sade bir seçenek. */}
          <View style={styles.action}>
            {canRetry && (
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={t('daily.retryWheel')}
                onPress={openWheel}
                style={[styles.retry, shadows.soft(colors.shadow), { backgroundColor: colors.surface }]}
              >
                <Icon name="play.rectangle.fill" size={s(18)} weight="bold" tintColor={colors.accent} />
                <AppText variant="label">{t('daily.retryWheel')}</AppText>
              </PressableScale>
            )}
          </View>
        </>
      ) : (
        <>
          <View style={styles.path}>
            <Stop
              number={1}
              icon="puzzlepiece.fill"
              tint={colors.primary}
              title={t('home.daily')}
              hint={daily.solved ? t('daily.played') : t('daily.puzzleHint', { n: economy.dailyPuzzle })}
              done={daily.solved}
              current={current === 'puzzle'}
              onPress={openPuzzle}
            >
              {current === 'puzzle' && penguin}
            </Stop>
            {/* Duraklar arasındaki ayak izleri. */}
            <View style={styles.trail}>
              {[0, 1, 2].map((i) => (
                <View key={i} style={[styles.print, { backgroundColor: daily.solved ? colors.primary : colors.surfaceSunken }]} />
              ))}
            </View>
            <Stop
              number={2}
              icon="sparkles"
              tint={colors.accent}
              title={t('wheel.title')}
              hint={wheelDone ? t('wheel.tomorrow') : t('wheel.ready')}
              done={wheelDone}
              current={current === 'wheel'}
              onPress={openWheel}
            >
              {current === 'wheel' && penguin}
            </Stop>
          </View>
          <View style={styles.action}>
            <BigButton
              title={current === 'puzzle' ? t('daily.solve') : t('daily.spin')}
              subtitle={step}
              icon={current === 'puzzle' ? 'play.fill' : 'arrow.triangle.2.circlepath'}
              tone={current === 'puzzle' ? 'primary' : 'accent'}
              onPress={current === 'puzzle' ? openPuzzle : openWheel}
            />
          </View>
        </>
      )}
    </Screen>
  );
}

/** Yolun bir durağı: ikon, başlık ve bugünkü durum. Sıradaki durak altın çerçevelidir. */
function Stop({
  number,
  icon,
  tint,
  title,
  hint,
  done,
  current,
  onPress,
  children,
}: {
  number: number;
  icon: IconName;
  tint: string;
  title: string;
  hint: string;
  done: boolean;
  /** Sıradaki iş bu mu? */
  current: boolean;
  onPress: () => void;
  /** Durakta bekleyen penguen. */
  children?: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <PressableScale
      accessibilityLabel={`${title}, ${hint}`}
      onPress={onPress}
      style={[
        styles.stop,
        shadows.soft(colors.shadow),
        { backgroundColor: colors.surface, borderColor: current ? colors.coin : colors.surface },
        done && styles.stopDone,
      ]}
    >
      <View style={[styles.stopIcon, { backgroundColor: done ? colors.surfaceSunken : tint }]}>
        <Icon name={icon} size={s(28)} weight="bold" tintColor={done ? colors.textMuted : colors.onPrimary} />
      </View>
      <View style={styles.stopTexts}>
        <AppText variant="heading">{title}</AppText>
        <AppText variant="caption" muted>
          {hint}
        </AppText>
      </View>
      {done ? (
        <Icon name="checkmark.circle.fill" size={s(28)} weight="bold" tintColor={penguinColors.green.main} />
      ) : (
        <View style={[styles.number, { backgroundColor: colors.surfaceSunken }]}>
          <AppText variant="label" muted>
            {number}
          </AppText>
        </View>
      )}
      {children}
    </PressableScale>
  );
}

function Check({ label }: { label: string }) {
  return (
    <View style={styles.check}>
      <Icon name="checkmark.circle.fill" size={s(16)} weight="bold" tintColor={penguinColors.green.main} />
      <AppText variant="caption" muted>
        {label}
      </AppText>
    </View>
  );
}

/** Yerel gece yarısına geri sayım: SS : DD : SS. */
function Countdown() {
  const { colors } = useTheme();
  const [left, setLeft] = useState(() => untilTomorrow());
  useEffect(() => {
    const timer = setInterval(() => setLeft(untilTomorrow()), 1000);
    return () => clearInterval(timer);
  }, []);
  const total = Math.floor(left / 1000);
  const two = (n: number) => String(n).padStart(2, '0');
  const text = `${two(Math.floor(total / 3600))} : ${two(Math.floor((total % 3600) / 60))} : ${two(total % 60)}`;
  return (
    <View style={[styles.countdown, shadows.soft(colors.shadow), { backgroundColor: colors.surface }]}>
      <AppText variant="heading" accessibilityLabel={text} style={styles.digits}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' },
  side: { flex: 1, alignItems: 'flex-start' },
  right: { alignItems: 'flex-end' },
  streak: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  // Penguenin başı ilk durağın üstüne taşar: üstte ona yer bırakılır.
  path: { flex: 1, justifyContent: 'center', paddingTop: PENGUIN * 0.6 },
  stop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 3,
  },
  stopDone: { opacity: 0.75 },
  stopIcon: {
    width: s(56),
    height: s(56),
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopTexts: { flex: 1, gap: 2 },
  number: { width: s(28), height: s(28), borderRadius: s(14), alignItems: 'center', justifyContent: 'center' },
  penguin: { position: 'absolute', right: s(52), top: -PENGUIN * 0.78 },
  trail: { marginLeft: spacing.md + s(56) / 2 - s(4), paddingVertical: spacing.sm, gap: s(7) },
  print: { width: s(8), height: s(8), borderRadius: s(4) },
  done: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  countdown: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radii.md, marginTop: spacing.xs },
  digits: { fontFamily: fonts.black, fontVariant: ['tabular-nums'] },
  checks: { flexDirection: 'row', justifyContent: 'center', gap: spacing.md, marginTop: spacing.sm },
  check: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  action: {
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
    minHeight: s(44),
    justifyContent: 'flex-end',
    ...(isTablet && { width: '72%', alignSelf: 'center', paddingHorizontal: 0 }),
  },
  retry: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: s(48),
    borderRadius: radii.pill,
  },
});
