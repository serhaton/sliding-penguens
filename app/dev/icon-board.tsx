/**
 * Tahta ikonu sahnesi (geliştirici aracı): uygulama ikonu taslaklarını oyunun
 * kendi tahta parçalarıyla (karo, rüzgâr, bataklık kum, igloo, çadır, kaya,
 * kaktüs, yılan, penguen) çizer. Ekran görüntüsüyle alınır, kare /dev/icon ile
 * aynı yerdedir (sol kenar, ICON_TOP).
 *
 *   pengolo://dev/icon-board?v=1
 */
import { Canvas, Group, Path, Rect } from '@shopify/react-native-skia';
import { useLocalSearchParams } from 'expo-router';
import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { IglooSprite } from '@/components/board/IglooSprite';
import { boardPalette } from '@/components/board/palette';
import { RockSprite } from '@/components/board/RockSprite';
import { SnakeSprite } from '@/components/board/SnakeSprite';
import { Tile } from '@/components/board/Tile';
import type { PenguinMover } from '@/components/board/BoardPenguin';
import { PenguinSprite } from '@/components/penguin';
import type { Costume, Mood, Pose } from '@/components/penguin/types';
import type { CharacterId } from '@/data/characters';
import type { CellType, Direction, PenguinColor } from '@/engine/types';
import type { Biome } from '@/theme/biome';

import { ICON_SIZE, ICON_TOP } from './icon';

type Piece =
  | { k: 'peng'; c: number; r: number; who: CharacterId; pose?: Pose; dir?: Direction; mood?: Mood; costume?: Costume; scale?: number }
  | { k: 'igloo'; c: number; r: number; color: PenguinColor; biome?: Biome }
  | { k: 'rock'; c: number; r: number; biome?: Biome; variant?: number }
  | { k: 'snake'; c: number; r: number; dir: Direction };

interface Design {
  n: number;
  /** Her satır bir dize: i buz, s kum, q bataklık kum, c çatlak, ^ > v < rüzgâr (kumda), w su. */
  rows: string[];
  pieces: Piece[];
  /** Kenar boşluğu (karenin oranı). */
  pad?: number;
  /** Zemin rengi: tek renk ya da [sol üst, sağ alt]. Verilmezse kıtaların çerçeve rengi. */
  bg?: [string, string?];
}

const DESIGNS: Record<string, Design> = {
  // 1 · Buz: penguen kayar, kayaya çarpar, iglosuna döner.
  '1': { n: 3, rows: ['iii', 'iii', 'iii'], pieces: [
    { k: 'igloo', c: 2, r: 0, color: 'blue' }, { k: 'rock', c: 0, r: 0 }, { k: 'rock', c: 1, r: 1 },
    { k: 'peng', c: 0, r: 2, who: 'piti', pose: 'slide', dir: 'right', scale: 1.15 } ] },
  // 2 · Çöl: çadır, rüzgâr, bataklık kum, kaktüs, penguen.
  '2': { n: 3, rows: ['ss>', 'sqs', 'ss^'], pieces: [
    { k: 'igloo', c: 0, r: 0, color: 'orange', biome: 'desert' }, { k: 'rock', c: 1, r: 0, biome: 'desert', variant: 0 },
    { k: 'peng', c: 0, r: 2, who: 'mandi', dir: 'right', costume: { hat: 'pharaoh', glasses: 'sandgoggles' } } ] },
  // 3 · Yarı buz yarı kum (çapraz).
  '3': { n: 3, rows: ['iis', 'iss', 'iss'], pieces: [
    { k: 'igloo', c: 0, r: 0, color: 'blue' }, { k: 'igloo', c: 2, r: 2, color: 'orange', biome: 'desert' },
    { k: 'rock', c: 1, r: 0 }, { k: 'snake', c: 2, r: 0, dir: 'left' },
    { k: 'peng', c: 1, r: 1, who: 'piti', mood: 'excited', scale: 1.1 } ] },
  // 4 · 2×2 büyük karolar.
  '4': { n: 2, rows: ['is', 'is'], pieces: [
    { k: 'igloo', c: 0, r: 0, color: 'blue' }, { k: 'snake', c: 1, r: 0, dir: 'left' },
    { k: 'igloo', c: 1, r: 1, color: 'red', biome: 'desert' },
    { k: 'peng', c: 0, r: 1, who: 'piti', dir: 'down', mood: 'happy' } ] },
  // 5 · 4×4 zengin tahta: buzdan çöle.
  '5': { n: 4, rows: ['iiss', 'iiq^', 'ii>s', 'iiss'], pieces: [
    { k: 'igloo', c: 0, r: 0, color: 'blue' }, { k: 'rock', c: 1, r: 2 }, { k: 'igloo', c: 3, r: 0, color: 'orange', biome: 'desert' },
    { k: 'snake', c: 3, r: 3, dir: 'left' }, { k: 'rock', c: 2, r: 0, biome: 'desert', variant: 1 },
    { k: 'peng', c: 0, r: 3, who: 'piti', pose: 'slide', dir: 'up' }, { k: 'peng', c: 1, r: 1, who: 'mandi', dir: 'right' } ] },
  // 6 · Yakın plan: tek penguen kayıyor, önünde kaya.
  '6': { n: 2, rows: ['ii', 'ii'], pad: 0.03, pieces: [
    { k: 'rock', c: 1, r: 1 }, { k: 'igloo', c: 1, r: 0, color: 'blue' },
    { k: 'peng', c: 0, r: 1, who: 'piti', pose: 'slide', dir: 'right', scale: 1.05 } ] },
  // 7 · Çöl yakın plan: yılan, çadır, bataklık kum.
  '7': { n: 2, rows: ['ss', 'qs'], pieces: [
    { k: 'igloo', c: 1, r: 0, color: 'purple', biome: 'desert' }, { k: 'snake', c: 0, r: 0, dir: 'right' },
    { k: 'peng', c: 1, r: 1, who: 'erik', mood: 'surprised', costume: { hat: 'pith' } } ] },
  // 8 · Penguen önde, arkada iki kıtanın tahtası.
  '8': { n: 3, rows: ['iis', 'i<s', 'iqs'], pieces: [
    { k: 'igloo', c: 0, r: 0, color: 'blue' }, { k: 'igloo', c: 2, r: 0, color: 'orange', biome: 'desert' },
    { k: 'snake', c: 2, r: 1, dir: 'up' }, { k: 'rock', c: 0, r: 2 },
    { k: 'peng', c: 1, r: 1, who: 'piti', mood: 'happy', scale: 2.1 } ] },
};

/** G4b düzeni (iglo, yılan, penguen, çadır): zemin ve penguen değişir. */
const quad = (bg: [string, string?] | undefined, mood: Mood, costume?: Costume, tent: PenguinColor = 'orange'): Design => ({
  n: 2, rows: ['is', 'is'], bg, pieces: [
    { k: 'igloo', c: 0, r: 0, color: 'blue' }, { k: 'snake', c: 1, r: 0, dir: 'left' },
    { k: 'igloo', c: 1, r: 1, color: tent, biome: 'desert' },
    { k: 'peng', c: 0, r: 1, who: 'piti', dir: 'down', mood, costume } ] });
const NAVY = '#121B38';
Object.assign(DESIGNS, {
  a: quad([NAVY], 'proud'),
  b: quad([NAVY], 'happy', { glasses: 'shades' }),
  c: quad(['#16284F', '#8A4A22'], 'sleepy'),
  d: quad(['#16284F', '#8A4A22'], 'happy', { glasses: 'aviator' }),
  e: quad([NAVY], 'happy', { glasses: 'shades', hat: 'explorer' }),
  f: quad(undefined, 'happy', { glasses: 'shades' }),
  g: quad([NAVY], 'sleepy', undefined, 'purple'),
  h: quad(['#16284F', '#8A4A22'], 'proud', { glasses: 'round' }),
});

const CELL: Record<string, { type: CellType; biome: Biome }> = {
  i: { type: 'ice', biome: 'ice' },
  s: { type: 'ice', biome: 'desert' },
  q: { type: 'quicksand', biome: 'desert' },
  c: { type: 'cracked', biome: 'ice' },
  w: { type: 'water', biome: 'ice' },
  '^': { type: 'windUp', biome: 'desert' },
  '>': { type: 'windRight', biome: 'desert' },
  v: { type: 'windDown', biome: 'desert' },
  '<': { type: 'windLeft', biome: 'desert' },
};

export default function IconBoardScene() {
  const { v = '1' } = useLocalSearchParams<{ v?: string }>();
  const design = DESIGNS[v] ?? DESIGNS['1']!;
  const clock = useSharedValue(1300);
  const movers = useRef(new Map<string, PenguinMover>());
  const s = ICON_SIZE;
  const pad = s * (design.pad ?? 0.07);
  const cell = (s - pad * 2) / design.n;
  const ice = boardPalette('ice');
  const sand = boardPalette('desert');
  const at = (c: number, r: number) => ({ x: pad + c * cell, y: pad + r * cell });
  const all = design.rows.join('');
  const hasIce = [...all].some((ch) => CELL[ch]!.biome === 'ice');
  const hasSand = [...all].some((ch) => CELL[ch]!.biome === 'desert');
  const biomeAt = (c: number, r: number) => CELL[design.rows[r]![c]!]!.biome;

  return (
    <View style={styles.root}>
      <Canvas style={{ position: 'absolute', left: 0, top: ICON_TOP, width: s, height: s }}>
        {/* Zemin: tahtadaki kıtalara göre buz çerçevesi, kum çerçevesi ya da çaprazına ikisi. */}
        <Rect x={0} y={0} width={s} height={s} color={design.bg?.[0] ?? (hasIce ? ice.frame : sand.frame)} />
        {(design.bg ? design.bg[1] : hasIce && hasSand) && <Path path={`M ${s} 0 L ${s} ${s} L 0 ${s} Z`} color={design.bg?.[1] ?? sand.frame} />}
        {design.rows.flatMap((row, r) =>
          [...row].map((ch, c) => {
            const { type, biome } = CELL[ch]!;
            const p = at(c, r);
            return <Tile key={`${c}-${r}`} x={p.x} y={p.y} size={cell} type={type} alt={(c + r) % 2 === 1} biome={biome} />;
          }),
        )}
        {design.pieces.map((piece, i) => {
          const p = at(piece.c, piece.r);
          if (piece.k === 'rock') return <RockSprite key={i} x={p.x} y={p.y} size={cell} biome={piece.biome ?? biomeAt(piece.c, piece.r)} variant={piece.variant ?? 0} />;
          if (piece.k === 'igloo') return <IglooSprite key={i} x={p.x} y={p.y} size={cell} color={piece.color} biome={piece.biome ?? 'ice'} />;
          if (piece.k === 'snake')
            return (
              <Group key={i} transform={[{ translateX: pad }, { translateY: pad }]}>
                <SnakeSprite id={`s${i}`} movers={movers} view={{ x: piece.c, y: piece.r, dir: piece.dir, moveMs: 0 }} cell={cell} next={null} />
              </Group>
            );
          const size = cell * 0.9 * (piece.scale ?? 1);
          return (
            <PenguinSprite
              key={i}
              x={p.x + (cell - size) / 2}
              y={p.y + cell * 0.97 - size}
              size={size}
              character={piece.who}
              pose={piece.pose ?? 'idle'}
              direction={piece.dir ?? 'down'}
              mood={piece.mood ?? 'happy'}
              costume={piece.costume}
              clock={clock}
              showSymbol={false}
            />
          );
        })}
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: '#FFFFFF' } });
