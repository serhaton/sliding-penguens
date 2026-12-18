/**
 * Ana ekran. Tek odak: "Oyna". Altında "Düello", köşelerde dört küçük ikon.
 *
 * "Oyna" kaldığın bölümü açar; alttaki harita ikonu bütün yolu gösterir.
 * Başlığın üstündeki penguen dokununca zıplar.
 *
 * İlk açılışta önce ekranları anlatan kısa tanıtım oynar (atlanabilir; Ayarlar'dan
 * tekrar izlenir), ardından menü gösterilmeden doğrudan 1. bölüm açılır: oyuncu
 * oynamayı oynayarak öğrenir. Geri dönünce bu ekranı görür.
 *
 * Android'de geri tuşu burada oyunu hemen kapatmaz: önce çıkış onayı sorulur.
 */
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { Icon, type IconName } from '@/components/ui/Icon';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { BackHandler, Platform, StyleSheet, View } from 'react-native';

import { CoinCounter } from '@/components/hud/CoinCounter';
import { DailyButton } from '@/components/hud/DailyButton';
import { ExitConfirm } from '@/components/hud/ExitConfirm';
import { LoginReward } from '@/components/hud/LoginReward';
import { DesertWelcome } from '@/components/hud/DesertWelcome';
import { UpdatePrompt } from '@/components/hud/UpdatePrompt';
import { Penguin, PenguinAvatar } from '@/components/penguin';
import { AppText, BigButton, IconButton, PressableScale, Screen, Wordmark } from '@/components/ui';
import { wallet } from '@/economy/wallet';
import { playerContinent } from '@/game/biome';
import { useProgress } from '@/game/progress';
import { useAvatar } from '@/game/useAvatar';
import { useDaily } from '@/game/useDaily';
import { useTranslation } from '@/i18n';
import { ads } from '@/services/ads';
import { adsConfig } from '@/services/ads.config';
import { devFlags } from '@/services/devFlags';
import { track } from '@/services/analytics';
import { gameCenter } from '@/services/gameCenter';
import { checkForUpdate, storeUpdate, type PendingUpdate } from '@/services/storeUpdate';
import { useSettings } from '@/store/settings';
import { hitTarget, isTablet, radii, s, shadows, spacing, useTheme } from '@/theme';

/**
 * Günlük hediye kartı bu oturumda kapatıldı mı? Oturumda en fazla bir pop-up
 * kuralı: ana ekrana her dönüşte yeniden açılmaz.
 */
let giftDismissed = false;
/** Güncelleme kartı bu oturumda gösterildi mi? Ana ekrana her dönüşte yeniden açılmaz. */
let updateHandled = false;

export default function HomeScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const daily = useDaily();
  const avatar = useAvatar();
  const [giftOpen, setGiftOpen] = useState(!giftDismissed);
  /** Orta alanın (penguen + başlık) ve başlığın ölçülen yükseklikleri. */
  const [heroHeight, setHeroHeight] = useState(0);
  const [markHeight, setMarkHeight] = useState(0);
  const progress = useProgress();
  const firstRunDone = useSettings((s) => s.firstRunDone);
  // Çöle ilk gelişte bir kez gösterilen karşılama.
  const desertWelcomed = useSettings((s) => s.desertWelcomed);
  const markDesertWelcomed = useSettings((s) => s.markDesertWelcomed);
  const inDesert = playerContinent(progress).biome === 'desert';
  const markFirstRunDone = useSettings((s) => s.markFirstRunDone);
  const tourDone = useSettings((s) => s.tourDone);

  // Harita düğmesinde toplanan yıldızlar görünür: eksikler oradan tamamlanır.
  const starCount = `${progress.totalStars} / ${progress.maxStars}`;
  const mapLabel = `${t('home.map')}, ${t('map.stars', { n: progress.totalStars, max: progress.maxStars })}`;

  // Yıldız kapısındaysa bölüm değil harita açılır: kapı ve eksik yıldızlar orada görünür.
  const play = () =>
    progress.gate ? router.push('/map') : router.push({ pathname: '/level/[id]', params: { id: progress.currentId } });

  // İlk açılış: doğrudan 1. bölüm. Bir kez yapılır; ilerlemesi olan oyuncuya
  // (ör. iCloud'dan geri yüklenen) hiç yapılmaz.
  // Ondan da önce tanıtım: izlenince ya da atlanınca buraya dönülür ve sıra
  // 1. bölüme gelir. Güncellemeyle gelen eski oyuncu da tanıtımı bir kez görür.
  useEffect(() => {
    if (!tourDone) {
      router.push('/intro');
      return;
    }
    if (firstRunDone) return;
    markFirstRunDone();
    if (progress.fresh) router.push({ pathname: '/level/[id]', params: { id: progress.currentId } });
  }, [tourDone, firstRunDone, markFirstRunDone, progress.fresh, progress.currentId]);

  // Günlük hediye kartı şu an ekranda mı?
  const giftShowing = giftOpen && tourDone && firstRunDone && !progress.fresh && !daily.login.claimed;

  // Sistem pencereleri sırayla ve hediye kartı kapandıktan sonra açılır; üst üste
  // binmezler. İkisi de ilk açılış karşılamasında sorulmaz:
  //  1) Game Center girişi (oyuncu oynamaya başladıktan sonra),
  //  2) reklam izinleri ve ilk yükleme (birkaç bölüm oynandıktan sonra).
  const adsDue = progress.currentNumber > adsConfig.startAfterLevel;
  useEffect(() => {
    if (!tourDone || giftShowing || progress.fresh || devFlags.quiet) return;
    void gameCenter.signIn().then(() => {
      if (adsDue) void ads.warmUp();
    });
  }, [tourDone, giftShowing, progress.fresh, adsDue]);

  // Mağazada yeni sürüm: hediye kartı ekrandayken ya da ilk açılış karşılamasında
  // çıkmaz; ikisi üst üste binmez. Zorunlu değil, "Sonra" ile kapanır.
  const [update, setUpdate] = useState<PendingUpdate | null>(null);
  // Ana ekran öndeyken: bağlantıyla başka bir ekrana açıldıysa altta görünmeden sayılmasın.
  const focused = useIsFocused();
  const updateAllowed = focused && tourDone && firstRunDone && !progress.fresh && !giftShowing;
  useEffect(() => {
    if (!updateAllowed || updateHandled) return;
    let alive = true;
    void checkForUpdate().then((found) => {
      if (!alive || !found || updateHandled) return;
      updateHandled = true;
      storeUpdate.markShown(found);
      track('update_prompt', { action: 'shown' });
      setUpdate(found);
    });
    return () => {
      alive = false;
    };
  }, [updateAllowed]);
  const updateOpen = update != null;
  const closeUpdate = (action: 'update' | 'later') => {
    track('update_prompt', { action });
    setUpdate(null);
    if (action === 'update') void storeUpdate.openStore();
  };

  // Android geri tuşu, yalnızca bu ekran öndeyken: açık kartı kapatır (önce hediye,
  // sonra çıkış onayı); kart yoksa oyunu kapatmak yerine çıkış onayını açar.
  const [exitOpen, setExitOpen] = useState(false);
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (giftShowing) {
          giftDismissed = true;
          setGiftOpen(false);
        } else if (updateOpen) {
          closeUpdate('later');
        } else {
          setExitOpen((open) => !open);
        }
        return true;
      });
      return () => {
        subscription.remove();
        setExitOpen(false);
      };
    }, [giftShowing, updateOpen]),
  );

  // Penguen, başlıkla birlikte orta alana sığacak boyda çizilir. Kareye yakın
  // geniş ekranlarda (katlanır telefonların iç ekranı) tablet ölçüsü sığmaz ve
  // başlık Oyna düğmesinin altında kalırdı; boy bu yüzden ölçülen yükseklikten hesaplanır.
  const penguinBase = isTablet ? s(300) : 190;
  const penguinRoom = heroHeight - markHeight - s(24);
  const penguinSize =
    heroHeight > 0 && markHeight > 0 ? Math.round(Math.max(96, Math.min(penguinBase, penguinRoom * 0.86))) : 0;

  return (
    <Screen>
      {/* Üst köşeler */}
      <View style={styles.cornerRow}>
        {/* Günlük sayfası (bulmaca + şans çarkı): rozet seriyi, halka bugünün iki işini gösterir. */}
        <DailyButton
          label={`${t('home.daily')}${daily.streak > 0 ? `, ${t('daily.streak', { n: daily.streak })}` : ''}`}
          streak={daily.streak}
          puzzleDone={daily.solved}
          wheelDone={!daily.wheel.freeAvailable}
          onPress={() => router.push('/daily')}
        />
        <CoinCounter />
        <IconButton
          icon="gearshape.fill"
          label={t('home.settings')}
          onPress={() => router.push('/settings')}
        />
      </View>

      {/* Penguen + başlık */}
      <View style={styles.hero} onLayout={(e) => setHeroHeight(e.nativeEvent.layout.height)}>
        {/* Profilde seçilen penguen, kostümleriyle. Boyu ölçülen alana göre seçilir (bkz. penguinSize). */}
        {penguinSize > 0 && (
          <Penguin character={avatar.character} costume={avatar.costume} size={penguinSize} label={t('app.name')} />
        )}
        <View onLayout={(e) => setMarkHeight(e.nativeEvent.layout.height)}>
          <Wordmark text={t('app.name')} accessibilityRole="header" />
        </View>
      </View>

      {/* Ana eylemler: başparmağın rahat ulaştığı alt bölge */}
      <View style={styles.actions}>
        <BigButton
          title={t('home.play')}
          // Kıta + bölüm: oyuncu hangi kıtada, kaçıncı bölümde kaldığını görür.
          subtitle={`${t(playerContinent(progress).titleKey)} · ${t('home.level', { n: progress.currentNumber })}`}
          icon="play.fill"
          onPress={play}
        />
        <BigButton
          title={t('home.duel')}
          icon="person.2.fill"
          tone="accent"
          size="medium"
          onPress={() => router.push('/duel')}
        />
      </View>

      {/* Alt gezinme: telefonda üç küçük ikon, iPad'de ekranı boydan boya kaplayan etiketli kartlar. */}
      {isTablet ? (
        <View style={styles.tiles}>
          <NavTile
            icon="person.crop.circle.fill"
            art={<PenguinAvatar size={s(44)} character={avatar.character} costume={avatar.costume} />}
            label={t('home.profile')}
            onPress={() => router.push('/profile')}
          />
          <NavTile
            icon="map.fill"
            label={t('home.map')}
            detail={starCount}
            accessibilityLabel={mapLabel}
            onPress={() => router.push('/map')}
          />
          <NavTile icon="bag.fill" label={t('home.shop')} onPress={() => router.push('/shop')} />
        </View>
      ) : (
        <View style={styles.cornerRow}>
          <IconButton
            icon="person.crop.circle.fill"
            label={t('home.profile')}
            onPress={() => router.push('/profile')}
          >
            {/* Profil butonu: soyut ikon yerine oyuncunun kendi pengueni. */}
            <PenguinAvatar size={hitTarget - 6} character={avatar.character} costume={avatar.costume} />
          </IconButton>
          {/* Harita: adı ve toplanan yıldızlarla. Bölümlere dönüp yıldız tamamlamanın yolu burası. */}
          <PressableScale
            accessibilityLabel={mapLabel}
            hitSlop={8}
            onPress={() => router.push('/map')}
            style={[styles.mapPill, shadows.soft(colors.shadow), { backgroundColor: colors.surface }]}
          >
            <Icon name="map.fill" size={hitTarget * 0.46} weight="bold" tintColor={colors.primary} />
            <View>
              <AppText variant="label">{t('home.map')}</AppText>
              <View style={styles.starRow}>
                <Icon name="star.fill" size={s(12)} tintColor={colors.coin} />
                <AppText variant="caption" muted>
                  {starCount}
                </AppText>
              </View>
            </View>
          </PressableScale>
          <IconButton
            icon="bag.fill"
            label={t('home.shop')}
            onPress={() => router.push('/shop')}
          />
        </View>
      )}

      {/* Günlük hediye: ilk açılış karşılamasında çıkmaz, oyuncu oynamaya başladıktan sonra gelir. */}
      {giftShowing && (
        <LoginReward
          status={daily.login}
          onClaim={() => wallet().claimLogin(daily.today, daily.login.day)}
          onClose={() => {
            giftDismissed = true;
            setGiftOpen(false);
          }}
        />
      )}

      {update && !giftShowing && (
        <UpdatePrompt
          version={update.label}
          onUpdate={() => closeUpdate('update')}
          onLater={() => closeUpdate('later')}
        />
      )}

      {inDesert && !desertWelcomed && !giftShowing && !update && <DesertWelcome onClose={markDesertWelcomed} />}

      {exitOpen && <ExitConfirm onStay={() => setExitOpen(false)} onLeave={() => BackHandler.exitApp()} />}
    </Screen>
  );
}

/** iPad alt gezinme kartı: büyük ikon ve altında adı. */
function NavTile({
  icon,
  art,
  label,
  detail,
  accessibilityLabel,
  onPress,
}: {
  icon: IconName;
  /** Adın altında küçük bilgi (haritada toplanan yıldızlar). */
  detail?: string;
  accessibilityLabel?: string;
  /** İkonun yerine çizilecek içerik (profil kartında oyuncunun pengueni). */
  art?: ReactNode;
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <PressableScale
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={[styles.tile, shadows.soft(colors.shadow), { backgroundColor: colors.surface }]}
    >
      {art ?? <Icon name={icon} size={s(30)} weight="bold" tintColor={colors.primary} />}
      <AppText variant="label">{label}</AppText>
      {detail && (
        <View style={styles.starRow}>
          <Icon name="star.fill" size={s(12)} tintColor={colors.coin} />
          <AppText variant="caption" muted>
            {detail}
          </AppText>
        </View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  cornerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    gap: spacing.md,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.md,
    // iPad'de düğmeler ekran boyunca uzamaz: ortada, rahat basılır genişlikte.
    ...(isTablet && { width: '72%', alignSelf: 'center', paddingHorizontal: 0, marginBottom: spacing.xl }),
  },
  mapPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: hitTarget,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  starRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  tiles: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.sm },
  tile: {
    flex: 1,
    minHeight: s(84),
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
});
