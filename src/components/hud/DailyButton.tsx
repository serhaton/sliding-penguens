/**
 * Ana ekrandaki günlük düğmesi. Üç şeyi bir arada söyler:
 *  - Rozet: seri (kaç gündür üst üste bulmaca çözüldü). Seri varsa hep görünür.
 *  - Halka: bugünün iki işi. Sağ yarı bulmaca, sol yarı şans çarkı; yapılan
 *    yeşile döner. Boş halka "ikisi de bekliyor", tam yeşil "gün tamam" demektir.
 *  - Alev: bugünün bulmacası çözülene kadar sönük durur (seri tehlikede),
 *    çözülünce yanar. Serisi olmayan oyuncuda alev yerine takvim görünür.
 * Yapılacak iş varken düğme arada bir hafifçe zıplar.
 *
 * Halka düz görünümlerle çizilir: 45° döndürülmüş bir çemberin kenar renkleri
 * (üst + sağ kenar sağ yarıyı, alt + sol kenar sol yarıyı verir).
 */
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { IconButton } from '@/components/ui';
import { hitTarget, penguinColors, s, useTheme } from '@/theme';

/** Halkanın kalınlığı ve düğmeyle arasındaki boşluk. */
const RING = s(4);
const GAP = s(2);
const SIZE = hitTarget + (RING + GAP) * 2;
/** İki zıplama arasındaki bekleme (ms). */
const NUDGE_EVERY_MS = 2600;

export interface DailyButtonProps {
  label: string;
  streak: number;
  /** Bugünün bulmacası çözüldü mü? */
  puzzleDone: boolean;
  /** Bugünün ücretsiz çevirmesi yapıldı mı? */
  wheelDone: boolean;
  onPress: () => void;
}

export function DailyButton({ label, streak, puzzleDone, wheelDone, onPress }: DailyButtonProps) {
  const { colors } = useTheme();
  const waiting = !puzzleDone || !wheelDone;
  const nudge = useSharedValue(1);

  useEffect(() => {
    cancelAnimation(nudge);
    nudge.set(1);
    if (!waiting) return;
    nudge.set(
      withRepeat(
        withDelay(
          NUDGE_EVERY_MS,
          withSequence(
            withTiming(1.1, { duration: 160 }),
            withTiming(0.96, { duration: 150 }),
            withTiming(1.04, { duration: 130 }),
            withTiming(1, { duration: 120 }),
          ),
        ),
        -1,
      ),
    );
    return () => cancelAnimation(nudge);
  }, [waiting, nudge]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: nudge.get() }] }));
  const done = penguinColors.green.main;
  // Boş parça zeminden ayrışsın: soluk metin renginin yarı saydam hâli.
  const empty = `${colors.textMuted}66`;
  const puzzle = puzzleDone ? done : empty;
  const wheel = wheelDone ? done : empty;

  return (
    <Animated.View style={[styles.wrap, style]}>
      <View
        pointerEvents="none"
        style={[
          styles.ring,
          { borderTopColor: puzzle, borderRightColor: puzzle, borderBottomColor: wheel, borderLeftColor: wheel },
        ]}
      />
      <IconButton
        icon={streak > 0 ? 'flame.fill' : 'calendar'}
        label={label}
        badge={streak > 0 ? streak : undefined}
        // Alev bulmaca çözülünce yanar; takvim, yapılacak iş varken vurguludur.
        tint={streak > 0 ? (puzzleDone ? colors.accent : colors.textMuted) : waiting ? colors.accent : undefined}
        onPress={onPress}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Halka düğmenin dışına taşar; yerleşimde yine düğme kadar yer kaplar.
  wrap: { width: SIZE, height: SIZE, margin: -(RING + GAP), alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: RING,
    transform: [{ rotate: '45deg' }],
  },
});
