/**
 * Bölüm ekranının üst bilgi şeridi: geri, bölüm adı, yıldız göstergesi ve
 * hamle / hedef, altında coin bakiyesi. İnce ve sakin: dikkat tahtada kalmalı.
 */
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { AppText, IconButton } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { useTranslation } from '@/i18n';
import { haptics } from '@/services/haptics';
import { radii, s, shadows, spacing, useTheme } from '@/theme';

import { CoinCounter } from './CoinCounter';
import { StarBar } from './StarBar';

export interface LevelHudProps {
  /** Ortadaki başlık: "Bölüm 7", "Günlük bulmaca". */
  title: string;
  moveCount: number;
  par: number;
  stars: number;
  /** Dalgalı bölümlerde: şu anki dalga (0'dan başlar) ve toplam dalga. */
  wave?: number;
  waves?: number;
  onBack: () => void;
}

export function LevelHud({ title, moveCount, par, stars, wave = 0, waves = 1, onBack }: LevelHudProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  // Bir yıldız kaybedilince göze çarpsın: gösterge sallanır ve turuncu parlar,
  // içinden büyükçe bir yıldız düşüp söner, hafif bir uyarı titreşimi gelir.
  const shake = useSharedValue(0);
  const flash = useSharedValue(0);
  const previousStars = useRef(stars);
  /** Her kayıpta artar: düşen yıldız yeniden çizilip animasyonu baştan oynar. */
  const [drops, setDrops] = useState(0);
  useEffect(() => {
    if (stars < previousStars.current) {
      const step = (to: number) => withTiming(to, { duration: 60 });
      shake.set(withSequence(step(-5), step(5), step(-4), step(4), step(0)));
      flash.set(withSequence(withTiming(1, { duration: 120 }), withTiming(0, { duration: 700 })));
      setDrops((n) => n + 1);
      haptics.nope();
    }
    previousStars.current = stars;
  }, [stars, shake, flash]);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() }] }));
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.get() * 0.35 }));

  return (
    <View style={styles.row}>
      {/* Yan sütunlar eşit genişlikte: başlık tam ortada kalır. */}
      <View style={styles.side}>
        <IconButton icon="chevron.left" label={t('common.back')} onPress={onBack} />
      </View>
      <View style={styles.title}>
        <AppText variant="heading" accessibilityRole="header">
          {title}
        </AppText>
        {/* Dalga göstergesi: biten dalgalar dolu, sıradakiler boş nokta. */}
        {waves > 1 && (
          <View style={styles.dots} accessibilityLabel={`${wave + 1} / ${waves}`}>
            {Array.from({ length: waves }, (_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  { backgroundColor: i < wave ? colors.primary : colors.surfaceSunken },
                  i === wave && { backgroundColor: colors.accent, width: s(18) },
                ]}
              />
            ))}
          </View>
        )}
      </View>
      <View style={[styles.side, styles.right]}>
        <Animated.View
          style={[styles.pill, shadows.soft(colors.shadow), { backgroundColor: colors.surface }, shakeStyle]}
          accessibilityLabel={`${t('level.moves')}: ${moveCount} / ${par}`}
        >
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.flash, { backgroundColor: colors.accent }, flashStyle]}
          />
          <StarBar stars={stars} size={s(14)} />
          {/* 3 yıldız kaçtıktan sonra hamle sayısı turuncu kalır: hedefin aşıldığı görünsün. */}
          <AppText variant="label" color={stars < 3 ? colors.accent : undefined}>
            {moveCount}
            <AppText variant="label" muted>
              {' '}/ {par}
            </AppText>
          </AppText>
          {drops > 0 && <FallingStar key={drops} color={colors.coin} />}
        </Animated.View>
        <CoinCounter />
      </View>
    </View>
  );
}

/** Göstergeden düşen yıldız: önce büyür, sonra dönerek aşağı düşer ve söner. */
function FallingStar({ color }: { color: string }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withTiming(1, { duration: 900 }));
  }, [t]);
  const style = useAnimatedStyle(() => {
    const p = t.get();
    const grow = p < 0.2 ? 1 + p * 2.5 : 1.5 - (p - 0.2) * 0.6;
    return {
      opacity: p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4,
      transform: [{ translateY: p * p * 70 }, { rotate: `${p * 70}deg` }, { scale: grow }],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.falling, style]}>
      <Icon name="star.fill" size={s(22)} tintColor={color} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  side: { flex: 1, alignItems: 'flex-start' },
  right: { alignItems: 'flex-end', gap: spacing.sm },
  title: { alignItems: 'center', gap: spacing.xs, minHeight: s(48), justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: spacing.xs, alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: radii.pill },
  flash: { borderRadius: radii.md },
  falling: { position: 'absolute', top: s(4), alignSelf: 'center', zIndex: 2 },
  pill: {
    minWidth: s(64),
    minHeight: s(48),
    paddingHorizontal: spacing.sm + spacing.xs,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
