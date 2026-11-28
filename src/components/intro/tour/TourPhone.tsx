/**
 * Tanıtımdaki "nereye dokunacağım" gösterimi: çerçeveli küçük bir telefonda
 * ana ekran görünür, hedef düğme halkayla parlar, el dokunur, kamera düğmeye
 * yakınlaşır ve o düğmenin açtığı ekran belirir. Döngü hâlinde tekrarlanır.
 *
 * Çerçeve platforma göre çizilir: iOS'ta yuvarlak köşeli, hap biçimli çentik;
 * Android'de daha köşeli gövde ve ortada delik kamera.
 *
 * ÖNEMLİ: yakınlaşan (ölçeklenen) katmanda Skia tuvali OLMAMALI. Ölçeklenen
 * görünümün içindeki Skia tuvali gerçek cihazda çizilmiyor (bkz. WorldMap).
 * Bu yüzden ana ekran sade görünümlerle çizilir (MiniHome); açılan ekranlar
 * (Skia içerebilir) ayrı, ölçeklenmeyen bir katmanda yalnızca solarak belirir.
 */
import { useEffect, type ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useTheme } from '@/theme';

/** Bir tur (ms): parla, dokun, yakınlaş, açılan ekranı göster. */
const LOOP_MS = 8000;
const ZOOM = 2.5;
const FRAME = '#16233F';
const android = Platform.OS === 'android';

/** Küçük ekranın ölçüleri: iç genişlik, yükseklik ve 360 pt'lik tasarıma göre birim. */
export interface MiniSize {
  w: number;
  h: number;
  u: number;
}

export interface TourPhoneProps {
  /** Telefonun dış ölçüleri (çerçeve dahil). */
  width: number;
  height: number;
  /** Hedef düğmenin ortası, ekranın tasarım biriminde (360 genişlik; bkz. HOME_TARGETS). */
  target: { x: number; y: number };
  /** Kamera hedefe yakınlaşsın mı? Kapalıysa doğrudan açılan ekrana geçilir. */
  zoom?: boolean;
  /** Halkanın genişliği, tasarım biriminde. Verilmezse yuvarlak düğmeye göre daire. */
  ringWidth?: number;
  /** Döngü yalnızca sayfa ekrandayken oynar. */
  active: boolean;
  home: (size: MiniSize) => ReactNode;
  /** Düğmenin açtığı ekran(lar): iki tane verilirse sırayla gösterilir. */
  screens: readonly ((size: MiniSize) => ReactNode)[];
}

export function TourPhone({ width, height, target, zoom = true, ringWidth, active, home, screens }: TourPhoneProps) {
  const { colors } = useTheme();
  const progress = useSharedValue(0);

  useEffect(() => {
    cancelAnimation(progress);
    progress.set(0);
    if (active) progress.set(withRepeat(withTiming(1, { duration: LOOP_MS, easing: Easing.linear }), -1));
    return () => cancelAnimation(progress);
  }, [active, progress]);

  const border = Math.max(3, width * (android ? 0.026 : 0.034));
  const radius = width * (android ? 0.1 : 0.165);
  const size: MiniSize = { w: width - border * 2, h: height - border * 2, u: (width - border * 2) / 360 };

  // Hedefin telefon içindeki yeri ve onu ortaya getiren kayma.
  const tx = border + target.x * size.u;
  const ty = border + target.y * size.u;
  const dx = zoom ? width / 2 - tx : 0;
  const dy = zoom ? height / 2 - ty : 0;
  const peak = zoom ? ZOOM : 1;
  /** Ana ekranın solmaya başladığı an: yakınlaşma yoksa daha erken. */
  const out = zoom ? 0.43 : 0.32;

  const homeStyle = useAnimatedStyle(() => {
    const p = progress.get();
    // Solduktan sonra (görünmezken) başlangıç yerine döner.
    const k = interpolate(p, [0, 0.26, 0.4, 0.6, 0.61, 1], [0, 0, 1, 1, 0, 0]);
    return {
      opacity: interpolate(p, [0, out, out + 0.05, 0.94, 1], [1, 1, 0, 0, 1]),
      transform: [{ translateX: dx * k }, { translateY: dy * k }, { scale: 1 + (peak - 1) * k }],
    };
  });

  const ringStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: interpolate(p, [0, 0.06, 0.26, 0.28], [0, 1, 1, 0], 'clamp'),
      transform: [{ scale: 1 + 0.12 * Math.abs(Math.sin(p * Math.PI * 22)) }],
    };
  });

  const handStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: interpolate(p, [0.08, 0.13, 0.26, 0.28], [0, 1, 1, 0], 'clamp'),
      transform: [
        { translateX: interpolate(p, [0.08, 0.14], [14, 0], 'clamp') },
        { translateY: interpolate(p, [0.08, 0.14], [18, 0], 'clamp') },
        { scale: interpolate(p, [0.17, 0.2, 0.24], [1, 0.84, 1], 'clamp') },
      ],
    };
  });

  const ring = size.u * 62;
  const ringW = ringWidth ? size.u * ringWidth : ring;
  const ringH = ringWidth ? size.u * 66 : ring;
  const hand = size.u * 46;
  const pad = width * 0.07;

  const frame = [styles.device, { left: pad, top: pad / 2, width, height, borderRadius: radius, borderWidth: border }];
  const screen = [styles.screen, { borderRadius: Math.max(2, radius - border), backgroundColor: colors.bgBottom }];
  const notch = android ? (
    <View style={[styles.notch, { top: border + size.u * 14, width: size.u * 20, height: size.u * 20, marginLeft: -size.u * 10 }]} />
  ) : (
    <View style={[styles.notch, { top: border + size.u * 12, width: size.u * 96, height: size.u * 26, marginLeft: -size.u * 48 }]} />
  );

  return (
    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.camera, { width: width + pad * 2, height: height + pad, borderRadius: radius + pad / 2 }]}
    >
      {/* Açılan ekran(lar): ölçeklenmez, yalnızca solarak belirir. */}
      {screens.map((render, i) => (
        <Fade key={i} progress={progress} index={i} count={screens.length} start={out} style={[frame, styles.layer]}>
          <View style={screen}>{render(size)}</View>
          {notch}
        </Fade>
      ))}

      {/* Ana ekran: hedefe yakınlaşır. İçinde Skia yok. */}
      <Animated.View style={[frame, styles.layer, { transformOrigin: [tx, ty, 0] }, homeStyle]}>
        <View style={screen}>
          {home(size)}
          {/* Halka ve el ekranın içinde durur: yerleri düğmelerle aynı birimden hesaplanır. */}
          <Animated.View
            style={[
              styles.ring,
              {
                left: target.x * size.u - ringW / 2,
                top: target.y * size.u - ringH / 2,
                width: ringW,
                height: ringH,
                borderRadius: ringH / 2,
                borderWidth: Math.max(2, size.u * 6),
                borderColor: colors.coin,
              },
              ringStyle,
            ]}
          />
          {/* Parmak ucu düğmenin ortasına değer. */}
          <Animated.View style={[styles.hand, { left: target.x * size.u - hand * 0.5, top: target.y * size.u - hand * 0.12 }, handStyle]}>
            <Text allowFontScaling={false} style={{ fontSize: hand, lineHeight: hand * 1.2 }}>
              👆
            </Text>
          </Animated.View>
        </View>
        {notch}
      </Animated.View>
    </View>
  );
}

/** Açılan ekranın görünme aralığı: tek ekran bütün süreyi, iki ekran yarı yarıya alır. */
function Fade({
  progress,
  index,
  count,
  start,
  style,
  children,
}: {
  progress: SharedValue<number>;
  index: number;
  count: number;
  start: number;
  style: object[];
  children: ReactNode;
}) {
  const end = 0.94;
  const span = (end - start - 0.05) / count;
  const from = start + span * index;
  const to = from + span;
  const last = index === count - 1;
  const animated = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [from, from + 0.05, to, last ? 1 : to + 0.05], [0, 1, 1, 0], 'clamp'),
  }));
  return <Animated.View style={[...style, animated]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  // Kameranın penceresi: telefon buradan taşınca kırpılır.
  camera: { overflow: 'hidden', backgroundColor: 'rgba(255, 255, 255, 0.34)' },
  layer: { position: 'absolute' },
  device: { borderColor: FRAME, backgroundColor: FRAME },
  screen: { flex: 1, overflow: 'hidden' },
  notch: { position: 'absolute', left: '50%', borderRadius: 99, backgroundColor: FRAME },
  ring: { position: 'absolute' },
  hand: { position: 'absolute' },
});
