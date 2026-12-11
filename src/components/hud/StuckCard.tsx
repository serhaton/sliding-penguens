/**
 * "Sıkıştın" kartı: çıkmaza girince tahtanın üstünde açılır. Oyunun bitmediğini
 * ve ne yapılacağını açıkça söyler. Butonları alttaki "Geri al" ve "Baştan
 * başla" ile aynı işi yapar (aynı işleyiciler; haklar ve teklifler değişmez).
 * Oyuncu tahtaya bakmak isterse kartı kapatabilir; alttaki küçük uyarı kalır.
 */
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInUp, FadeOut } from 'react-native-reanimated';

import { AppText, BigButton, PressableScale } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { useTranslation } from '@/i18n';
import { haptics } from '@/services/haptics';
import { radii, s, shadows, spacing, useTheme } from '@/theme';

export function StuckCard({
  delayMs = 0,
  canUndo,
  onUndo,
  onRestart,
  onClose,
}: {
  /** Kart bu kadar bekleyip belirir (son hamlenin animasyonu bitsin). Beklerken dokunuşları engellemez. */
  delayMs?: number;
  /** Geri alınacak hamle var mı? Yoksa yalnızca "Baştan başla" görünür. */
  canUndo: boolean;
  onUndo: () => void;
  onRestart: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [visible, setVisible] = useState(delayMs === 0);
  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(true);
      haptics.nope();
    }, delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);

  if (!visible) return null;
  // Tek ana buton: geri alınacak hamle varsa "Geri al", yoksa "Baştan başla".
  // Diğer seçenekler altta küçük bağlantı (baştan başla alttaki çubukta da var).
  return (
    <Animated.View
      entering={FadeIn.duration(220)}
      exiting={FadeOut.duration(150)}
      style={[StyleSheet.absoluteFill, styles.scrim]}
    >
      {/* Boşluğa dokunmak kartı kapatır: tahtaya bakılabilsin. */}
      <Pressable accessibilityLabel={t('level.stuckLook')} style={StyleSheet.absoluteFill} onPress={onClose} />
      {/* Sakin giriş: büyüyüp zıplamaz, birkaç piksel yukarı kayarak belirir. */}
      <Animated.View
        entering={FadeInUp.duration(260)}
        style={[styles.card, shadows.lifted(colors.shadow), { backgroundColor: colors.surface }]}
        accessibilityViewIsModal
      >
        <View style={styles.header}>
          <Icon name="exclamationmark.triangle.fill" size={s(20)} weight="bold" tintColor={colors.accent} />
          <AppText variant="heading" accessibilityRole="header">
            {t('level.stuckTitle')}
          </AppText>
        </View>
        <AppText variant="caption" muted center>
          {t('level.stuckBody')}
        </AppText>
        <View style={styles.action}>
          {canUndo ? (
            <BigButton title={t('level.undo')} icon="arrow.uturn.backward" size="medium" onPress={onUndo} />
          ) : (
            <BigButton title={t('level.restart')} icon="arrow.counterclockwise" size="medium" onPress={onRestart} />
          )}
        </View>
        <View style={styles.links}>
          {canUndo && (
            <PressableScale accessibilityLabel={t('level.restart')} hitSlop={10} onPress={onRestart}>
              <AppText variant="label" color={colors.accent}>
                {t('level.restart')}
              </AppText>
            </PressableScale>
          )}
          <PressableScale accessibilityLabel={t('level.stuckLook')} hitSlop={10} onPress={onClose}>
            <AppText variant="label" muted>
              {t('level.stuckLook')}
            </AppText>
          </PressableScale>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scrim: {
    backgroundColor: 'rgba(13, 24, 48, 0.2)',
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  card: {
    width: '100%',
    maxWidth: s(280),
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.xs,
    alignItems: 'stretch',
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  action: { marginTop: spacing.xs },
  links: { flexDirection: 'row', justifyContent: 'center', gap: spacing.lg, marginTop: spacing.xs },
});
