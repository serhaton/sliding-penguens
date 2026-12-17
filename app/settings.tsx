/**
 * Ayarlar: cihaza özel tercihler (dil, tema, ses, titreşim, semboller), iCloud
 * yedekleme durumu, Game Center girişi, tanıtımı yeniden izleme, oyunu paylaşma ve puanlama, gizlilik
 * (gizlilik politikası, gereken bölgelerde reklam tercihleri). En altta sürüm
 * numarası yazar.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '@/components/ui/Icon';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { AppText, IconButton, PressableScale, Screen, Segmented } from '@/components/ui';
import { ShareCard, SHARE_CARD_ASPECT } from '@/components/share/ShareCard';
import { useWallet } from '@/economy/wallet';
import { useTranslation } from '@/i18n';
import { serviceText } from '@/i18n/platform';
import { showAdPrivacyOptions, useAdPrivacyOptions } from '@/services/ads';
import { appVersion } from '@/services/appVersion';
import { gameCenter, useGameCenter } from '@/services/gameCenter';
import { haptics } from '@/services/haptics';
import { reminders } from '@/services/reminders';
import { links, openFirst } from '@/services/links';
import { shareApp, type ViewHandle } from '@/services/share';
import { useSettings } from '@/store/settings';
import { radii, s, shadows, spacing, useTheme } from '@/theme';
import { goBack } from '@/services/navigation';

/** Beyaz, yuvarlak köşeli ayar kartı. */
function Card({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, shadows.soft(colors.shadow), { backgroundColor: colors.surface }]}>
      {children}
    </View>
  );
}

function ToggleRow({
  label,
  hint,
  value,
  onToggle,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onToggle: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.toggleRow}>
      <View style={styles.toggleTexts}>
        <AppText>{label}</AppText>
        {hint && (
          <AppText variant="caption" muted>
            {hint}
          </AppText>
        )}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={() => {
          haptics.select();
          onToggle();
        }}
        trackColor={{ true: colors.primary, false: colors.surfaceSunken }}
        // Android'in varsayılan düğmesi yeşile çalar; iOS'taki gibi beyaz olsun.
        thumbColor={Platform.OS === 'android' ? '#FFFFFF' : undefined}
      />
    </View>
  );
}

export default function SettingsScreen() {
  const { t, language } = useTranslation();
  const shareRef = useRef<ViewHandle>(null);
  const { colors } = useTheme();
  const adPrivacyOptions = useAdPrivacyOptions();
  const settings = useSettings();
  const cloud = useWallet();
  const gc = useGameCenter();
  /** Game Center ekranı açılamadı: satırda nedenini söyleyen not görünür. */
  const [gcFailed, setGcFailed] = useState(false);

  // Geliştirme kolaylığı: pengolo://settings?reset=intros bağlantısı
  // tanıtımları sıfırlar (ekrana dokunmadan test edebilmek için).
  const { reset } = useLocalSearchParams<{ reset?: string }>();
  const { resetIntros } = settings;
  useEffect(() => {
    if (__DEV__ && reset === 'intros') resetIntros();
  }, [reset, resetIntros]);

  return (
    <Screen narrow>
      {/* "Oyunu paylaş" görseli: ekranın dışında çizilir. */}
      <ShareCard cardRef={shareRef} caption={t('share.appCard')} />
      <View style={styles.header}>
        <IconButton icon="chevron.left" label={t('common.back')} onPress={goBack} />
        <AppText variant="heading" accessibilityRole="header">
          {t('settings.title')}
        </AppText>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      >
        {/* Sıra: en sık değiştirilenden en aza (ses, dil, tema, grafik, erişilebilirlik, hesap, bilgi). */}
        <Card>
          <ToggleRow
            label={t('settings.music')}
            value={settings.music}
            onToggle={() => settings.toggle('music')}
          />
          <ToggleRow
            label={t('settings.sfx')}
            value={settings.sfx}
            onToggle={() => settings.toggle('sfx')}
          />
          <ToggleRow
            label={t('settings.haptics')}
            value={settings.haptics}
            onToggle={() => settings.toggle('haptics')}
          />
          <ToggleRow
            label={t('settings.reminders')}
            hint={t('settings.remindersHint')}
            value={settings.reminders}
            // Açarken sistem izni sorulur; verilmezse anahtar kapalı kalır.
            onToggle={() => (settings.reminders ? reminders.disable() : void reminders.enable())}
          />
        </Card>

        <Card>
          <AppText variant="label" muted>
            {t('settings.language')}
          </AppText>
          <Segmented
            value={settings.language}
            onChange={settings.setLanguage}
            options={[
              { value: 'system', label: t('settings.auto') },
              // Dil adları her zaman kendi dilinde yazılır.
              { value: 'tr', label: 'Türkçe' },
              { value: 'en', label: 'English' },
            ]}
          />
        </Card>

        <Card>
          <AppText variant="label" muted>
            {t('settings.theme')}
          </AppText>
          <Segmented
            value={settings.theme}
            onChange={settings.setTheme}
            options={[
              { value: 'system', label: t('settings.auto') },
              { value: 'day', label: t('settings.day') },
              { value: 'night', label: t('settings.night') },
            ]}
          />
        </Card>

        <Card>
          <AppText variant="label" muted>
            {t('settings.graphics')}
          </AppText>
          <Segmented
            value={settings.graphics}
            onChange={settings.setGraphics}
            options={[
              { value: 'system', label: t('settings.auto') },
              { value: 'light', label: t('settings.graphicsLight') },
              { value: 'full', label: t('settings.graphicsFull') },
            ]}
          />
          <AppText variant="caption" muted>
            {t('settings.graphicsHint')}
          </AppText>
        </Card>

        <Card>
          <ToggleRow
            label={t('settings.largeSymbols')}
            hint={t('settings.largeSymbolsHint')}
            value={settings.largeSymbols}
            onToggle={() => settings.toggle('largeSymbols')}
          />
        </Card>

        {/* Game Center: giriş durumu; dokununca giriş yapılır ya da liderlik tabloları açılır. */}
        <Card>
          <PressableScale
            accessibilityLabel={t(serviceText.gamesTitle)}
            disabled={!gc.available || gc.signingIn}
            onPress={() => void gameCenter.show('leaderboards').then((opened) => setGcFailed(!opened))}
            style={styles.toggleRow}
          >
            <View style={styles.toggleTexts}>
              <AppText>{t(serviceText.gamesTitle)}</AppText>
              <AppText variant="caption" muted>
                {!gc.available
                  ? t('gamecenter.unavailable')
                  : gc.signedIn
                    ? gc.alias
                      ? t('gamecenter.signedIn', { name: gc.alias })
                      : t('gamecenter.signedInNoName')
                    : gc.signingIn
                      ? t('gamecenter.signingIn')
                      : gcFailed
                      ? t(serviceText.gamesFailed)
                      : t('gamecenter.signedOut')}
              </AppText>
            </View>
            <Icon
              name={gc.signedIn ? 'checkmark.circle.fill' : 'gamecontroller.fill'}
              size={s(22)}
              weight="bold"
              tintColor={gc.signedIn ? colors.primary : colors.textMuted}
            />
          </PressableScale>
        </Card>

        {/* iCloud yedekleme durumu: kapalıysa nazik bir hatırlatma. */}
        <Card>
          <View style={styles.toggleRow}>
            <View style={styles.toggleTexts}>
              <AppText>{t(serviceText.cloudTitle)}</AppText>
              {!cloud.cloudAvailable && (
                <AppText variant="caption" muted>
                  {t(serviceText.cloudOffHint)}
                </AppText>
              )}
            </View>
            <AppText variant="label" color={cloud.cloudAvailable ? colors.primary : colors.textMuted}>
              {!cloud.cloudAvailable ? t('icloud.off') : cloud.pendingSync ? t('icloud.pending') : t('icloud.on')}
            </AppText>
          </View>
        </Card>

        {/* Ekranları anlatan tanıtım: ilk açılışta bir kez oynar, buradan yeniden izlenir. */}
        <Card>
          <PressableScale
            pressScale={0.98}
            accessibilityLabel={t('settings.tour')}
            onPress={() => router.push('/intro')}
            style={styles.linkRow}
          >
            <AppText>{t('settings.tour')}</AppText>
            <Icon name="chevron.right" size={s(16)} weight="bold" tintColor={colors.textMuted} />
          </PressableScale>
        </Card>

        {/* Oyunu arkadaşa gönderme ve mağazada puanlama. Puanlama mağaza sayfasını açar:
            mağazanın uygulama içi penceresi kotalıdır, düğmeye bağlanınca çıkmayabilir. */}
        <Card>
          <PressableScale
            pressScale={0.98}
            accessibilityLabel={t('settings.share')}
            onPress={() => void shareApp({ ref: shareRef, aspect: SHARE_CARD_ASPECT })}
            style={styles.linkRow}
          >
            <AppText>{t('settings.share')}</AppText>
            <Icon name="square.and.arrow.up" size={s(18)} weight="bold" tintColor={colors.textMuted} />
          </PressableScale>
          <PressableScale
            pressScale={0.98}
            accessibilityRole="link"
            accessibilityLabel={t('settings.rate')}
            onPress={() => void openFirst(links.rate)}
            style={styles.linkRow}
          >
            <AppText>{t('settings.rate')}</AppText>
            <Icon name="star.fill" size={s(18)} weight="bold" tintColor={colors.textMuted} />
          </PressableScale>
        </Card>

        {/* Gizlilik: politika Safari'de açılır; reklam tercihleri yalnızca rıza formunun gerektiği bölgelerde. */}
        <Card>
          <PressableScale
            pressScale={0.98}
            accessibilityRole="link"
            accessibilityLabel={t('settings.privacy')}
            onPress={() => void Linking.openURL(links.privacy(language)).catch(() => {})}
            style={styles.linkRow}
          >
            <AppText>{t('settings.privacy')}</AppText>
            <Icon name="arrow.up.right" size={s(16)} weight="bold" tintColor={colors.textMuted} />
          </PressableScale>
          {adPrivacyOptions && (
            <PressableScale
              pressScale={0.98}
              accessibilityLabel={t('settings.adChoices')}
              onPress={() => void showAdPrivacyOptions()}
              style={styles.linkRow}
            >
              <AppText>{t('settings.adChoices')}</AppText>
              <Icon name="chevron.right" size={s(16)} weight="bold" tintColor={colors.textMuted} />
            </PressableScale>
          )}
        </Card>

        {/* Yalnızca geliştirme sürümünde: test sahneleri */}
        {__DEV__ && (
          <Card>
            <AppText variant="label" muted>
              {t('dev.title')}
            </AppText>
            <PressableScale
              pressScale={0.98}
              onPress={() => router.push('/dev/characters')}
              style={styles.linkRow}
            >
              <AppText>{t('dev.characters')}</AppText>
              <Icon name="chevron.right" size={s(16)} weight="bold" tintColor={colors.textMuted} />
            </PressableScale>
            <PressableScale
              pressScale={0.98}
              onPress={() => router.push('/dev/levels')}
              style={styles.linkRow}
            >
              <AppText>{t('dev.levels')}</AppText>
              <Icon name="chevron.right" size={s(16)} weight="bold" tintColor={colors.textMuted} />
            </PressableScale>
            <PressableScale
              pressScale={0.98}
              onPress={() => router.push('/dev/wallet')}
              style={styles.linkRow}
            >
              <AppText>{t('dev.wallet')}</AppText>
              <Icon name="chevron.right" size={s(16)} weight="bold" tintColor={colors.textMuted} />
            </PressableScale>
            <PressableScale
              pressScale={0.98}
              disabled={settings.seenIntros.length === 0}
              onPress={settings.resetIntros}
              style={styles.linkRow}
            >
              <AppText muted={settings.seenIntros.length === 0}>{t('dev.resetIntros')}</AppText>
              <AppText variant="label" muted>
                {settings.seenIntros.length}
              </AppText>
            </PressableScale>
          </Card>
        )}

        {/* Sürüm ve derleme numarası: sorun bildirirken hangi derleme olduğu buradan okunur. */}
        <AppText variant="caption" muted center>
          {t('app.name')} · {t('settings.version', { v: appVersion })}
        </AppText>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  headerSpacer: { width: s(48) },
  list: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  card: {
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.sm + spacing.xs,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    minHeight: s(44),
  },
  toggleTexts: { flex: 1 },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: s(44),
  },
});
