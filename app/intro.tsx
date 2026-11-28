/**
 * Tanıtım: ekranları adım adım anlatan sekiz sayfa.
 *
 *   1 Hoş geldin (Antarktika)   2 Dokun, kaysın (canlı tahta)   3 Yıldızlar
 *   4 Harita   5 Günlük bulmaca ve şans çarkı   6 Düello   7 Penguenim   8 Mağaza
 *
 * 4–8. sayfalar o ekranın ana ekrandan nasıl açıldığını küçük bir telefonda
 * canlandırır (bkz. components/intro/tour/TourPhone).
 *
 * İlk açılışta bir kez oynar (ana ekran açar), sonra Ayarlar → "Tanıtımı tekrar
 * izle" ile yeniden açılır. "Atla" her sayfada vardır; sayfalar kaydırılarak ya
 * da alttaki düğmeyle geçilir. Ekran nasıl kapanırsa kapansın (atla, bitir,
 * sistemin geri hareketi) tanıtım görülmüş sayılır.
 */
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { HOME_TARGETS, MiniDailyHub, MiniDuel, MiniHome, MiniMap, MiniProfile, MiniShop, MiniWheel } from '@/components/intro/tour/MiniScreens';
import { PlayDemo, StarsArt, TourChips, WelcomeArt, type TourChip } from '@/components/intro/tour/TourArt';
import { TourPhone, type MiniSize, type TourPhoneProps } from '@/components/intro/tour/TourPhone';
import { AppText, BigButton, PressableScale, Screen } from '@/components/ui';
import { useTranslation, type TranslationKey } from '@/i18n';
import { useSettings } from '@/store/settings';
import { isTablet, s, spacing, useTheme } from '@/theme';

/** Küçük telefonda gösterilen sayfa: hangi düğme, hangi ekran(lar), yandaki notlar. */
interface PhoneDemo {
  target: TourPhoneProps['target'];
  zoom?: boolean;
  ringWidth?: number;
  screens: readonly ((size: MiniSize) => ReactNode)[];
  chips: readonly TourChip[];
}

interface TourPage {
  titleKey: TranslationKey;
  bodyKey: TranslationKey;
  art: 'welcome' | 'play' | 'stars' | PhoneDemo;
}

const home = (size: MiniSize) => <MiniHome {...size} />;

const PAGES: readonly TourPage[] = [
  { titleKey: 'tour.welcomeTitle', bodyKey: 'tour.welcomeBody', art: 'welcome' },
  { titleKey: 'tour.playTitle', bodyKey: 'tour.playBody', art: 'play' },
  { titleKey: 'tour.starsTitle', bodyKey: 'tour.starsBody', art: 'stars' },
  {
    titleKey: 'tour.mapTitle',
    bodyKey: 'tour.mapBody',
    art: {
      target: HOME_TARGETS.map,
      ringWidth: 150,
      screens: [(size) => <MiniMap {...size} />],
      chips: [
        { titleKey: 'tour.mapChip1', bodyKey: 'tour.mapChip1Body', icon: 'hand.point.up.left.fill' },
        { titleKey: 'tour.mapChip2', bodyKey: 'tour.mapChip2Body', icon: 'star.fill', highlight: true },
      ],
    },
  },
  {
    titleKey: 'tour.dailyTitle',
    bodyKey: 'tour.dailyBody',
    art: {
      target: HOME_TARGETS.daily,
      screens: [(size) => <MiniDailyHub {...size} />, (size) => <MiniWheel {...size} />],
      chips: [
        { titleKey: 'tour.dailyChip1', bodyKey: 'tour.dailyChip1Body', icon: 'puzzlepiece.fill' },
        { titleKey: 'tour.dailyChip2', bodyKey: 'tour.dailyChip2Body', icon: 'gift.fill' },
      ],
    },
  },
  {
    titleKey: 'tour.duelTitle',
    bodyKey: 'tour.duelBody',
    art: {
      target: HOME_TARGETS.duel,
      zoom: false,
      ringWidth: 312,
      screens: [(size) => <MiniDuel {...size} />],
      chips: [
        { titleKey: 'tour.duelChip1', bodyKey: 'tour.duelChip1Body', icon: 'person.2.fill' },
        { titleKey: 'tour.duelChip2', bodyKey: 'tour.duelChip2Body', icon: 'desktopcomputer' },
      ],
    },
  },
  {
    titleKey: 'tour.profileTitle',
    bodyKey: 'tour.profileBody',
    art: {
      target: HOME_TARGETS.profile,
      screens: [(size) => <MiniProfile {...size} />],
      chips: [
        { titleKey: 'tour.profileChip1', bodyKey: 'tour.profileChip1Body', icon: 'person.crop.circle.fill' },
        { titleKey: 'tour.profileChip2', bodyKey: 'tour.profileChip2Body', icon: 'tshirt.fill', highlight: true },
      ],
    },
  },
  {
    titleKey: 'tour.shopTitle',
    bodyKey: 'tour.shopBody',
    art: {
      target: HOME_TARGETS.shop,
      screens: [(size) => <MiniShop {...size} />],
      chips: [
        { titleKey: 'tour.shopChip1', bodyKey: 'tour.shopChip1Body', icon: 'gift.fill', highlight: true },
        { titleKey: 'tour.shopChip2', bodyKey: 'tour.shopChip2Body', icon: 'bag.fill' },
      ],
    },
  },
];

/** Başlık ve açıklama için sayfanın altında ayrılan yükseklik. */
const TEXT_BLOCK = s(150);
/** Küçük telefonun en-boy oranı ve en büyük yüksekliği. */
const PHONE_ASPECT = 0.46;
const PHONE_MAX = isTablet ? s(460) : s(400);

export default function IntroScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const markTourDone = useSettings((state) => state.markTourDone);
  const pager = useRef<ComponentRef<typeof ScrollView>>(null);
  const [area, setArea] = useState({ width: 0, height: 0 });
  const [page, setPage] = useState(0);
  const last = page === PAGES.length - 1;
  const { width } = area;

  // Ekran kapanınca tanıtım görülmüş sayılır. Kapanırken işaretlenir: ana ekran
  // sıradaki adımı (ilk açılışta 1. bölüm) tanıtım gittikten sonra başlatsın.
  useEffect(() => markTourDone, [markTourDone]);

  const close = () => router.back();

  const next = () => {
    if (last) close();
    else pager.current?.scrollTo({ x: (page + 1) * width, animated: true });
  };

  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    setArea({ width: w, height: h });
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width > 0) setPage(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  // Görsele kalan yükseklik: sayfadan başlık ve açıklama düşülür.
  const artHeight = Math.max(s(200), area.height - TEXT_BLOCK);
  const phoneHeight = Math.min(PHONE_MAX, artHeight - s(28));
  const phoneWidth = phoneHeight * PHONE_ASPECT;

  const renderArt = (item: TourPage, index: number) => {
    const active = index === page;
    // Yalnızca ekrandaki ve komşu sayfalar çizilir: gerisi boş durur.
    if (Math.abs(index - page) > 1) return null;
    if (item.art === 'welcome') return <WelcomeArt size={Math.min(artHeight - s(40), s(250))} />;
    if (item.art === 'play') return <PlayDemo size={Math.min(width - spacing.lg, artHeight - s(20), s(300))} active={active} />;
    if (item.art === 'stars') return <StarsArt active={active} />;
    return (
      <View style={styles.demo}>
        <TourPhone
          width={phoneWidth}
          height={phoneHeight}
          target={item.art.target}
          zoom={item.art.zoom}
          ringWidth={item.art.ringWidth}
          active={active}
          home={home}
          screens={item.art.screens}
        />
        <TourChips chips={item.art.chips} />
      </View>
    );
  };

  return (
    <Screen narrow>
      <View style={styles.top}>
        <PressableScale accessibilityRole="button" accessibilityLabel={t('tour.skip')} hitSlop={12} onPress={close}>
          <AppText variant="label" muted>
            {t('tour.skip')}
          </AppText>
        </PressableScale>
      </View>

      <View style={styles.pager} onLayout={onLayout}>
        {width > 0 && (
          <ScrollView
            ref={pager}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={onScroll}
          >
            {PAGES.map((item, index) => (
              <View key={item.titleKey} style={[styles.page, { width }]}>
                <View style={[styles.art, { height: artHeight }]}>{renderArt(item, index)}</View>
                <View style={styles.text}>
                  <AppText variant="title" center accessibilityRole="header" numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.75}>
                    {t(item.titleKey)}
                  </AppText>
                  <AppText center muted style={styles.body}>
                    {t(item.bodyKey)}
                  </AppText>
                </View>
              </View>
            ))}
          </ScrollView>
        )}
      </View>

      <View style={styles.dots} accessibilityLabel={`${page + 1} / ${PAGES.length}`}>
        {PAGES.map((item, i) => (
          <View
            key={item.titleKey}
            style={[styles.dot, { backgroundColor: i === page ? colors.primary : colors.surfaceSunken }, i === page && styles.dotOn]}
          />
        ))}
      </View>

      <View style={styles.actions}>
        <BigButton
          title={last ? t('tour.start') : t('tour.next')}
          icon={last ? 'play.fill' : undefined}
          size="medium"
          onPress={next}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'flex-end', minHeight: s(40), alignItems: 'center' },
  pager: { flex: 1 },
  page: { paddingHorizontal: spacing.xs },
  art: { alignItems: 'center', justifyContent: 'center' },
  demo: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, alignSelf: 'stretch' },
  text: { height: TEXT_BLOCK, gap: spacing.xs, justifyContent: 'flex-start' },
  body: { alignSelf: 'center', maxWidth: s(360), fontSize: s(15), lineHeight: s(21) },
  dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.sm, marginVertical: spacing.sm },
  dot: { width: s(8), height: s(8), borderRadius: s(8) },
  dotOn: { width: s(22) },
  actions: {
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    ...(isTablet && { width: '72%', alignSelf: 'center', paddingHorizontal: 0 }),
  },
});
