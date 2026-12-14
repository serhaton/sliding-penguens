/**
 * "Yeni sürüm var" kartı: ana ekranda, mağazada daha yeni bir sürüm varsa çıkar
 * (kurallar game/updatePolicy.ts). Zorunlu değil: "Sonra", dışına dokunmak ya da
 * Android geri tuşu kartı kapatır ve oyun normal sürer. "Güncelle" mağaza sayfasını açar.
 */
import { Pressable, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';

import { AppText, BigButton, PressableScale, ScrimBleed } from '@/components/ui';
import { useTranslation } from '@/i18n';
import { hitTarget, radii, s, shadows, spacing, useTheme } from '@/theme';

export interface UpdatePromptProps {
  /** Mağazadaki sürüm ("1.3.2"); bilinmiyorsa (Android) gösterilmez. */
  version: string | null;
  onUpdate: () => void;
  onLater: () => void;
}

export function UpdatePrompt({ version, onUpdate, onLater }: UpdatePromptProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(150)}
      style={[StyleSheet.absoluteFill, styles.scrim]}
    >
      <ScrimBleed />
      <Pressable style={StyleSheet.absoluteFill} accessibilityLabel={t('update.later')} onPress={onLater} />
      <Animated.View
        entering={ZoomIn.duration(220)}
        accessibilityViewIsModal
        style={[styles.card, shadows.lifted(colors.shadow), { backgroundColor: colors.surface }]}
      >
        <AppText variant="title" center accessibilityRole="header">
          {t('update.title')}
        </AppText>
        <AppText variant="body" muted center>
          {version ? t('update.bodyVersion', { v: version }) : t('update.body')}
        </AppText>
        <BigButton title={t('update.now')} icon="arrow.triangle.2.circlepath" size="medium" onPress={onUpdate} />
        <PressableScale
          pressScale={0.96}
          accessibilityRole="button"
          accessibilityLabel={t('update.later')}
          onPress={onLater}
          style={styles.later}
        >
          <AppText variant="button" muted>
            {t('update.later')}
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
  later: {
    minHeight: hitTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
