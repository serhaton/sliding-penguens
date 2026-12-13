/**
 * "Video yüklenemedi" notu: ödüllü video açılamadığında (ör. reklam yüklendikten
 * sonra internet koptu) ekranın altında kısa süre görünür. Ödül verilmediğini
 * oyuncuya söyler; dokunuşları engellemez.
 */
import { Icon } from '@/components/ui/Icon';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui';
import { useTranslation } from '@/i18n';
import { useRewardedFailures } from '@/services/ads';
import { radii, s, shadows, spacing, useTheme } from '@/theme';

/** Notun ekranda kalma süresi (ms). */
const SHOW_MS = 3000;

export function AdNoticeToast() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const failures = useRewardedFailures();
  // Kapatılan son not; sayaç bunu geçince yeni not görünür.
  const [dismissed, setDismissed] = useState(failures);

  useEffect(() => {
    if (failures === dismissed) return;
    const timer = setTimeout(() => setDismissed(failures), SHOW_MS);
    return () => clearTimeout(timer);
  }, [failures, dismissed]);

  if (failures === dismissed) return null;

  return (
    <View pointerEvents="none" style={[styles.wrap, { bottom: insets.bottom + s(32) }]}>
      <Animated.View
        key={failures}
        entering={FadeInDown.duration(250)}
        exiting={FadeOutDown.duration(200)}
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        style={[styles.card, shadows.lifted(colors.shadow), { backgroundColor: colors.surface }]}
      >
        <Icon name="exclamationmark.triangle.fill" size={s(20)} weight="bold" tintColor={colors.coin} />
        <AppText variant="label" style={styles.text}>
          {t('ads.failed')}
        </AppText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  card: {
    maxWidth: s(380),
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
  },
  text: { flexShrink: 1 },
});
