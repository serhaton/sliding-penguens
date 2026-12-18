/**
 * Dünya haritası: okyanusun ortasında Antarktika kıtası ve üstünde, güney
 * kıyısından kuzeye doğru kıvrılan bölüm yolu.
 *
 * - Kıta episode'lara bölünmüştür: her episode yatay bir kuşak. Bölümleri hazır
 *   olan episode'da numaralı düğümler vardır (bitenlerde yıldızlar, sıradakinde
 *   bekleyen penguen, ötesinde kilit). Henüz hazır olmayan episode'lar soluk bir
 *   yol ve kilitli bir tabelayla görünür: oyuncu devamının geleceğini bilir.
 * - Harita önce uzaktan, kıtanın tamamıyla açılır (üç episode ve penguenin yeri
 *   tek bakışta görünür), sonra kalınan bölüme yakınlaşır. Kaydırma, iki
 *   parmakla yakınlaştırma ve "kaldığım yere dön" düğmesi MapViewport'tadır.
 *
 * Geometri saf fonksiyondadır (layout.ts); bu bileşen yalnızca çizer.
 */
import {
  Canvas,
  DashPathEffect,
  Group,
  Line,
  Oval,
  Path,
  Rect,
  rect,
  rrect,
  Skia,
  vec,
} from '@shopify/react-native-skia';
import { Icon } from '@/components/ui/Icon';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Penguin } from '@/components/penguin';
import type { Costume } from '@/components/penguin/types';
import { AppText, PressableScale } from '@/components/ui';
import type { CharacterId } from '@/data/characters';
import { levelSections } from '@/data/levels';
import { firstLevelNumber, getContinent, type Continent, type ContinentId } from '@/data/continents';
import type { PenguinColor } from '@/engine';
import type { Progress } from '@/game/progress';
import { useTranslation, type TranslationKey } from '@/i18n';
import { haptics } from '@/services/haptics';
import { fonts, penguinColors, radii, s, shadows, spacing, ui, useTheme } from '@/theme';

import { ANTARCTICA, coastline, DESERT_LAND, mapLayout, type MapLayout, type MapPoint } from './layout';
import { KeepReadable, MapViewport, type MapCameraTransform } from './MapViewport';

/**
 * Kıtanın kenarı ve çevresindeki okyanus payı (pt). Pay geniştir: harita kıyının
 * ötesine rahatça kaydırılabilsin, kenardaki düğümler ekranın ortasına gelebilsin.
 */
export const CONTINENT = 1800;
const OCEAN = 300;
const CONTENT = CONTINENT + OCEAN * 2;

const NODE = 60;
const CURRENT_NODE = 72;
const DOT = 10;
/** Bölümü henüz hazır olmayan düğümün boyu. */
const GHOST = 18;
/** Sıradaki düğümde bekleyen penguenin boyu. */
const PENGUIN = s(56);

interface MapNode {
  id: string;
  number: number;
  color: PenguinColor;
  /** Bölgenin ilk bölümüyse bölge adı. */
  sectionTitleKey?: TranslationKey;
}

/** Bir kıtanın haritası: kıyı çizgisi, düğümleri ve yerleşimi. */
export interface MapWorld {
  continent: Continent;
  shape: readonly MapPoint[];
  /** Hazır bölümler, yol sırasıyla. Her bölge (A, B, C) kendi rengini ve adını taşır. */
  nodes: readonly MapNode[];
  layout: MapLayout;
  /** Kıtanın ilk bölümünden önceki bölüm sayısı (bölüm numarası − 1 − offset = düğüm sırası). */
  offset: number;
}

const SHAPES: Record<ContinentId, readonly MapPoint[]> = { antarctica: ANTARCTICA, desert: DESERT_LAND };

function buildWorld(continent: Continent): MapWorld {
  const worlds = new Set(continent.episodes.map((episode) => episode.id));
  const nodes = levelSections
    .filter((section) => worlds.has(section.episode))
    .flatMap((section) =>
      section.levels.map((level, i) => ({
        id: level.id,
        number: section.first + i,
        color: section.color,
        sectionTitleKey: i === 0 ? section.titleKey : undefined,
      })),
    );
  const shape = SHAPES[continent.id];
  return {
    continent,
    shape,
    nodes,
    layout: mapLayout(
      continent.episodes.map((episode) => episode.levelCount),
      CONTINENT,
      shape,
    ),
    offset: firstLevelNumber(continent) - 1,
  };
}

/** Kıtaların haritaları: modül yüklenirken bir kez kurulur. */
const WORLDS: Record<ContinentId, MapWorld> = {
  antarctica: buildWorld(getContinent('antarctica')),
  desert: buildWorld(getContinent('desert')),
};

export function mapWorld(id: ContinentId): MapWorld {
  return WORLDS[id];
}

/** Antarktika'nın düğümleri ve yerleşimi (tanıtımdaki küçük harita bunları kullanır). */
export const MAP_NODES: readonly MapNode[] = mapWorld('antarctica').nodes;
export const LAYOUT = mapWorld('antarctica').layout;

/** Kıyı çizgisinden yumuşak, kapalı bir yol: köşeler ara noktalardan geçen eğrilerle yuvarlanır. */
export function continentPath(shape: readonly MapPoint[] = ANTARCTICA) {
  const points = coastline(CONTINENT, shape);
  const mid = (i: number) => {
    const a = points[i % points.length]!;
    const b = points[(i + 1) % points.length]!;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  const start = mid(points.length - 1);
  const builder = Skia.PathBuilder.Make().moveTo(start.x, start.y);
  points.forEach((p, i) => {
    const next = mid(i);
    builder.quadTo(p.x, p.y, next.x, next.y);
  });
  return builder.close().detach();
}

/** Çöldeki kum tepeleri (süs): kıtanın içine serpilmiş küçük yaylar. Konum kıta kenarının oranı. */
const DUNES = [
  [0.2, 0.2], [0.44, 0.16], [0.7, 0.2], [0.84, 0.34], [0.3, 0.38], [0.58, 0.36], [0.16, 0.52],
  [0.42, 0.56], [0.72, 0.54], [0.26, 0.68], [0.56, 0.7], [0.5, 0.84], [0.66, 0.8],
] as const;

function dunesPath() {
  const builder = Skia.PathBuilder.Make();
  for (const [fx, fy] of DUNES) {
    const x = fx * CONTINENT;
    const y = fy * CONTINENT;
    builder.moveTo(x - 60, y).quadTo(x - 20, y - 46, x + 14, y - 8).quadTo(x + 40, y - 30, x + 70, y);
  }
  return builder.detach();
}

/** Okyanustaki buz parçaları (çölde kum adacıkları; süs). Konum kıta kenarının oranı, boyut pt. */
const FLOES = [
  { x: 0.01, y: 0.2, w: 110, h: 40 },
  { x: 0.3, y: 0.06, w: 90, h: 32 },
  { x: 0.86, y: 0.09, w: 130, h: 46 },
  { x: 0.93, y: 0.03, w: 70, h: 26 },
  { x: 0.41, y: 0.86, w: 80, h: 30 },
  { x: 0.02, y: 0.84, w: 140, h: 50 },
  { x: 0.88, y: 0.9, w: 120, h: 42 },
] as const;

export interface WorldMapProps {
  /** Gösterilen kıta (verilmezse Antarktika). */
  continent?: ContinentId;
  progress: Progress;
  /** Sıradaki düğümde bekleyen penguen. */
  character?: CharacterId;
  /** O penguenin kostümü (oyuncunun gardıroptan seçtiği). */
  costume?: Costume;
  onOpenLevel: (levelId: string) => void;
  /** Yalnızca geliştirme: açılışta yakınlaşma; kıtanın tamamı görünür kalsın. */
  stayFar?: boolean;
}

export function WorldMap({ continent = 'antarctica', ...props }: WorldMapProps) {
  // Harita verisi içteki bileşene özellik olarak geçer: orada değişmez sayılır.
  return <WorldMapView world={mapWorld(continent)} {...props} />;
}

function WorldMapView({
  world,
  progress,
  character = 'piti',
  costume,
  onOpenLevel,
  stayFar = false,
}: Omit<WorldMapProps, 'continent'> & { world: MapWorld }) {
  const { t } = useTranslation();
  const { colors, isNight, biome } = useTheme();
  const { nodes: MAP_NODES, layout: LAYOUT } = world;
  const EPISODES = world.continent.episodes;
  const land = useMemo(() => continentPath(world.shape), [world.shape]);
  const dunes = useMemo(() => (biome === 'desert' ? dunesPath() : null), [biome]);

  // Oyuncunun bu kıtadaki yeri: eksi → henüz gelmedi, düğüm sayısından büyük → kıtayı bitirdi.
  const currentIndex = progress.currentNumber - 1 - world.offset;
  const playerHere = currentIndex >= 0 && currentIndex < MAP_NODES.length;
  const here = LAYOUT.nodes[Math.max(0, Math.min(currentIndex, LAYOUT.nodes.length - 1))]!;

  // Bitirilmiş ama 3 yıldızı eksik bölümler, yol sırasıyla: haritadaki yıldız
  // düğmesi sırayla bunlara uçar, varılan düğüm halkayla işaretlenir.
  const missing = MAP_NODES.map((node, i) => ({ node, i })).filter(
    ({ node }) => progress.statusOf(node.id) === 'done' && progress.starsOf(node.id) < 3,
  );
  const missingKey = missing.map(({ node }) => node.id).join();
  // Liste her çizimde yeniden kurulur; duraklar kimliklerden türetilir ki içerik
  // değişmedikçe aynı dizi kalsın.
  const stops = useMemo(
    () =>
      (missingKey ? missingKey.split(',') : []).map((id) => {
        const point = LAYOUT.nodes[MAP_NODES.findIndex((node) => node.id === id)]!;
        return { x: OCEAN + point.x, y: OCEAN + point.y };
      }),
    [missingKey, MAP_NODES, LAYOUT],
  );
  const [spotId, setSpotId] = useState<string | null>(null);
  const onStop = useCallback(
    (index: number) => setSpotId(missingKey.split(',')[index] ?? null),
    [missingKey],
  );

  /**
   * Kıta: sığ kıyı suyu, kar, episode kuşakları. Pencere boyutunda sabit bir
   * tuvalde çizilir; kaydırma ve yakınlaştırma tuvalin içinde uygulanır.
   * (Ölçeklenen görünümün içindeki Skia tuvali gerçek cihazda çizilmiyordu.)
   */
  const backdrop = (camera: MapCameraTransform, size: { width: number; height: number }) => (
    <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Pencerenin yuvarlak köşeleri: tuval kendi kendini kırpar. */}
      <Group clip={rrect(rect(0, 0, size.width, size.height), radii.lg, radii.lg)}>
        <Group transform={camera}>
          <Group transform={[{ translateX: OCEAN }, { translateY: OCEAN }]}>
            {FLOES.map((f, i) => (
              <Oval
                key={i}
                x={f.x * CONTINENT}
                y={f.y * CONTINENT}
                width={f.w}
                height={f.h}
                color={colors.land}
                opacity={0.55}
              />
            ))}
            <Path path={land} color={colors.seaShallow} style="stroke" strokeWidth={56} strokeJoin="round" />
            <Path path={land} color={colors.land} />
            <Group clip={land}>
              {dunes && (
                <Path path={dunes} color={colors.hillNear} style="stroke" strokeWidth={10} strokeCap="round" opacity={0.45} />
              )}
              {EPISODES.map((episode, w) => {
                const band = LAYOUT.episodes[w]!;
                return (
                  <Rect
                    key={episode.id}
                    x={0}
                    y={band.top}
                    width={CONTINENT}
                    height={band.bottom - band.top}
                    color={penguinColors[episode.color].main}
                    opacity={isNight ? 0.16 : 0.1}
                  />
                );
              })}
              {/* Episode sınırları: kesikli çizgi */}
              {LAYOUT.episodes.slice(1).map((band, w) => (
                <Line
                  key={w}
                  p1={vec(0, band.bottom)}
                  p2={vec(CONTINENT, band.bottom)}
                  color={colors.textMuted}
                  opacity={0.45}
                  strokeWidth={4}
                  strokeCap="round"
                >
                  <DashPathEffect intervals={[14, 16]} />
                </Line>
              ))}
            </Group>
          </Group>
        </Group>
      </Group>
    </Canvas>
  );

  return (
    <MapViewport
      contentSize={CONTENT}
      // Uzak görünümde kıtanın çevresinde ince bir okyanus şeridi kalır.
      inset={OCEAN - 50}
      focus={{ x: OCEAN + here.x, y: OCEAN + here.y }}
      focusLabel={t('map.focus')}
      overviewLabel={t('map.overview')}
      stops={stops}
      stopsLabel={t('map.missingStars')}
      onStop={onStop}
      stayFar={stayFar}
      backdrop={backdrop}
      // Sıradaki düğümde bekleyen penguen: harita küçülse de aynı boyda kalır.
      // Oyuncu başka bir kıtadaysa burada penguen beklemez.
      pin={playerHere ? <Penguin character={character} costume={costume} size={PENGUIN} interactive={false} /> : undefined}
      pinSize={PENGUIN}
      // Penguenin ayakları düğümün üst kenarına basar.
      pinLift={CURRENT_NODE / 2 - 6}
    >
      {/* Ayak izleri */}
      {LAYOUT.trail.map((dots, i) => {
        const node = MAP_NODES[i];
        const walked = i < currentIndex;
        return dots.map((dot, d) => (
          <View
            key={`${i}-${d}`}
            style={[
              styles.dot,
              {
                left: OCEAN + dot.x - DOT / 2,
                top: OCEAN + dot.y - DOT / 2,
                backgroundColor: walked && node ? penguinColors[node.color].main : colors.textMuted,
                opacity: walked ? 1 : 0.35,
              },
            ]}
          />
        ));
      })}

      {/* Bölümü henüz hazır olmayan düğümler: soluk yol */}
      {LAYOUT.nodes.slice(MAP_NODES.length).map((point, i) => (
        <View
          key={`g${i}`}
          style={[
            styles.ghost,
            {
              left: OCEAN + point.x - GHOST / 2,
              top: OCEAN + point.y - GHOST / 2,
              backgroundColor: colors.textMuted,
            },
          ]}
        />
      ))}

      {/* Düğümler */}
      {MAP_NODES.map((node, i) => {
        const point = LAYOUT.nodes[i]!;
        const status = progress.statusOf(node.id);
        const stars = progress.starsOf(node.id);
        const tone = penguinColors[node.color];
        const size = status === 'current' ? CURRENT_NODE : NODE;
        const locked = status === 'locked';
        const label = locked
          ? `${t('level.title', { n: node.number })}, ${t('map.locked')}`
          : `${t('level.title', { n: node.number })}, ${stars} / 3`;

        return (
          <View
            key={node.id}
            style={[
              styles.node,
              {
                left: OCEAN + point.x - size / 2,
                top: OCEAN + point.y - size / 2,
                width: size,
              },
              // Bekleyen penguen komşu düğümlerin arkasında kalmasın.
              status === 'current' && styles.front,
            ]}
          >
            <PressableScale
              accessibilityLabel={label}
              accessibilityState={{ disabled: locked }}
              // Kilitli düğüm basılabilir kalır: "henüz değil" titreşimi verir.
              haptic={!locked}
              onPress={() => (locked ? haptics.nope() : onOpenLevel(node.id))}
            >
              <View
                style={[
                  styles.circle,
                  shadows.soft(colors.shadow),
                  { width: size, height: size },
                  status === 'done' && {
                    backgroundColor: tone.main,
                    borderColor: tone.dark,
                  },
                  status === 'current' && {
                    backgroundColor: colors.surface,
                    borderColor: tone.main,
                  },
                  locked && {
                    backgroundColor: colors.surfaceSunken,
                    borderColor: colors.surface,
                  },
                  // Yıldız düğmesiyle gelinen bölüm: altın halka.
                  node.id === spotId && { borderColor: colors.coin, borderWidth: 6 },
                ]}
              >
                {locked ? (
                  <Icon name="lock.fill" size={20} weight="bold" tintColor={colors.textMuted} />
                ) : (
                  <AppText variant="heading" color={status === 'done' ? colors.onPrimary : tone.dark}>
                    {node.number}
                  </AppText>
                )}
              </View>
            </PressableScale>

            {status === 'done' && (
              <View style={styles.stars} pointerEvents="none">
                {[1, 2, 3].map((n) => (
                  <Icon
                    key={n}
                    name="star.fill"
                    size={14}
                    tintColor={n <= stars ? colors.coin : colors.surfaceSunken}
                  />
                ))}
              </View>
            )}
          </View>
        );
      })}

      {/* Bölge adları (her maceranın A, B, C bölgeleri) */}
      {MAP_NODES.map((node, i) => {
        if (!node.sectionTitleKey) return null;
        const point = LAYOUT.nodes[i]!;
        // Düğümün üstünde durur; penguen o düğümde bekliyorsa altına iner.
        const dy = i === currentIndex && !progress.allDone ? 46 : -66;
        return (
          <View
            key={`s${node.id}`}
            pointerEvents="none"
            style={[
              styles.label,
              {
                left: OCEAN + point.x - LABEL_WIDTH / 2,
                top: OCEAN + point.y + dy,
              },
            ]}
          >
            <View style={[styles.sectionPill, { backgroundColor: penguinColors[node.color].main }]}>
              <AppText variant="caption" color={colors.onPrimary} style={styles.sectionText}>
                {t(node.sectionTitleKey)}
              </AppText>
            </View>
          </View>
        );
      })}

      {/* Episode tabelaları: hazır olmayan episode'lar kilitli ve "çok yakında" */}
      {EPISODES.map((episode, w) => {
        const ready = MAP_NODES.length > LAYOUT.episodeOf.indexOf(w);
        if (ready) return null;
        const center = LAYOUT.episodes[w]!.center;
        return (
          <KeepReadable
            minVisible={0.6 * ui}
            key={`w${episode.id}`}
            accessible
            accessibilityLabel={`${t('map.episode', { n: episode.id })}, ${t(episode.titleKey)}, ${t('soon.title')}`}
            style={[
              styles.label,
              {
                left: OCEAN + center.x - LABEL_WIDTH / 2,
                top: OCEAN + center.y - 58,
              },
            ]}
          >
            <View style={[styles.sign, shadows.lifted(colors.shadow), { backgroundColor: colors.surface }]}>
              <View style={[styles.signLock, { backgroundColor: penguinColors[episode.color].main }]}>
                <Icon name="lock.fill" size={18} weight="bold" tintColor={colors.onPrimary} />
              </View>
              <AppText variant="caption" muted>
                {t('map.episode', { n: episode.id })}
              </AppText>
              <AppText variant="heading" center>
                {t(episode.titleKey)}
              </AppText>
              <AppText variant="caption" muted>
                {t('soon.title')}
              </AppText>
            </View>
          </KeepReadable>
        );
      })}
    </MapViewport>
  );
}

/** Etiketlerin ortalandığı kutunun genişliği. */
const LABEL_WIDTH = 260;

const styles = StyleSheet.create({
  dot: { position: 'absolute', width: DOT, height: DOT, borderRadius: DOT / 2 },
  ghost: {
    position: 'absolute',
    width: GHOST,
    height: GHOST,
    borderRadius: GHOST / 2,
    opacity: 0.3,
  },
  node: { position: 'absolute', alignItems: 'center' },
  front: { zIndex: 1 },
  circle: {
    borderRadius: radii.pill,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stars: { flexDirection: 'row', gap: 1, marginTop: spacing.xs },
  label: { position: 'absolute', width: LABEL_WIDTH, alignItems: 'center' },
  sectionPill: {
    paddingHorizontal: spacing.sm + spacing.xs,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  sectionText: { fontFamily: fonts.extraBold },
  sign: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm + spacing.xs,
    borderRadius: radii.md,
  },
  signLock: {
    position: 'absolute',
    top: -18,
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
