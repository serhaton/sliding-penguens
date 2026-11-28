/**
 * Kıtanın küçük, hareketsiz resmi: okyanus, kıta, macera kuşakları ve bölüm
 * düğümleri. Tanıtım ekranında kullanılır (hoş geldin sayfası, harita önizlemesi).
 *
 * Gerçek haritayla aynı kıyı çizgisini ve düğüm yerleşimini kullanır; yalnızca
 * tuvalin içinde küçültülür. Kaydırma ve yakınlaştırma yoktur.
 */
import { Canvas, Circle, Group, Path, Rect, rect, rrect } from '@shopify/react-native-skia';
import { useMemo, type ReactNode } from 'react';
import { View } from 'react-native';

import { antarctica } from '@/data/continents';
import { penguinColors, useTheme } from '@/theme';

import { CONTINENT, continentPath, LAYOUT, MAP_NODES } from './WorldMap';

export interface MapThumbnailProps {
  width: number;
  height: number;
  radius?: number;
  /** Bitirilmiş sayılacak bölüm sayısı: bu kadar düğüm renkli, gerisi soluk çizilir. */
  doneCount: number;
  /**
   * `doneCount`. düğümün (sıradaki bölüm) üstünde duracak içerik: bekleyen
   * penguen. `pinSize` kenarıdır; ayakları düğüme basar.
   */
  pin?: ReactNode;
  pinSize?: number;
}

export function MapThumbnail({ width, height, radius = 16, doneCount, pin, pinSize = 0 }: MapThumbnailProps) {
  const { colors, isNight } = useTheme();
  const land = useMemo(() => continentPath(), []);

  // Kıta, çevresinde biraz okyanus kalacak şekilde ortalanır.
  const scale = (Math.min(width, height) * 0.86) / CONTINENT;
  const dx = (width - CONTINENT * scale) / 2;
  const dy = (height - CONTINENT * scale) / 2;
  const here = LAYOUT.nodes[Math.min(doneCount, MAP_NODES.length - 1)] ?? LAYOUT.nodes[0]!;

  return (
    <View style={{ width, height }}>
      <Canvas style={{ width, height }}>
        <Group clip={rrect(rect(0, 0, width, height), radius, radius)}>
          <Rect x={0} y={0} width={width} height={height} color={colors.sea} />
          <Group transform={[{ translateX: dx }, { translateY: dy }, { scale }]}>
            <Path path={land} color={colors.seaShallow} style="stroke" strokeWidth={70} strokeJoin="round" />
            <Path path={land} color={colors.land} />
            <Group clip={land}>
              {antarctica.episodes.map((episode, i) => {
                const band = LAYOUT.episodes[i]!;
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
            </Group>
            {MAP_NODES.map((node, i) => {
              const point = LAYOUT.nodes[i]!;
              const done = i < doneCount;
              return (
                <Circle
                  key={node.id}
                  cx={point.x}
                  cy={point.y}
                  r={done ? 30 : 22}
                  color={done ? penguinColors[node.color].main : colors.textMuted}
                  opacity={done ? 1 : 0.35}
                />
              );
            })}
          </Group>
        </Group>
      </Canvas>
      {pin && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: dx + here.x * scale - pinSize / 2,
            top: dy + here.y * scale - pinSize * 0.92,
          }}
        >
          {pin}
        </View>
      )}
    </View>
  );
}
