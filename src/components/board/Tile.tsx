/**
 * Zemin karosu. Tuval içinde kullanılır.
 *
 *   buz / kum, çatlak, su (çölde vaha), bataklık kum, rüzgâr karosu
 *
 * Kaya da zemin tipidir ama zeminin üstünde duran bir nesne gibi çizilir
 * (bkz. RockSprite); altına düz karo konur. Renkler görünümden (buz / çöl) gelir.
 */
import { Circle, Group, Line, Oval, Path, RoundedRect, Skia, vec } from '@shopify/react-native-skia';
import { Platform } from 'react-native';
import { memo } from 'react';
import { useDerivedValue } from 'react-native-reanimated';

import { WIND_DIRS } from '@/engine/grid';
import type { CellType, Direction } from '@/engine/types';
import type { Biome } from '@/theme/biome';

import { boardPalette, DESERT_LIFE, type BoardPalette } from './palette';
import { useSceneClock } from '@/components/sceneClock';
import { useLightGraphics } from '@/services/graphics';

/** Yavaş süs animasyonları Android'de saniyede ~30 kez çizilir. */
const DECOR_FRAME_MS = Platform.OS === 'android' ? 32 : 0;

export interface TileProps {
  x: number;
  y: number;
  size: number;
  type: CellType;
  /** Dama deseni için: komşu karolardan bir ton farklı. */
  alt?: boolean;
  /** Görünüm: buz (varsayılan) ya da çöl. */
  biome?: Biome;
}

/** Tahta her hamlede yeniden çizilir; değişmeyen parçalar yeniden kurulmaz. */
export const Tile = memo(function Tile({ x, y, size, type, alt = false, biome = 'ice' }: TileProps) {
  const placement = [{ translateX: x }, { translateY: y }, { scale: size / 100 }];
  const c = boardPalette(biome);
  const wind = WIND_DIRS[type];
  return (
    <Group transform={placement}>
      {type === 'water' ? (
        biome === 'desert' ? <Oasis c={c} alt={alt} /> : <Water c={c} />
      ) : type === 'quicksand' ? (
        <Quicksand c={c} />
      ) : (
        <Ground c={c} alt={alt} cracked={type === 'cracked'} desert={biome === 'desert'} />
      )}
      {wind && <Wind c={c} dir={wind} />}
    </Group>
  );
});

const path = () => Skia.PathBuilder.Make();

const CRACK = path()
  .moveTo(18, 30).lineTo(38, 42).lineTo(34, 58).lineTo(54, 62).lineTo(70, 82)
  .moveTo(38, 42).lineTo(56, 30).lineTo(74, 34)
  .moveTo(54, 62).lineTo(74, 56).lineTo(84, 64)
  .moveTo(34, 58).lineTo(20, 70)
  .detach();

/** Kumdaki rüzgâr izleri: iki kısa dalga. */
const RIPPLES = path()
  .moveTo(16, 30).quadTo(23, 24, 30, 30).quadTo(37, 36, 44, 30)
  .moveTo(54, 72).quadTo(61, 66, 68, 72).quadTo(75, 78, 82, 72)
  .detach();

function Ground({ c, alt, cracked, desert }: { c: BoardPalette; alt: boolean; cracked: boolean; desert: boolean }) {
  return (
    <>
      <RoundedRect x={3} y={3} width={94} height={94} r={16} color={cracked ? c.crackedTint : alt ? c.iceAlt : c.ice} />
      {desert ? (
        // Kum: ince dalga izleri.
        <Path path={RIPPLES} color={c.iceShine} style="stroke" strokeWidth={3.4} strokeCap="round" opacity={cracked ? 0.4 : 0.8} />
      ) : (
        // Buz: sol üstte iki eğik parıltı çizgisi.
        <Group opacity={cracked ? 0.45 : 0.75}>
          <Line p1={vec(16, 30)} p2={vec(30, 16)} color={c.iceShine} strokeWidth={5} strokeCap="round" />
          <Line p1={vec(18, 44)} p2={vec(24, 38)} color={c.iceShine} strokeWidth={4} strokeCap="round" />
        </Group>
      )}
      {cracked && (
        <Path path={CRACK} color={c.crack} style="stroke" strokeWidth={2.6} strokeCap="round" strokeJoin="round" />
      )}
    </>
  );
}

const wave = (y: number, x0: number) =>
  path().moveTo(x0, y).quadTo(x0 + 7, y - 6, x0 + 14, y).quadTo(x0 + 21, y + 6, x0 + 28, y).detach();
const WAVES = [wave(36, 20), wave(62, 46)];
const POND_WAVES = [wave(46, 26), wave(62, 44)];

/** Dalgaların ağır ağır sağa sola salınması (hafif grafik modunda durur). */
function useDrift() {
  const light = useLightGraphics();
  const clock = useSceneClock(DECOR_FRAME_MS, !light);
  const drift = useDerivedValue(() => [{ translateX: Math.sin(clock.value / 1400) * 6 }]);
  const driftBack = useDerivedValue(() => [{ translateX: -Math.sin(clock.value / 1400) * 6 }]);
  return { clock, drift, driftBack };
}

function Water({ c }: { c: BoardPalette }) {
  const { drift, driftBack } = useDrift();
  return (
    <>
      <RoundedRect x={3} y={3} width={94} height={94} r={16} color={c.waterDeep} />
      <RoundedRect x={7} y={7} width={86} height={86} r={13} color={c.water} />
      <Group transform={drift}>
        <Path path={WAVES[0]!} color={c.waterWave} style="stroke" strokeWidth={3.4} strokeCap="round" />
      </Group>
      <Group transform={driftBack}>
        <Path path={WAVES[1]!} color={c.waterWave} style="stroke" strokeWidth={3.4} strokeCap="round" />
      </Group>
    </>
  );
}

const POND = path().addOval({ x: 13, y: 26, width: 74, height: 56 }).detach();
const PALM_LEAVES = path()
  .moveTo(76, 24).quadTo(66, 12, 54, 18)
  .moveTo(76, 24).quadTo(70, 8, 80, 4)
  .moveTo(76, 24).quadTo(88, 10, 97, 18)
  .moveTo(76, 24).quadTo(90, 24, 95, 34)
  .moveTo(76, 24).quadTo(64, 24, 60, 34)
  .detach();

/** Vaha: kumun ortasında çimenle çevrili gölet ve küçük bir palmiye. */
function Oasis({ c, alt }: { c: BoardPalette; alt: boolean }) {
  const { drift, driftBack } = useDrift();
  return (
    <>
      <RoundedRect x={3} y={3} width={94} height={94} r={16} color={alt ? c.iceAlt : c.ice} />
      <Oval x={8} y={21} width={84} height={66} color={c.shore} />
      <Oval x={13} y={26} width={74} height={56} color={c.waterDeep} />
      <Oval x={16} y={28} width={68} height={49} color={c.water} />
      <Group clip={POND}>
        <Group transform={drift}>
          <Path path={POND_WAVES[0]!} color={c.waterWave} style="stroke" strokeWidth={3.2} strokeCap="round" />
        </Group>
        <Group transform={driftBack}>
          <Path path={POND_WAVES[1]!} color={c.waterWave} style="stroke" strokeWidth={3.2} strokeCap="round" />
        </Group>
      </Group>
      {/* Palmiye: göletin sağ üst kıyısında */}
      <Line p1={vec(74, 46)} p2={vec(76, 24)} color={DESERT_LIFE.palmTrunk} strokeWidth={4.4} strokeCap="round" />
      <Path path={PALM_LEAVES} color={DESERT_LIFE.palm} style="stroke" strokeWidth={4.2} strokeCap="round" />
    </>
  );
}

/** Bataklık kumun girdabı: merkeze doğru sarılan iki kol. */
const SWIRL = (() => {
  const builder = path();
  for (const offset of [0, Math.PI]) {
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      const angle = offset + t * Math.PI * 2.2;
      const r = 34 - t * 27;
      const px = 50 + Math.cos(angle) * r;
      const py = 50 + Math.sin(angle) * r * 0.86;
      if (i === 0) builder.moveTo(px, py);
      else builder.lineTo(px, py);
    }
  }
  return builder.detach();
})();

function Quicksand({ c }: { c: BoardPalette }) {
  // Girdap ağır ağır döner: buranın "çeken" bir yer olduğu görülsün.
  const light = useLightGraphics();
  const clock = useSceneClock(DECOR_FRAME_MS, !light);
  const spin = useDerivedValue(() => [{ rotate: (clock.value / 5200) % (Math.PI * 2) }]);
  return (
    <>
      <RoundedRect x={3} y={3} width={94} height={94} r={16} color={c.quicksand} />
      <Group transform={spin} origin={vec(50, 50)}>
        <Path path={SWIRL} color={c.quicksandSwirl} style="stroke" strokeWidth={4.6} strokeCap="round" strokeJoin="round" />
      </Group>
      <Circle cx={50} cy={50} r={6.5} color={c.quicksandSwirl} />
    </>
  );
}

/** Yukarı bakan ok (karonun ortasında); yöne göre döndürülür. */
const ARROW = path()
  .moveTo(50, 17).lineTo(77, 48).lineTo(61, 48).lineTo(61, 82).lineTo(39, 82).lineTo(39, 48).lineTo(23, 48)
  .close().detach();
/** Okun içinde akan rüzgâr çizgileri. */
const STREAKS = path().moveTo(45, 76).lineTo(45, 56).moveTo(55, 70).lineTo(55, 44).detach();
const ARROW_TURN: Record<Direction, number> = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 };

function Wind({ c, dir }: { c: BoardPalette; dir: Direction }) {
  const light = useLightGraphics();
  const clock = useSceneClock(DECOR_FRAME_MS, !light);
  // Çizgiler ok yönünde akar ve solup yeniden belirir.
  const flow = useDerivedValue(() => [{ translateY: -(((clock.value / 900) % 1) * 14) }]);
  const fade = useDerivedValue(() => Math.sin(((clock.value / 900) % 1) * Math.PI) * 0.9);
  return (
    <Group transform={[{ rotate: ARROW_TURN[dir] }]} origin={vec(50, 50)}>
      <Path path={ARROW} color={c.windEdge} style="stroke" strokeWidth={7} strokeJoin="round" opacity={0.9} />
      <Path path={ARROW} color={c.wind} opacity={0.92} />
      <Group clip={ARROW}>
        <Group transform={flow} opacity={fade}>
          <Path path={STREAKS} color={c.windEdge} style="stroke" strokeWidth={4} strokeCap="round" />
        </Group>
      </Group>
    </Group>
  );
}
