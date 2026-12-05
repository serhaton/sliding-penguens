/**
 * Çıkış onayı (yalnızca Android): ana ekranda geri tuşuna basılınca çıkar, yanlışlıkla
 * oyundan çıkılmasını önler. Dışına dokununca ya da geri tuşuna yeniden basınca kapanır.
 */
import { Pressable, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';

import { AppText, BigButton, PressableScale, ScrimBleed } from '@/components/ui';
import { useTranslation } from '@/i18n';
import { hitTarget, radii, s, shadows, spacing, useTheme } from '@/theme';

export interface ExitConfirmProps {
  /** Oyunda kal: kart kapanır. */
  onStay: () => void;
  /** Çık: uygulama kapanır. */
  onLeave: () => void;
}

export function ExitConfirm({ onStay, onLeave }: ExitConfirmProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(150)}
      style={[StyleSheet.absoluteFill, styles.scrim]}
    >
      <ScrimBleed />
      <Pressable style={StyleSheet.absoluteFill} accessibilityLabel={t('exit.stay')} onPress={onStay} />
      <Animated.View
        entering={ZoomIn.duration(220)}
        accessibilityViewIsModal
        style={[styles.card, shadows.lifted(colors.shadow), { backgroundColor: colors.surface }]}
      >
        <AppText variant="title" center accessibilityRole="header">
          {t('exit.title')}
        </AppText>
        <BigButton title={t('exit.stay')} icon="play.fill" size="medium" onPress={onStay} />
        <PressableScale
          pressScale={0.96}
          accessibilityRole="button"
          accessibilityLabel={t('exit.leave')}
          onPress={onLeave}
          style={styles.leave}
        >
          <AppText variant="button" muted>
            {t('exit.leave')}
          </AppText>
        </PressableScale>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scrim: {
    backgroundColor: 'rgba(13, 24, 48, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: s(320),
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  leave: {
    minHeight: hitTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
