/**
 * Yılan (çöl): tahtada her hamleden sonra bir hücre ilerleyen engel. Tuval
 * içinde çizilir. Yukarıdan görünür: kıvrık gövde, baktığı yönde baş ve dil.
 *
 * Konumunu `SnakeView` söyler; kayma, tahtanın yeniden çizilmesini beklemeden
 * `movers` kayıt defterinden başlatılır (bkz. BoardPenguin).
 * Bir sonraki hamlede gideceği yön başının önünde küçük bir okla gösterilir:
 * oyuncu yılanın nereye kıpırdayacağını bilmeden plan yapamaz.
 */
import { Circle, DashPathEffect, Group, Line, Oval, Path, Skia, vec } from '@shopify/react-native-skia';
import { memo, useCallback, useEffect, useMemo, useRef, type RefObject } from 'react';
import { Easing, useDerivedValue, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { useSceneClock } from '@/components/sceneClock';
import { DIR_VECTORS, type Direction } from '@/engine';
import { useLightGraphics } from '@/services/graphics';

import type { PenguinMover } from './BoardPenguin';
import { DESERT_LIFE } from './palette';

export interface SnakeView {
  x: number;
  y: number;
  /** Başının baktığı yön (son ilerlediği yön). */
  dir: Direction;
  moveMs: number;
}

export interface SnakeSpriteProps {
  id: string;
  movers: RefObject<Map<string, PenguinMover>>;
  view: SnakeView;
  cell: number;
  /** Bir sonraki hamlede ilerleyeceği yön; kıpırdayamayacaksa null. */
  next: Direction | null;
}

/** Sağa bakan yılan (100 birimlik karede): kuyruk solda, baş sağda. */
const BODY = Skia.PathBuilder.Make()
  .moveTo(12, 60).cubicTo(22, 34, 36, 86, 50, 58).cubicTo(57, 44, 64, 44, 72, 50)
  .detach();
const TONGUE = Skia.PathBuilder.Make().moveTo(90, 50).lineTo(96, 50).lineTo(100, 46).moveTo(96, 50).lineTo(100, 54).detach();
const TURN: Record<Direction, number> = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
const MOVE_EASING = Easing.inOut(Easing.quad);

export const SnakeSprite = memo(function SnakeSprite({ id, movers, view, cell, next }: SnakeSpriteProps) {
  const px = useSharedValue(view.x);
  const py = useSharedValue(view.y);
  /** Kıpırdarken kısa bir esneme. */
  const stretch = useSharedValue(0);
  const light = useLightGraphics();
  const clock = useSceneClock(64, !light);

  const target = useRef({ x: view.x, y: view.y });
  const moveTo = useCallback<PenguinMover>(
    (x, y, ms) => {
      if (target.current.x === x && target.current.y === y) return;
      target.current = { x, y };
      if (ms > 0) {
        px.set(withTiming(x, { duration: ms, easing: MOVE_EASING }));
        py.set(withTiming(y, { duration: ms, easing: MOVE_EASING }));
        stretch.set(withSequence(withTiming(1, { duration: ms / 2 }), withTiming(0, { duration: ms / 2 })));
      } else {
        px.set(x);
        py.set(y);
      }
    },
    [px, py, stretch],
  );

  useEffect(() => {
    const registry = movers.current;
    registry.set(id, moveTo);
    return () => {
      if (registry.get(id) === moveTo) registry.delete(id);
    };
  }, [id, movers, moveTo]);

  useEffect(() => {
    moveTo(view.x, view.y, view.moveMs);
  }, [view.x, view.y, view.moveMs, moveTo]);

  const transform = useDerivedValue(() => [
    { translateX: px.value * cell },
    { translateY: py.value * cell },
    { scale: cell / 100 },
  ]);
  const body = useDerivedValue(() => [{ rotate: TURN[view.dir] }, { scaleX: 1 + stretch.value * 0.12 }, { scaleY: 1 - stretch.value * 0.1 }]);
  // Dil arada bir çıkar.
  const tongue = useDerivedValue(() => ((clock.value / 1700) % 1 < 0.22 ? 1 : 0));

  // Sıradaki adımın oku: başın önünde, hücrenin kenarında.
  const arrow = useMemo(() => {
    if (!next) return null;
    const v = DIR_VECTORS[next];
    const tip = { x: 50 + v.x * 57, y: 50 + v.y * 57 };
    const base = { x: 50 + v.x * 43, y: 50 + v.y * 43 };
    const half = 11;
    return Skia.PathBuilder.Make()
      .moveTo(tip.x, tip.y)
      .lineTo(base.x - v.y * half, base.y + v.x * half)
      .lineTo(base.x + v.y * half, base.y - v.x * half)
      .close()
      .detach();
  }, [next]);

  return (
    <Group transform={transform}>
      <Oval x={12} y={66} width={76} height={18} color="#4A2A12" opacity={0.14} />
      <Group transform={body} origin={vec(50, 50)}>
        <Path path={BODY} color={DESERT_LIFE.snakeDark} style="stroke" strokeWidth={19} strokeCap="round" />
        <Path path={BODY} color={DESERT_LIFE.snake} style="stroke" strokeWidth={14} strokeCap="round" />
        {/* Sırt deseni */}
        <Path path={BODY} color={DESERT_LIFE.snakeBelly} style="stroke" strokeWidth={5} strokeCap="round" opacity={0.9}>
          <DashPathEffect intervals={[3, 11]} />
        </Path>
        <Group opacity={tongue}>
          <Path path={TONGUE} color={DESERT_LIFE.tongue} style="stroke" strokeWidth={2.6} strokeCap="round" strokeJoin="round" />
        </Group>
        {/* Baş */}
        <Oval x={64} y={37} width={28} height={26} color={DESERT_LIFE.snakeDark} />
        <Oval x={66} y={39} width={24} height={22} color={DESERT_LIFE.snake} />
        <Circle cx={80} cy={44} r={4.2} color="#FFFFFF" />
        <Circle cx={80} cy={56} r={4.2} color="#FFFFFF" />
        <Circle cx={81.2} cy={44} r={2} color="#1B2A4A" />
        <Circle cx={81.2} cy={56} r={2} color="#1B2A4A" />
        <Line p1={vec(68, 50)} p2={vec(72, 50)} color={DESERT_LIFE.snakeDark} strokeWidth={1.6} strokeCap="round" />
      </Group>
      {arrow && (
        <>
          <Path path={arrow} color="#FFFFFF" style="stroke" strokeWidth={6} strokeJoin="round" opacity={0.9} />
          <Path path={arrow} color={DESERT_LIFE.snakeDark} opacity={0.95} />
        </>
      )}
    </Group>
  );
});
