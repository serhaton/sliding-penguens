/**
 * Tanıtımın ilk üç sayfasının görselleri ve yan ipucu kartları:
 *  - WelcomeArt: Antarktika haritasının üstünde oyuncunun pengueni.
 *  - PlayDemo: gerçek tahtada el penguene dokunur, penguen kayıp iglosuna girer.
 *  - StarsArt: üç yıldız sırayla düşer, altında yardım düğmeleri.
 *  - TourChips: küçük telefonun yanındaki kısa notlar.
 */
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { Board } from '@/components/board';
import { MapThumbnail } from '@/components/map/MapThumbnail';
import { Penguin } from '@/components/penguin';
import { AppText } from '@/components/ui';
import { Icon, type IconName } from '@/components/ui/Icon';
import type { LevelDef } from '@/engine';
import { useProgress } from '@/game/progress';
import { useAvatar } from '@/game/useAvatar';
import { useLevelSession } from '@/game/useLevelSession';
import { useTranslation, type TranslationKey } from '@/i18n';
import { fonts, radii, s, shadows, spacing, useTheme } from '@/theme';

// ───────────────────────────── 1: Hoş geldin ─────────────────────────────

export function WelcomeArt({ size }: { size: number }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const avatar = useAvatar();
  const progress = useProgress();
  const width = Math.min(size * 1.2, s(300));
  const penguin = size * 0.3;
  return (
    <Animated.View entering={FadeIn.duration(400)} style={styles.welcome}>
      <View style={[styles.mapCard, shadows.lifted(colors.shadow), { backgroundColor: colors.surface }]}>
        <MapThumbnail
          width={width}
          height={size}
          radius={radii.md}
          doneCount={progress.currentNumber - 1}
          pin={<Penguin character={avatar.character} costume={avatar.costume} mood="excited" size={penguin} interactive={false} />}
          pinSize={penguin}
        />
      </View>
      <View style={[styles.stop, { backgroundColor: colors.accent, borderBottomColor: colors.accentDark }]}>
        <AppText variant="label" color={colors.onAccent}>
          {t('tour.firstStop')}
        </AppText>
      </View>
      <View style={[styles.more, shadows.soft(colors.shadow), { backgroundColor: colors.surface }]}>
        <Icon name="lock.fill" size={s(11)} weight="bold" tintColor={colors.textMuted} />
        <AppText variant="caption" muted>
          {t('tour.moreContinents')}
        </AppText>
      </View>
    </Animated.View>
  );
}

// ───────────────────────────── 2: Dokun, kaysın ─────────────────────────────

/** Gösterim tahtası: tek penguen sağa bakar, yuvası sıranın sonunda. */
const DEMO: LevelDef = {
  id: 'tour-play',
  grid: ['....', '....', '....'],
  penguins: [{ id: 'piti', character: 'piti', color: 'blue', dir: 'right', x: 0, y: 1 }],
  igloos: [{ color: 'blue', x: 3, y: 1 }],
};
/** Elin görünmesi için dokunuştan önceki bekleme ve tur sonu duraklaması (ms). */
const TAP_AFTER_MS = 1700;
const LOOP_PAUSE_MS = 1300;

export function PlayDemo({ size, active }: { size: number; active: boolean }) {
  /** Her turda gösterim baştan kurulur. */
  const [cycle, setCycle] = useState(0);
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants">
      <DemoRun key={cycle} size={size} active={active} onLoop={() => setCycle((n) => n + 1)} />
    </View>
  );
}

function DemoRun({ size, active, onLoop }: { size: number; active: boolean; onLoop: () => void }) {
  const session = useLevelSession(DEMO);
  const [tapped, setTapped] = useState(false);
  const [finished, setFinished] = useState(false);
  const { tap } = session;

  useEffect(() => {
    if (!active || tapped) return;
    const timer = setTimeout(() => {
      setTapped(true);
      tap('piti');
    }, TAP_AFTER_MS);
    return () => clearTimeout(timer);
  }, [active, tapped, tap]);

  useEffect(() => {
    if (!finished) return;
    const timer = setTimeout(onLoop, LOOP_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [finished, onLoop]);

  return (
    <Board
      level={DEMO}
      state={session.state}
      signal={session.signal}
      maxWidth={size}
      maxHeight={size}
      hintPenguinId={tapped ? null : 'piti'}
      showHand={!tapped}
      silent
      onTapPenguin={noop}
      onFinished={() => setFinished(true)}
    />
  );
}

const noop = () => {};

// ───────────────────────────── 3: Yıldızlar ─────────────────────────────

const STAR_LOOP_MS = 4200;
const TOOLS: readonly IconName[] = ['arrow.uturn.backward', 'lightbulb.fill', 'arrow.counterclockwise'];

export function StarsArt({ active }: { active: boolean }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setRound((n) => n + 1), STAR_LOOP_MS);
    return () => clearInterval(timer);
  }, [active]);
  const star = s(64);
  return (
    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.starCard, shadows.lifted(colors.shadow), { backgroundColor: colors.surface }]}
    >
      <View style={styles.stars}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={i === 1 && styles.middleStar}>
            <Icon name="star.fill" size={star} tintColor={colors.surfaceSunken} />
            <Animated.View
              key={round}
              entering={ZoomIn.delay(300 + i * 320)
                .springify()
                .damping(11)
                .stiffness(180)}
              style={StyleSheet.absoluteFill}
            >
              <Icon name="star.fill" size={star} tintColor={colors.coin} />
            </Animated.View>
          </View>
        ))}
      </View>
      <AppText muted center>
        {t('level.completeMoves', { n: 7 })}
      </AppText>
      <View style={styles.tools}>
        {TOOLS.map((icon) => (
          <View key={icon} style={[styles.tool, { backgroundColor: colors.surfaceSunken }]}>
            <Icon name={icon} size={s(22)} weight="bold" tintColor={colors.text} />
          </View>
        ))}
      </View>
    </View>
  );
}

// ───────────────────────────── Yan ipuçları ─────────────────────────────

export interface TourChip {
  titleKey: TranslationKey;
  bodyKey: TranslationKey;
  icon?: IconName;
  /** Altın çerçeveyle öne çıkar. */
  highlight?: boolean;
}

export function TourChips({ chips }: { chips: readonly TourChip[] }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View style={styles.chips}>
      {chips.map((chip) => (
        <View
          key={chip.titleKey}
          style={[
            styles.chip,
            shadows.soft(colors.shadow),
            { backgroundColor: colors.surface, borderColor: chip.highlight ? colors.coin : colors.surface },
          ]}
        >
          <View style={styles.chipTitle}>
            {chip.icon && <Icon name={chip.icon} size={s(13)} weight="bold" tintColor={chip.highlight ? colors.coin : colors.primary} />}
            <AppText variant="caption" style={styles.chipHead}>
              {t(chip.titleKey)}
            </AppText>
          </View>
          <AppText variant="caption" muted style={styles.chipBody}>
            {t(chip.bodyKey)}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  welcome: { alignItems: 'center' },
  mapCard: { borderRadius: radii.md + 4, padding: 4 },
  stop: {
    marginTop: -s(16),
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    borderBottomWidth: 3,
  },
  more: {
    position: 'absolute',
    top: -s(12),
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  starCard: { borderRadius: radii.lg, padding: spacing.lg, gap: spacing.md, minWidth: s(260) },
  stars: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: spacing.sm, paddingTop: spacing.md },
  middleStar: { marginBottom: spacing.md },
  tools: { flexDirection: 'row', justifyContent: 'center', gap: spacing.md },
  tool: { width: s(48), height: s(48), borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center' },
  chips: { flex: 1, gap: spacing.sm, justifyContent: 'center' },
  chip: { borderRadius: radii.md, borderWidth: 2.5, paddingHorizontal: spacing.sm, paddingVertical: spacing.sm, gap: 2 },
  chipTitle: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  chipHead: { flexShrink: 1, fontFamily: fonts.black },
  chipBody: { lineHeight: s(15) },
});
