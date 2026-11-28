/**
 * Tanıtımdaki küçük telefonun ekranları: ana ekran ve düğmelerinin açtığı
 * ekranların (harita, günlük sayfası, şans çarkı, düello, penguenim, mağaza)
 * küçültülmüş hâlleri. Gerçek ekranların kopyası değil, tanınır birer özetidir;
 * metinler ve renkler oyunun dilinden ve temasından gelir.
 *
 * Ölçüler 360 pt genişliğindeki bir ekrana göre yazılır ve `u` birimiyle
 * küçültülür (bkz. TourPhone → MiniSize).
 *
 * `MiniHome` içinde Skia yoktur: yakınlaşan katmanda çizilir (bkz. TourPhone).
 * Pengueni hazır bir görseldir (assets/tour-penguin.png: oyunun kendi çiziminden alındı).
 * Diğerleri oyunun gerçek bileşenlerini (tahta, penguen, çark, kıta) küçük boyda çizer.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Image, StyleSheet, Text, View, type TextStyle, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Board } from '@/components/board';
import { LuckyWheel } from '@/components/daily/LuckyWheel';
import { MapThumbnail } from '@/components/map/MapThumbnail';
import { Penguin } from '@/components/penguin';
import type { Costume, Hat } from '@/components/penguin/types';
import { wordmarkColors } from '@/components/ui';
import { Icon, type IconName } from '@/components/ui/Icon';
import { characterList } from '@/data/characters';
import { cosmetics } from '@/data/cosmetics';
import { levels } from '@/data/levels';
import { createGame } from '@/engine';
import { useProgress } from '@/game/progress';
import { useAvatar } from '@/game/useAvatar';
import { useDaily } from '@/game/useDaily';
import type { BoardSignal } from '@/game/useLevelSession';
import { useTranslation } from '@/i18n';
import { fonts, penguinColors, useTheme } from '@/theme';

import type { MiniSize } from './TourPhone';

/**
 * Ana ekrandaki düğmelerin ortası, tasarım biriminde (360 genişlik): tanıtım
 * bunlara yakınlaşır. `MiniHome`daki yerleşimle aynı sayılardır; biri değişirse
 * diğeri de değişmeli.
 */
export const HOME_TARGETS = {
  daily: { x: 48, y: 70 },
  duel: { x: 180, y: 613 },
  profile: { x: 48, y: 726 },
  map: { x: 180, y: 726 },
  shop: { x: 312, y: 726 },
} as const;

/** Oyunun penguen çiziminden alınmış görsel (saydam zeminli). */
const PENGUIN = require('../../../../assets/tour-penguin.png');
const STILL: BoardSignal = { id: 0, kind: 'reset' };
/** Tanıtımdaki coin sayacında yazan örnek sayı. */
const DEMO_COINS = 1250;

/** Küçük ekran metni: sistem yazı boyutundan etkilenmez. */
function T({ size, color, bold, style, children }: { size: number; color: string; bold?: boolean; style?: TextStyle; children: ReactNode }) {
  return (
    <Text
      allowFontScaling={false}
      numberOfLines={1}
      style={[{ fontFamily: bold ? fonts.bold : fonts.black, fontSize: size, lineHeight: size * 1.25, color }, style]}
    >
      {children}
    </Text>
  );
}

/** Yuvarlak ikon düğmesi (köşe düğmeleri). */
function Round({ u, icon, tint, size = 48, style, children }: { u: number; icon?: IconName; tint?: string; size?: number; style?: ViewStyle; children?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.center, { width: size * u, height: size * u, borderRadius: size * u, backgroundColor: colors.surface }, style]}>
      {children ?? (icon && <Icon name={icon} size={size * u * 0.46} weight="bold" tintColor={tint ?? colors.text} />)}
    </View>
  );
}

/** Coin sayacı hapı. */
function Coins({ u, value, style }: { u: number; value: number; style?: ViewStyle }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { height: 34 * u, paddingHorizontal: 12 * u, borderRadius: 20 * u, gap: 5 * u, backgroundColor: colors.surface }, style]}>
      <View style={{ width: 15 * u, height: 15 * u, borderRadius: 10 * u, backgroundColor: colors.coin }} />
      <T size={14 * u} color={colors.text}>
        {value}
      </T>
    </View>
  );
}

/** Ekranın zemini: üstten alta açılan gökyüzü ve alttaki kar tepesi. */
function Sky({ w, h, children }: { w: number; h: number; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ width: w, height: h, backgroundColor: colors.bgBottom }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: h * 0.45, backgroundColor: colors.bgTop, opacity: 0.55 }} />
      <View style={{ position: 'absolute', left: -w * 0.3, right: -w * 0.3, bottom: -h * 0.2, height: h * 0.36, borderRadius: w, backgroundColor: colors.hillNear }} />
      {children}
    </View>
  );
}

/** Geri düğmesi, başlık ve coin sayacından oluşan üst satır. */
function Header({ u, w, title, sub }: { u: number; w: number; title: string; sub?: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { position: 'absolute', top: 46 * u, left: 20 * u, width: w - 40 * u, height: 48 * u, justifyContent: 'space-between' }]}>
      <Round u={u} icon="chevron.left" size={44} />
      <View style={styles.center}>
        <T size={19 * u} color={colors.text}>
          {title}
        </T>
        {sub && (
          <T size={10 * u} color={colors.textMuted} bold>
            {sub}
          </T>
        )}
      </View>
      <Coins u={u} value={DEMO_COINS} />
    </View>
  );
}

/** Vurgulanacak kartın çevresinde yanıp sönen altın halka. */
function Glow({ radius, width }: { radius: number; width: number }) {
  const { colors } = useTheme();
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.set(withRepeat(withSequence(withTiming(0.25, { duration: 700 }), withTiming(1, { duration: 700 })), -1));
  }, [pulse]);
  const style = useAnimatedStyle(() => ({ opacity: pulse.get() }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { borderRadius: radius, borderWidth: width, borderColor: colors.coin }, style]}
    />
  );
}

// ───────────────────────────── Ana ekran ─────────────────────────────

/** Ana ekran. Skia yok: penguen hazır bir görseldir. */
export function MiniHome({ w, h, u }: MiniSize) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const progress = useProgress();
  const daily = useDaily();
  const name = [...t('app.name')];
  return (
    <Sky w={w} h={h}>
      <View style={[styles.row, { position: 'absolute', top: 46 * u, left: 24 * u, width: w - 48 * u, justifyContent: 'space-between' }]}>
        {/* Gerçek ana ekrandaki gibi: seri varsa alev, yoksa takvim; çevresinde bugünün iki işinin halkası. */}
        <View style={styles.center}>
          <View
            style={{
              position: 'absolute',
              width: 60 * u,
              height: 60 * u,
              borderRadius: 30 * u,
              borderWidth: 4 * u,
              transform: [{ rotate: '45deg' }],
              borderTopColor: daily.solved ? penguinColors.green.main : colors.surfaceSunken,
              borderRightColor: daily.solved ? penguinColors.green.main : colors.surfaceSunken,
              borderBottomColor: daily.wheel.freeAvailable ? colors.surfaceSunken : penguinColors.green.main,
              borderLeftColor: daily.wheel.freeAvailable ? colors.surfaceSunken : penguinColors.green.main,
            }}
          />
          <Round u={u} icon={daily.streak > 0 ? 'flame.fill' : 'calendar'} tint={colors.accent} />
        </View>
        <Coins u={u} value={DEMO_COINS} />
        <Round u={u} icon="gearshape.fill" />
      </View>

      <View style={[styles.center, { position: 'absolute', top: 170 * u, left: 0, width: w }]}>
        <Image source={PENGUIN} style={{ width: 176 * u, height: 176 * u, marginBottom: 6 * u }} />
        <Text allowFontScaling={false} style={{ fontFamily: fonts.black, fontSize: 46 * u, lineHeight: 56 * u }}>
          {name.map((letter, i) => (
            <Text key={i} style={{ color: wordmarkColors[i % wordmarkColors.length] }}>
              {letter}
            </Text>
          ))}
        </Text>
      </View>

      <View
        style={[
          styles.center,
          { position: 'absolute', top: 496 * u, left: 32 * u, width: w - 64 * u, height: 74 * u, borderRadius: 22 * u, backgroundColor: colors.primary, borderBottomWidth: 5 * u, borderBottomColor: colors.primaryDark },
        ]}
      >
        <View style={[styles.row, { gap: 8 * u }]}>
          <Icon name="play.fill" size={20 * u} tintColor={colors.onPrimary} />
          <T size={25 * u} color={colors.onPrimary}>
            {t('home.play')}
          </T>
        </View>
        <T size={10 * u} color={colors.onPrimary} bold>
          {t('map.antarctica')} · {t('home.level', { n: progress.currentNumber })}
        </T>
      </View>
      <View
        style={[
          styles.row,
          { position: 'absolute', top: 584 * u, left: 32 * u, width: w - 64 * u, height: 58 * u, borderRadius: 20 * u, gap: 8 * u, justifyContent: 'center', backgroundColor: colors.accent, borderBottomWidth: 5 * u, borderBottomColor: colors.accentDark },
        ]}
      >
        <Icon name="person.2.fill" size={20 * u} tintColor={colors.onAccent} />
        <T size={21 * u} color={colors.onAccent}>
          {t('home.duel')}
        </T>
      </View>

      <View style={[styles.row, { position: 'absolute', top: 702 * u, left: 24 * u, width: w - 48 * u, justifyContent: 'space-between' }]}>
        <Round u={u} style={{ backgroundColor: colors.surfaceSunken, overflow: 'hidden' }}>
          <Image source={PENGUIN} style={{ width: 58 * u, height: 58 * u, marginTop: 16 * u }} />
        </Round>
        <View style={[styles.row, { height: 48 * u, paddingHorizontal: 14 * u, borderRadius: 30 * u, gap: 8 * u, backgroundColor: colors.surface }]}>
          <Icon name="map.fill" size={22 * u} weight="bold" tintColor={colors.primary} />
          <View>
            <T size={13 * u} color={colors.text}>
              {t('home.map')}
            </T>
            <View style={[styles.row, { gap: 3 * u }]}>
              <Icon name="star.fill" size={9 * u} tintColor={colors.coin} />
              <T size={9 * u} color={colors.textMuted} bold>
                {progress.totalStars} / {progress.maxStars}
              </T>
            </View>
          </View>
        </View>
        <Round u={u} icon="bag.fill" />
      </View>
    </Sky>
  );
}

// ───────────────────────────── Harita ─────────────────────────────

export function MiniMap({ w, h, u }: MiniSize) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const avatar = useAvatar();
  const progress = useProgress();
  // Hiç oynamamış oyuncuya boş harita gösterilmez: birkaç bölüm bitmiş sayılır.
  const done = Math.max(12, progress.currentNumber - 1);
  const mapW = w - 24 * u;
  const mapH = h - 150 * u;
  return (
    <Sky w={w} h={h}>
      <Header u={u} w={w} title={t('map.antarctica')} sub={`${t('map.episode', { n: 1 })} · ${t('map.episode1')}`} />
      <View style={{ position: 'absolute', left: 12 * u, top: 112 * u }}>
        <MapThumbnail
          width={mapW}
          height={mapH}
          radius={22 * u}
          doneCount={done}
          pin={<Penguin character={avatar.character} costume={avatar.costume} size={52 * u} interactive={false} />}
          pinSize={52 * u}
        />
        <View style={{ position: 'absolute', right: 12 * u, bottom: 12 * u, gap: 8 * u }}>
          <View>
            <Round u={u} icon="star.fill" tint={colors.coin} size={42} />
            <Glow radius={30 * u} width={3 * u} />
          </View>
          <Round u={u} icon="globe" size={42} />
          <Round u={u} icon="location.fill" tint={colors.primary} size={42} />
        </View>
      </View>
    </Sky>
  );
}

// ───────────────────────────── Günlük bulmaca ─────────────────────────────

/** Hareketsiz bir tahta: gerçek bölüm, başlangıç durumunda. */
function StillBoard({ levelIndex, size }: { levelIndex: number; size: number }) {
  const level = levels[levelIndex] ?? levels[0]!;
  const state = useMemo(() => createGame(level), [level]);
  return <Board level={level} state={state} signal={STILL} maxWidth={size} maxHeight={size} silent onTapPenguin={noop} />;
}

const noop = () => {};

/** Günlük sayfası: iki duraklı yol ve altında sıradaki işi başlatan tek düğme. */
export function MiniDailyHub({ w, h, u }: MiniSize) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const stop = (top: number, icon: IconName, tint: string, title: string, current: boolean, number: number) => (
    <View
      style={[
        styles.row,
        {
          position: 'absolute',
          top,
          left: 18 * u,
          width: w - 36 * u,
          height: 92 * u,
          borderRadius: 24 * u,
          paddingHorizontal: 14 * u,
          gap: 12 * u,
          backgroundColor: colors.surface,
          borderWidth: 3 * u,
          borderColor: current ? colors.coin : colors.surface,
        },
      ]}
    >
      <View style={[styles.center, { width: 56 * u, height: 56 * u, borderRadius: 16 * u, backgroundColor: tint }]}>
        <Icon name={icon} size={28 * u} weight="bold" tintColor={colors.onPrimary} />
      </View>
      <View style={{ flex: 1 }}>
        <T size={17 * u} color={colors.text}>
          {title}
        </T>
      </View>
      <View style={[styles.center, { width: 28 * u, height: 28 * u, borderRadius: 14 * u, backgroundColor: colors.surfaceSunken }]}>
        <T size={13 * u} color={colors.textMuted}>
          {number}
        </T>
      </View>
    </View>
  );
  return (
    <Sky w={w} h={h}>
      <Header u={u} w={w} title={t('daily.title')} />
      {stop(250 * u, 'puzzlepiece.fill', colors.primary, t('home.daily'), true, 1)}
      <View style={{ position: 'absolute', top: 352 * u, left: 56 * u, gap: 8 * u }}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={{ width: 9 * u, height: 9 * u, borderRadius: 5 * u, backgroundColor: colors.surfaceSunken }} />
        ))}
      </View>
      {stop(412 * u, 'sparkles', colors.accent, t('wheel.title'), false, 2)}
      <View
        style={[
          styles.center,
          { position: 'absolute', bottom: 54 * u, left: 32 * u, width: w - 64 * u, height: 72 * u, borderRadius: 22 * u, backgroundColor: colors.primary, borderBottomWidth: 5 * u, borderBottomColor: colors.primaryDark },
        ]}
      >
        <T size={21 * u} color={colors.onPrimary}>
          {t('daily.solve')}
        </T>
        <T size={10 * u} color={colors.onPrimary} bold>
          1 / 2 · {t('daily.thenWheel')}
        </T>
      </View>
    </Sky>
  );
}

// ───────────────────────────── Şans çarkı ─────────────────────────────

export function MiniWheel({ w, h, u }: MiniSize) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const rotation = useSharedValue(0);
  useEffect(() => {
    rotation.set(withRepeat(withTiming(Math.PI * 2, { duration: 7000, easing: Easing.linear }), -1));
  }, [rotation]);
  return (
    <Sky w={w} h={h}>
      <Header u={u} w={w} title={t('wheel.title')} />
      <View style={[styles.center, { position: 'absolute', top: 150 * u, left: 0, width: w }]}>
        <LuckyWheel size={w - 44 * u} rotation={rotation} />
        <T size={13 * u} color={colors.textMuted} bold style={{ marginTop: 16 * u }}>
          {t('wheel.ready')}
        </T>
      </View>
      <View
        style={[
          styles.row,
          { position: 'absolute', bottom: 60 * u, left: 40 * u, width: w - 80 * u, height: 64 * u, borderRadius: 22 * u, gap: 8 * u, justifyContent: 'center', backgroundColor: colors.primary, borderBottomWidth: 5 * u, borderBottomColor: colors.primaryDark },
        ]}
      >
        <Icon name="arrow.triangle.2.circlepath" size={20 * u} weight="bold" tintColor={colors.onPrimary} />
        <T size={22 * u} color={colors.onPrimary}>
          {t('wheel.spin')}
        </T>
      </View>
    </Sky>
  );
}

// ───────────────────────────── Düello ─────────────────────────────

function PlayerBar({ u, w, top, bottom, name, note, active }: { u: number; w: number; top?: number; bottom?: number; name: string; note?: string; active?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.row,
        { position: 'absolute', left: 16 * u, width: w - 32 * u, height: 56 * u, borderRadius: 18 * u, paddingHorizontal: 14 * u, gap: 10 * u, backgroundColor: colors.surface },
        top !== undefined && { top },
        bottom !== undefined && { bottom },
        active && { borderWidth: 3 * u, borderColor: colors.primary },
      ]}
    >
      <Icon name={active ? 'person.crop.circle.fill' : 'desktopcomputer'} size={24 * u} weight="bold" tintColor={active ? colors.primary : colors.textMuted} />
      <View style={{ flex: 1 }}>
        <T size={13 * u} color={colors.text}>
          {name}
        </T>
        {note && (
          <T size={10 * u} color={colors.textMuted} bold>
            {note}
          </T>
        )}
      </View>
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ width: 12 * u, height: 12 * u, borderRadius: 8 * u, borderWidth: 2 * u, borderColor: active ? colors.primary : colors.coin }} />
      ))}
    </View>
  );
}

export function MiniDuel({ w, h, u }: MiniSize) {
  const { t } = useTranslation();
  return (
    <Sky w={w} h={h}>
      <PlayerBar u={u} w={w} top={96 * u} name={t('duel.cpu')} />
      <View style={[styles.center, { position: 'absolute', top: 166 * u, left: 0, width: w, height: h - 270 * u }]}>
        <StillBoard levelIndex={47} size={w - 28 * u} />
      </View>
      <PlayerBar u={u} w={w} bottom={34 * u} name={t('duel.you')} note={t('duel.yourTurn')} active />
    </Sky>
  );
}

// ───────────────────────────── Penguenim ─────────────────────────────

/** Gardıropta sırayla denenen şapkalar. */
const TRY_ON: readonly (Hat | undefined)[] = [undefined, 'beanie', 'party', 'cap', 'crown'];
const TRY_ON_MS = 1100;

export function MiniProfile({ w, h, u }: MiniSize) {
  const { t, language } = useTranslation();
  const { colors } = useTheme();
  const avatar = useAvatar();
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setStep((n) => (n + 1) % TRY_ON.length), TRY_ON_MS);
    return () => clearInterval(timer);
  }, []);
  const hat = TRY_ON[step];
  const hats = useMemo(() => cosmetics.filter((item) => item.slot === 'hat').slice(0, 6), []);
  const character = characterList.find((c) => c.id === avatar.character) ?? characterList[0]!;
  const cell = (w - 32 * u - 16 * u) / 3;

  return (
    <Sky w={w} h={h}>
      <Header u={u} w={w} title={t('profile.title')} />
      <View style={[styles.center, { position: 'absolute', top: 112 * u, left: 0, width: w }]}>
        <Penguin character={avatar.character} costume={{ ...avatar.costume, hat } as Costume} size={128 * u} interactive={false} />
        <T size={20 * u} color={colors.text}>
          {character.name[language]}
        </T>
      </View>

      <View style={[styles.row, { position: 'absolute', top: 290 * u, left: 16 * u, width: w - 32 * u, height: 40 * u, borderRadius: 22 * u, backgroundColor: colors.surfaceSunken }]}>
        <View style={[styles.center, { flex: 1, height: 40 * u, borderRadius: 22 * u, backgroundColor: colors.primary }]}>
          <T size={12 * u} color={colors.onPrimary}>
            {t('profile.wardrobe')}
          </T>
        </View>
        <View style={{ flex: 1 }} />
      </View>

      <T size={11 * u} color={colors.textMuted} style={{ position: 'absolute', top: 344 * u, left: 18 * u }}>
        {t('profile.hat')}
      </T>
      <View style={{ position: 'absolute', top: 366 * u, left: 16 * u, width: w - 32 * u, flexDirection: 'row', flexWrap: 'wrap', gap: 8 * u }}>
        {hats.map((item, i) => (
          <View key={item.id} style={[styles.center, { width: cell, height: 118 * u, borderRadius: 16 * u, backgroundColor: colors.surface }]}>
            <Penguin character={avatar.character} costume={{ hat: item.look as Hat }} size={50 * u} interactive={false} />
            <T size={10 * u} color={colors.text} bold>
              {t(item.nameKey)}
            </T>
            <View style={[styles.row, { gap: 3 * u }]}>
              <View style={{ width: 9 * u, height: 9 * u, borderRadius: 6 * u, backgroundColor: colors.coin }} />
              <T size={10 * u} color={colors.textMuted} bold>
                {item.price}
              </T>
            </View>
            {/* Coinle alınan kostüm: altın halkayla vurgulanır. */}
            {i === 2 && <Glow radius={16 * u} width={3 * u} />}
          </View>
        ))}
      </View>
    </Sky>
  );
}

// ───────────────────────────── Mağaza ─────────────────────────────

function Label({ u, top, children }: { u: number; top: number; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <T size={12 * u} color={colors.textMuted} style={{ position: 'absolute', top, left: 18 * u }}>
      {children}
    </T>
  );
}

/** Fiyat yerine satın alma düğmesi: fiyatlar mağazadan, ülkeye göre gelir. */
function Buy({ u }: { u: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.center, { width: 68 * u, height: 26 * u, borderRadius: 14 * u, backgroundColor: colors.primary }]}>
      <Icon name="cart.fill" size={13 * u} weight="bold" tintColor={colors.onPrimary} />
    </View>
  );
}

export function MiniShop({ w, h, u }: MiniSize) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const avatar = useAvatar();
  const cell = (w - 32 * u - 16 * u) / 3;
  const packs = [
    { key: 'shop.coinsSmall', coins: 1 },
    { key: 'shop.coinsMedium', coins: 2 },
    { key: 'shop.coinsLarge', coins: 3 },
  ] as const;
  return (
    <Sky w={w} h={h}>
      <Header u={u} w={w} title={t('shop.title')} />
      <Label u={u} top={112 * u}>
        {t('shop.coins')}
      </Label>
      <View style={[styles.row, { position: 'absolute', top: 134 * u, left: 16 * u, width: w - 32 * u, gap: 8 * u }]}>
        {packs.map((pack) => (
          <View key={pack.key} style={[styles.center, { width: cell, height: 150 * u, borderRadius: 18 * u, gap: 8 * u, backgroundColor: colors.surface }]}>
            <View style={styles.row}>
              {Array.from({ length: pack.coins }, (_, i) => (
                <View key={i} style={{ width: 26 * u, height: 26 * u, borderRadius: 16 * u, marginLeft: i ? -9 * u : 0, backgroundColor: colors.coin, borderWidth: 3 * u, borderColor: '#D99E0B' }} />
              ))}
            </View>
            <T size={10 * u} color={colors.text}>
              {t(pack.key)}
            </T>
            <Buy u={u} />
          </View>
        ))}
      </View>

      <Label u={u} top={300 * u}>
        {t('shop.specials')}
      </Label>
      <View style={[styles.row, { position: 'absolute', top: 322 * u, left: 16 * u, width: w - 32 * u, height: 132 * u, borderRadius: 20 * u, paddingHorizontal: 16 * u, gap: 14 * u, backgroundColor: colors.surface }]}>
        <Penguin character={avatar.character} costume={{ scarf: 'aurora' }} mood="excited" size={78 * u} interactive={false} />
        <View style={{ flex: 1, gap: 8 * u }}>
          <T size={18 * u} color={colors.text}>
            {t('shop.aurora')}
          </T>
          <Buy u={u} />
        </View>
        {/* Özel paket: altın halkayla vurgulanır. */}
        <Glow radius={20 * u} width={3 * u} />
      </View>
      <View style={[styles.row, { position: 'absolute', top: 464 * u, left: 16 * u, width: w - 32 * u, height: 110 * u, borderRadius: 20 * u, paddingHorizontal: 16 * u, gap: 14 * u, backgroundColor: colors.surface }]}>
        <View style={[styles.center, { width: 78 * u }]}>
          <Icon name="sparkles" size={40 * u} weight="bold" tintColor={colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 8 * u }}>
          <T size={18 * u} color={colors.text}>
            {t('shop.noAds')}
          </T>
          <Buy u={u} />
        </View>
      </View>

      <Label u={u} top={590 * u}>
        {t('shop.showcase')}
      </Label>
      <View style={[styles.row, { position: 'absolute', top: 612 * u, left: 16 * u, width: w - 32 * u, gap: 8 * u }]}>
        {(['monocle', 'hearts', 'goggles'] as const).map((glasses) => (
          <View key={glasses} style={[styles.center, { width: cell, height: 104 * u, borderRadius: 18 * u, backgroundColor: colors.surface }]}>
            <Penguin character={avatar.character} costume={{ glasses }} size={54 * u} interactive={false} />
          </View>
        ))}
      </View>
    </Sky>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
});
