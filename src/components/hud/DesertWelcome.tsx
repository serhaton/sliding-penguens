/**
 * "Çöle hoş geldin" kartı: oyuncu çöle ilk ayak bastığında ana ekranda bir kez çıkar.
 * Ekranların neden kuma döndüğünü söyler; düğme ya da dışına dokunmak kapatır.
 */
import { Pressable, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';

import { AppText, BigButton, ScrimBleed } from '@/components/ui';
import { useTranslation } from '@/i18n';
import { radii, s, shadows, spacing, useTheme } from '@/theme';

export function DesertWelcome({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(150)}
      style={[StyleSheet.absoluteFill, styles.scrim]}
    >
      <ScrimBleed />
      <Pressable style={StyleSheet.absoluteFill} accessibilityLabel={t('desert.welcomeGo')} onPress={onClose} />
      <Animated.View
        entering={ZoomIn.duration(220)}
        accessibilityViewIsModal
        style={[styles.card, shadows.lifted(colors.shadow), { backgroundColor: colors.surface }]}
      >
        <AppText variant="title" center accessibilityRole="header">
          {t('desert.welcomeTitle')}
        </AppText>
        <AppText variant="body" muted center>
          {t('desert.welcomeBody')}
        </AppText>
        <BigButton title={t('desert.welcomeGo')} icon="map.fill" size="medium" onPress={onClose} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scrim: {
    backgroundColor: 'rgba(48, 30, 13, 0.35)',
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
});
