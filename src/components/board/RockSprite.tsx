/**
 * Kaya: zeminin üstünde duran sabit engel. Tuval içinde kullanılır.
 * Buzda tepesi karlı bir taş; çölde çoğunlukla kaktüs, arada bir kumtaşı.
 */
import { Circle, Group, Line, Oval, Path, RoundedRect, Skia, vec } from '@shopify/react-native-skia';
import { memo } from 'react';

import type { Biome } from '@/theme/biome';

import { boardPalette, DESERT_LIFE } from './palette';

const path = () => Skia.PathBuilder.Make();

const BODY = path()
  .moveTo(14, 82).cubicTo(6, 60, 20, 30, 42, 24).cubicTo(60, 18, 84, 34, 88, 60)
  .cubicTo(90, 74, 86, 82, 80, 84).lineTo(20, 84).close().detach();
// Sağ alttaki gölgeli yüz.
const SHADE = path()
  .moveTo(58, 84).cubicTo(66, 70, 70, 52, 62, 36).cubicTo(78, 40, 88, 52, 88, 62)
  .cubicTo(90, 74, 86, 82, 80, 84).close().detach();
const SNOW = path()
  .moveTo(22, 46).cubicTo(26, 30, 36, 24, 44, 23).cubicTo(58, 19, 72, 28, 78, 40)
  .quadTo(72, 46, 66, 40).quadTo(58, 48, 50, 40).quadTo(42, 50, 34, 42)
  .quadTo(28, 50, 22, 46).close().detach();
/** Kumtaşının katman çizgileri. */
const STRATA = path().moveTo(20, 62).quadTo(40, 56, 60, 62).moveTo(28, 46).quadTo(44, 40, 62, 44).detach();

export interface RockSpriteProps {
  x: number;
  y: number;
  size: number;
  biome?: Biome;
  /** Çölde çeşitlilik için: hücrenin sıra numarası (kaktüs mü kumtaşı mı). */
  variant?: number;
}

/** Tahta her hamlede yeniden çizilir; değişmeyen parçalar yeniden kurulmaz. */
export const RockSprite = memo(function RockSprite({ x, y, size, biome = 'ice', variant = 0 }: RockSpriteProps) {
  const c = boardPalette(biome);
  const placement = [{ translateX: x }, { translateY: y }, { scale: size / 100 }];

  if (biome === 'desert' && variant % 4 !== 3) {
    return (
      <Group transform={placement}>
        <Oval x={20} y={80} width={60} height={12} color={c.shadow} opacity={0.14} />
        {/* Kollar: önce yatay bağlantı, sonra yukarı kıvrım */}
        <RoundedRect x={22} y={52} width={24} height={12} r={6} color={DESERT_LIFE.cactusDark} />
        <RoundedRect x={22} y={36} width={12} height={28} r={6} color={DESERT_LIFE.cactus} />
        <RoundedRect x={54} y={42} width={24} height={12} r={6} color={DESERT_LIFE.cactusDark} />
        <RoundedRect x={66} y={26} width={12} height={28} r={6} color={DESERT_LIFE.cactus} />
        {/* Gövde */}
        <RoundedRect x={39} y={18} width={22} height={68} r={11} color={DESERT_LIFE.cactus} />
        <RoundedRect x={50} y={20} width={11} height={64} r={6} color={DESERT_LIFE.cactusDark} opacity={0.55} />
        <Line p1={vec(45, 28)} p2={vec(45, 76)} color={DESERT_LIFE.cactusLight} strokeWidth={2.2} strokeCap="round" opacity={0.8} />
        {/* Çiçek */}
        <Circle cx={50} cy={17} r={6.5} color={DESERT_LIFE.flower} />
        <Circle cx={50} cy={17} r={2.6} color={DESERT_LIFE.flowerCore} />
        {/* Dipteki kum yığını */}
        <Oval x={30} y={80} width={40} height={9} color={c.iceAlt} />
      </Group>
    );
  }

  return (
    <Group transform={placement}>
      <Oval x={12} y={78} width={78} height={12} color={c.shadow} opacity={0.14} />
      <Path path={BODY} color={c.rock} />
      <Path path={SHADE} color={c.rockDark} />
      <Oval x={24} y={54} width={14} height={8} color={c.rockLight} opacity={0.8} />
      {biome === 'desert' ? (
        <Path path={STRATA} color={c.rockLight} style="stroke" strokeWidth={2.4} strokeCap="round" opacity={0.7} />
      ) : (
        <Path path={SNOW} color={c.snow} />
      )}
    </Group>
  );
});
