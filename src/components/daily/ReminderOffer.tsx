/**
 * "Serini hatırlatayım mı?" satırı: günlük bulmacanın sonuç kartında ve
 * "bugünkünü oynadın" ekranında, hatırlatma kapalıyken görünür. Pop-up değil:
 * oyuncu görmezden gelirse hiçbir şey olmaz. Dokununca sistem izni sorulur.
 * Ayarlar'dan da açılıp kapatılabilir.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AppText, PressableScale } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { useTranslation } from '@/i18n';
import { reminders } from '@/services/reminders';
import { useSettings } from '@/store/settings';
import { radii, s, spacing, useTheme } from '@/theme';

export function ReminderOffer() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const on = useSettings((state) => state.reminders);
  /** Bu ekranda az önce açıldı: teşekkür satırı görünsün. */
  const [justEnabled, setJustEnabled] = useState(false);
  /** İzin verilmedi: bu ekranda bir daha sorma. */
  const [declined, setDeclined] = useState(false);
  const [busy, setBusy] = useState(false);

  if (justEnabled) {
    return (
      <Animated.View entering={FadeIn.duration(200)} style={styles.done}>
        <Icon name="checkmark.circle.fill" size={s(18)} tintColor={colors.primary} />
        <AppText variant="label">{t('reminder.on')}</AppText>
      </Animated.View>
    );
  }
  if (on || declined) return null;

  const enable = async () => {
    if (busy) return;
    setBusy(true);
    const granted = await reminders.enable();
    setBusy(false);
    if (granted) setJustEnabled(true);
    else setDeclined(true);
  };

  return (
    <View style={[styles.row, { backgroundColor: colors.surfaceSunken }]}>
      <Icon name="bell.fill" size={s(20)} weight="bold" tintColor={colors.accent} />
      <View style={styles.texts}>
        <AppText variant="label">{t('reminder.offer')}</AppText>
        <AppText variant="caption" muted>
          {t('reminder.offerHint')}
        </AppText>
      </View>
      <PressableScale
        accessibilityLabel={t('reminder.offerButton')}
        hitSlop={8}
        disabled={busy}
        onPress={enable}
        style={[styles.button, { backgroundColor: colors.primary }]}
      >
        <AppText variant="label" color={colors.onPrimary}>
          {t('reminder.offerButton')}
        </AppText>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.md,
  },
  texts: { flex: 1 },
  button: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radii.pill,
  },
  done: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
});
