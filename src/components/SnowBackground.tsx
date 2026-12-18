/**
 * Bütün ekranların zemini: yumuşak gökyüzü geçişi, kutup ışığı, iki kar tepesi
 * ve yavaş düşen kar.
 *
 * Zemin (gökyüzü, ışıklar, tepeler) Skia ile BİR KEZ çizilir. Kar taneleri ise
 * tuvalin dışında, sistemin kendi animasyon motoruyla (native driver) hareket
 * eden küçük görünümlerdir: tam ekran tuvali her karede yeniden çizmek zayıf
 * telefonlarda tek başına ana iş parçacığının yarısından fazlasını yiyordu
 * (Galaxy A21'de %64; bkz. services/graphics.ts).
 *
 * Kar yalnızca ekran odaktayken düşer; hafif grafik modunda taneler sabit durur.
 *
 * Çölde aynı sahne kuma döner: tepeler sivri sırtlı kum tepeleri olur, gökte güneş
 * (gece ay) durur, taneler de düşmek yerine rüzgârla yana savrulan kum zerreleridir.
 */
import { Canvas, Circle, Group, LinearGradient, Path, RadialGradient, Rect, Skia, vec } from '@shopify/react-native-skia';
import { memo, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';

import { SceneFocus } from '@/components/sceneClock';
import { useLightGraphics } from '@/services/graphics';
import { useTheme } from '@/theme';

interface Flake {
  /** Yatay konum (0–1). */
  x: number;
  /** Başlangıç dikey konumu (0–1). */
  phase: number;
  /** Ekranı baştan sona geçme süresi (ms). */
  period: number;
  radius: number;
  /** Sağa sola salınım genliği (pt). */
  sway: number;
}

/** Tohumlu küçük rastgele üreteç: kar her açılışta aynı düzende, titreme yok. */
function makeFlakes(count: number, seed: number): Flake[] {
  let s = seed;
  const next = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  return Array.from({ length: count }, () => ({
    x: next(),
    phase: next(),
    period: 14000 + next() * 16000,
    radius: 2 + next() * 3,
    sway: 6 + next() * 14,
  }));
}

/** Salınım eğrisinin örnek noktaları: düşüş boyunca iki tam sağ-sol turu. */
const SWAY_STEPS = 16;
const SWAY_INPUT = Array.from({ length: SWAY_STEPS + 1 }, (_, i) => i / SWAY_STEPS);

export function SnowBackground({ flakeCount = 36 }: { flakeCount?: number }) {
  const { colors, isNight, biome } = useTheme();
  const desert = biome === 'desert';
  const { width, height } = useWindowDimensions();
  const focused = useContext(SceneFocus);
  const light = useLightGraphics();
  const flakes = useMemo(() => makeFlakes(flakeCount, 7), [flakeCount]);

  // Tepeler sabit; yalnızca ekran boyutu değişince yeniden kurulur.
  const { farHill, nearHill } = useMemo(() => {
    if (desert) {
      // Kum tepeleri: yumuşak yükselir, sırtta kırılıp rüzgâr altına dik iner.
      const farDune = Skia.PathBuilder.Make()
        .moveTo(0, height * 0.8)
        .quadTo(width * 0.2, height * 0.7, width * 0.38, height * 0.67)
        .quadTo(width * 0.5, height * 0.76, width * 0.62, height * 0.78)
        .quadTo(width * 0.8, height * 0.7, width * 0.9, height * 0.69)
        .quadTo(width * 0.96, height * 0.74, width, height * 0.76)
        .lineTo(width, height)
        .lineTo(0, height)
        .close()
        .detach();
      const nearDune = Skia.PathBuilder.Make()
        .moveTo(0, height * 0.86)
        .quadTo(width * 0.08, height * 0.9, width * 0.2, height * 0.91)
        .quadTo(width * 0.48, height * 0.86, width * 0.68, height * 0.82)
        .quadTo(width * 0.84, height * 0.9, width, height * 0.92)
        .lineTo(width, height)
        .lineTo(0, height)
        .close()
        .detach();
      return { farHill: farDune, nearHill: nearDune };
    }
    const far = Skia.PathBuilder.Make()
      .moveTo(0, height * 0.78)
      .quadTo(width * 0.3, height * 0.66, width * 0.62, height * 0.76)
      .quadTo(width * 0.85, height * 0.83, width, height * 0.74)
      .lineTo(width, height)
      .lineTo(0, height)
      .close()
      .detach();
    const near = Skia.PathBuilder.Make()
      .moveTo(0, height * 0.9)
      .quadTo(width * 0.25, height * 0.82, width * 0.55, height * 0.89)
      .quadTo(width * 0.8, height * 0.95, width, height * 0.86)
      .lineTo(width, height)
      .lineTo(0, height)
      .close()
      .detach();
    return { farHill: far, nearHill: near };
  }, [width, height, desert]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Canvas style={StyleSheet.absoluteFill}>
        <Rect x={0} y={0} width={width} height={height}>
          <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={[colors.bgTop, colors.bgBottom]} />
        </Rect>

        {/* Kutup ışığı: üstte çok hafif iki renk lekesi. */}
        <Group opacity={isNight ? 0.35 : 0.3}>
          <Circle cx={width * 0.15} cy={height * 0.1} r={width * 0.6}>
            <RadialGradient
              c={vec(width * 0.15, height * 0.1)}
              r={width * 0.6}
              colors={[colors.auroraGreen, `${colors.auroraGreen}00`]}
            />
          </Circle>
          <Circle cx={width * 0.9} cy={height * 0.22} r={width * 0.55}>
            <RadialGradient
              c={vec(width * 0.9, height * 0.22)}
              r={width * 0.55}
              colors={[colors.auroraPurple, `${colors.auroraPurple}00`]}
            />
          </Circle>
        </Group>

        {/* Çölün güneşi (gece: ay): sağ üstte küçük, düz bir daire. */}
        {desert && (
          <Circle
            cx={width * 0.8}
            cy={height * 0.16}
            r={width * 0.085}
            color={isNight ? colors.snow : '#FFF3C4'}
            opacity={isNight ? 0.85 : 0.9}
          />
        )}

        <Path path={farHill} color={colors.hillFar} />
        <Path path={nearHill} color={colors.hillNear} />
      </Canvas>

      {flakes.map((flake, i) => (
        <SnowFlake
          key={i}
          flake={flake}
          width={width}
          height={height}
          falling={focused && !light}
          drift={desert}
          // İnce mavi kenar: gündüz zemininde de seçilir.
          color={colors.snow}
          edge={colors.snowEdge}
          opacity={isNight ? 0.7 : 1}
        />
      ))}
    </View>
  );
}

const SnowFlake = memo(function SnowFlake({
  flake,
  width,
  height,
  falling,
  drift = false,
  color,
  edge,
  opacity,
}: {
  flake: Flake;
  width: number;
  height: number;
  falling: boolean;
  /** Çöl: tane düşmez, rüzgârla soldan sağa savrulur. */
  drift?: boolean;
  color: string;
  edge: string;
  opacity: number;
}) {
  /** Düşüşün neresinde (0 = ekranın üstü, 1 = altı). Durunca kaldığı yerde bekler. */
  const [progress] = useState(() => new Animated.Value(flake.phase));
  const at = useRef(flake.phase);

  useEffect(() => {
    if (!falling) return;
    let stopped = false;
    const fall = (from: number) => {
      progress.setValue(from);
      Animated.timing(progress, {
        toValue: 1,
        duration: flake.period * (1 - from),
        easing: Easing.linear,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished && !stopped) fall(0);
      });
    };
    fall(at.current);
    return () => {
      stopped = true;
      progress.stopAnimation((value) => {
        at.current = value >= 1 ? 0 : value;
      });
    };
  }, [falling, flake.period, progress]);

  const transform = useMemo(
    () =>
      drift
        ? [
            // Yatay konumun başlangıcı `left`; buradaki kayma onu ekranın bir ucundan ötekine taşır.
            {
              translateX: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [-flake.x * width - 10, (1 - flake.x) * width + 10],
              }),
            },
            {
              translateY: progress.interpolate({
                inputRange: SWAY_INPUT,
                outputRange: SWAY_INPUT.map(
                  (p) => height * (0.3 + flake.phase * 0.65) + Math.sin(p * Math.PI * 4 + flake.x * 10) * flake.sway,
                ),
              }),
            },
          ]
        : [
      { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-10, height + 10] }) },
      {
        translateX: progress.interpolate({
          inputRange: SWAY_INPUT,
          outputRange: SWAY_INPUT.map((p) => Math.sin(p * Math.PI * 4 + flake.phase * 10) * flake.sway),
        }),
      },
    ],
    [progress, width, height, drift, flake.x, flake.phase, flake.sway],
  );

  // Kum zerresi kar tanesinden küçüktür.
  const size = flake.radius * (drift ? 1.2 : 2);
  return (
    <Animated.View
      style={[
        styles.flake,
        {
          left: flake.x * width - flake.radius,
          width: size,
          height: size,
          borderRadius: flake.radius,
          backgroundColor: color,
          borderColor: edge,
          opacity,
          transform,
        },
      ]}
    />
  );
});

const styles = StyleSheet.create({
  flake: { position: 'absolute', top: 0, borderWidth: StyleSheet.hairlineWidth },
});
