/**
 * Tahtanın üstünde kısa süreli efektler (tuvalin dışında, dokunuş almaz):
 *
 *   TurnCue  — "çarpınca dön" kuralında penguen döndüğü anda başının üstünde
 *              beliren ↻ işareti: dönüşün saat yönünde olduğu görülsün.
 *   IceBurst — çatlak buz kırılınca saçılan buz parçaları ve su halkası:
 *              buzun gittiği, sesi kapalı oynayana da belli olsun.
 *
 *   SandPuff — penguen bataklık kuma saplanınca çevresinden kalkan kum.
 *   Gust     — rüzgâr karosu pengueni çevirince açılan halka.
 *
 * Her efekt kendi animasyonunu oynar ve biter; tahtadan kaldırılmasını Board
 * zamanlar (EFFECT_MS).
 */
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { Icon } from '@/components/ui/Icon';

/** Efektin tahtada kalma süresi (ms); animasyonlar bundan önce biter. */
export const EFFECT_MS = 1000;

export type BoardEffect =
  | { id: number; kind: 'turn'; x: number; y: number }
  | { id: number; kind: 'crack'; x: number; y: number }
  | { id: number; kind: 'sink'; x: number; y: number }
  | { id: number; kind: 'gust'; x: number; y: number };

/** Parçaların ve halkanın renkleri (tahta paletinden). */
export interface EffectTint {
  shard: string;
  shardAlt: string;
  shardEdge: string;
  wind: string;
}

const ICE_TINT: EffectTint = { shard: '#FFFFFF', shardAlt: '#CFE8FA', shardEdge: '#8FBFE3', wind: '#4FB6D9' };

/** Efektleri hücre koordinatlarından ekran konumuna yerleştirir. */
export function BoardEffects({
  effects,
  cell,
  left,
  top,
  tint = ICE_TINT,
}: {
  effects: readonly BoardEffect[];
  /** Renkler (verilmezse buz). */
  tint?: EffectTint;
  cell: number;
  /** Tahtanın sol üst köşesi (kenar payı dahil). */
  left: number;
  top: number;
}) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {effects.map((e) => {
        const cx = left + (e.x + 0.5) * cell;
        const cy = top + (e.y + 0.5) * cell;
        if (e.kind === 'turn') return <TurnCue key={e.id} cx={cx} cy={cy} cell={cell} />;
        if (e.kind === 'gust') return <Burst key={e.id} cx={cx} cy={cy} cell={cell} tint={tint} ring={tint.wind} shards={false} />;
        // Kuma saplanma: parçalar ayak hizasından, halkasız kalkar.
        if (e.kind === 'sink') return <Burst key={e.id} cx={cx} cy={cy + cell * 0.25} cell={cell} tint={tint} ring={null} />;
        return <Burst key={e.id} cx={cx} cy={cy} cell={cell} tint={tint} ring="#FFFFFF" />;
      })}
    </View>
  );
}

function TurnCue({ cx, cy, cell }: { cx: number; cy: number; cell: number }) {
  const size = Math.max(20, cell * 0.42);
  const pop = useSharedValue(0);
  const spin = useSharedValue(0);
  const fade = useSharedValue(1);
  useEffect(() => {
    pop.set(withSpring(1, { damping: 10, stiffness: 260 }));
    // Bir çeyrek tur saat yönünde: penguenin yaptığı dönüşün aynısı.
    spin.set(withTiming(90, { duration: 420, easing: Easing.out(Easing.cubic) }));
    fade.set(withDelay(620, withTiming(0, { duration: 260 })));
  }, [pop, spin, fade]);
  const style = useAnimatedStyle(() => ({
    opacity: fade.get(),
    transform: [{ scale: pop.get() }, { rotate: `${spin.get()}deg` }],
  }));
  return (
    <Animated.View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          // Penguenin başının sağ üstünde: penguenin yüzünü kapatmaz.
          left: cx + cell * 0.12,
          top: cy - cell * 0.62,
        },
        style,
      ]}
    >
      <Icon name="arrow.clockwise" size={size * 0.68} weight="heavy" tintColor="#1B2A4A" />
    </Animated.View>
  );
}

/** Parçaların açıları (derece): tam bir halka değil, biraz düzensiz. */
const SHARDS = [-80, -25, 20, 70, 130, 190, 245];

function Burst({
  cx,
  cy,
  cell,
  tint,
  ring: ringColor,
  shards = true,
}: {
  cx: number;
  cy: number;
  cell: number;
  tint: EffectTint;
  /** Halkanın rengi; null ise halka yok. */
  ring: string | null;
  shards?: boolean;
}) {
  const t = useSharedValue(0);
  const ring = useSharedValue(0);
  useEffect(() => {
    t.set(withTiming(1, { duration: 520, easing: Easing.out(Easing.quad) }));
    ring.set(withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) }));
  }, [t, ring]);
  const ringSize = cell * 0.9;
  const ringStyle = useAnimatedStyle(() => ({
    opacity: 0.85 * (1 - ring.get()),
    transform: [{ scale: 0.35 + ring.get() * 0.85 }],
  }));
  return (
    <>
      {ringColor && (
        <Animated.View
          style={[
            styles.ring,
            {
              width: ringSize,
              height: ringSize,
              borderRadius: ringSize / 2,
              left: cx - ringSize / 2,
              top: cy - ringSize / 2,
              borderColor: ringColor,
            },
            ringStyle,
          ]}
        />
      )}
      {shards &&
        SHARDS.map((angle, i) => (
          <Shard key={i} t={t} cx={cx} cy={cy} cell={cell} angle={angle} big={i % 2 === 0} tint={tint} />
        ))}
    </>
  );
}

function Shard({
  t,
  cx,
  cy,
  cell,
  angle,
  big,
  tint,
}: {
  tint: EffectTint;
  t: SharedValue<number>;
  cx: number;
  cy: number;
  cell: number;
  angle: number;
  big: boolean;
}) {
  const size = cell * (big ? 0.2 : 0.14);
  const reach = cell * (big ? 0.55 : 0.7);
  const rad = (angle * Math.PI) / 180;
  const style = useAnimatedStyle(() => {
    const p = t.get();
    return {
      opacity: 1 - p,
      transform: [
        { translateX: Math.cos(rad) * reach * p },
        // Parçalar biraz yukarı fırlayıp düşer.
        { translateY: Math.sin(rad) * reach * p + cell * 0.25 * p * p },
        { rotate: `${angle + p * 160}deg` },
        { scale: 1 - p * 0.4 },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        styles.shard,
        {
          width: size,
          height: size * 0.7,
          left: cx - size / 2,
          top: cy - size * 0.35,
          backgroundColor: big ? tint.shard : tint.shardAlt,
          borderColor: tint.shardEdge,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#1B2A4A',
  },
  ring: {
    position: 'absolute',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  shard: {
    position: 'absolute',
    borderRadius: 2,
    borderWidth: 1,
    borderColor: '#8FBFE3',
  },
});
