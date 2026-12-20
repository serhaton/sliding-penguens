/**
 * İkon sahneleri (geliştirici aracı): oyunun tahta parçalarıyla ızgara dışı
 * ikon taslakları: derinlikli (izometrik) tahtalar, tek sahneler. Kare
 * /dev/icon ile aynı yerdedir; ekran görüntüsüyle alınır.
 *
 *   pengolo://dev/icon-scene?v=1
 */
import { Canvas, Circle, Group, LinearGradient, Oval, Path, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { useLocalSearchParams } from 'expo-router';
import { useRef, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';

import type { PenguinMover } from '@/components/board/BoardPenguin';
import { IglooSprite } from '@/components/board/IglooSprite';
import { boardPalette } from '@/components/board/palette';
import { RockSprite } from '@/components/board/RockSprite';
import { SnakeSprite } from '@/components/board/SnakeSprite';
import { Tile } from '@/components/board/Tile';
import { PenguinSprite } from '@/components/penguin';
import type { Costume, Mood, Pose } from '@/components/penguin/types';
import type { CharacterId } from '@/data/characters';
import type { CellType, Direction, PenguinColor } from '@/engine/types';
import type { Biome } from '@/theme/biome';

import { ICON_SIZE, ICON_TOP } from './icon';

const S = ICON_SIZE;
const NAVY = '#101A36';
const NAVY2 = '#1D2F5E';

type Piece =
  | { k: 'peng'; c: number; r: number; who?: CharacterId; pose?: Pose; dir?: Direction; mood?: Mood; costume?: Costume; scale?: number }
  | { k: 'igloo'; c: number; r: number; color: PenguinColor; biome?: Biome; scale?: number }
  | { k: 'rock'; c: number; r: number; biome?: Biome; variant?: number; scale?: number }
  | { k: 'snake'; c: number; r: number; dir: Direction; scale?: number };

/** i buz, s kum, q bataklık kum, c çatlak; rüzgâr: kumda ^ > v <, buzda U R D L; d koyu (sönük) karo; boşluk = karo yok. */
const CELL: Record<string, { type: CellType; biome: Biome }> = {
  i: { type: 'ice', biome: 'ice' },
  c: { type: 'cracked', biome: 'ice' },
  s: { type: 'ice', biome: 'desert' },
  q: { type: 'quicksand', biome: 'desert' },
  '^': { type: 'windUp', biome: 'desert' },
  '>': { type: 'windRight', biome: 'desert' },
  v: { type: 'windDown', biome: 'desert' },
  '<': { type: 'windLeft', biome: 'desert' },
  U: { type: 'windUp', biome: 'ice' },
  R: { type: 'windRight', biome: 'ice' },
  D: { type: 'windDown', biome: 'ice' },
  L: { type: 'windLeft', biome: 'ice' },
};

interface Ctx {
  clock: SharedValue<number>;
  movers: React.RefObject<Map<string, PenguinMover>>;
}

/** Bir parçayı, tabanının ortası (px, py) olacak şekilde dik çizer. */
function Sprite({ piece, px, py, size, ctx, id }: { piece: Piece; px: number; py: number; size: number; ctx: Ctx; id: string }) {
  const sz = size * (piece.scale ?? 1);
  const x = px - sz / 2;
  if (piece.k === 'rock') return <RockSprite x={x} y={py - sz * 0.82} size={sz} biome={piece.biome ?? 'ice'} variant={piece.variant ?? 0} />;
  if (piece.k === 'igloo') return <IglooSprite x={x} y={py - sz * 0.86} size={sz} color={piece.color} biome={piece.biome ?? 'ice'} />;
  if (piece.k === 'snake')
    return (
      <Group transform={[{ translateX: x }, { translateY: py - sz * 0.72 }]}>
        <SnakeSprite id={id} movers={ctx.movers} view={{ x: 0, y: 0, dir: piece.dir, moveMs: 0 }} cell={sz} next={null} />
      </Group>
    );
  const ps = sz * 0.92;
  return (
    <PenguinSprite
      x={px - ps / 2}
      y={py - ps * (piece.pose === 'slide' ? 0.78 : 0.95)}
      size={ps}
      character={piece.who ?? 'piti'}
      pose={piece.pose ?? 'idle'}
      direction={piece.dir ?? 'down'}
      mood={piece.mood ?? 'happy'}
      costume={piece.costume}
      clock={ctx.clock}
      showSymbol={false}
    />
  );
}

function Backdrop({ colors }: { colors: string[] }) {
  return (
    <Rect x={0} y={0} width={S} height={S}>
      <LinearGradient start={vec(0, 0)} end={vec(S, S)} colors={colors} />
    </Rect>
  );
}

/** Derinlikli tahta: karolar 45° döndürülüp basılır, parçalar dik durur. */
function Iso({ rows, pieces, ctx, cy = 0.56, side, spriteScale = 1.15 }: { rows: string[]; pieces: Piece[]; ctx: Ctx; cy?: number; side: [string, string]; spriteScale?: number }) {
  const R = rows.length;
  const C = rows[0]!.length;
  const K = Math.SQRT1_2;
  const SQ = 0.6;
  const a = (S * 0.9) / ((C + R) * K);
  const W = C * a;
  const H = R * a;
  const cx = S / 2;
  const top = S * cy;
  const P = (gx: number, gy: number) => ({ x: cx + (gx - gy) * K, y: top + (gx + gy) * K * SQ });
  const t = a * 0.34;
  const m = a * 0.08;
  const l = P(-W / 2 - m, H / 2 + m);
  const b = P(W / 2 + m, H / 2 + m);
  const r = P(W / 2 + m, -H / 2 - m);
  const face = (p: { x: number; y: number }, q: { x: number; y: number }) => `M ${p.x} ${p.y} L ${q.x} ${q.y} L ${q.x} ${q.y + t} L ${p.x} ${p.y + t} Z`;
  const sorted = [...pieces].sort((p, q) => p.c + p.r - (q.c + q.r));
  return (
    <>
      <Oval x={cx - W * 0.85} y={b.y + t - a * 0.1} width={W * 1.7} height={a * 0.7} color="#000000" opacity={0.25} />
      <Path path={face(l, b)} color={side[0]} />
      <Path path={face(b, r)} color={side[1]} />
      <Group transform={[{ translateX: cx }, { translateY: top }, { scaleY: SQ }, { rotate: Math.PI / 4 }]}>
        <RoundedRect x={-W / 2 - m} y={-H / 2 - m} width={W + m * 2} height={H + m * 2} r={a * 0.2} color={side[0]} />
        <RoundedRect x={-W / 2 - m} y={-H / 2 - m} width={W + m * 2} height={H + m * 2} r={a * 0.2} color="#FFFFFF" opacity={0.35} />
        {rows.flatMap((row, ri) =>
          [...row].map((ch, ci) => {
            const cell = CELL[ch];
            if (!cell) return null;
            return <Tile key={`${ci}-${ri}`} x={-W / 2 + ci * a} y={-H / 2 + ri * a} size={a} type={cell.type} alt={(ci + ri) % 2 === 1} biome={cell.biome} />;
          }),
        )}
      </Group>
      {sorted.map((piece, i) => {
        const p = P(-W / 2 + (piece.c + 0.5) * a, -H / 2 + (piece.r + 0.5) * a);
        return <Sprite key={i} id={`s${i}`} piece={piece} px={p.x} py={p.y + a * 0.2} size={a * spriteScale} ctx={ctx} />;
      })}
    </>
  );
}

/** Düz ızgara: boş hücre çizilmez, 'd' sönük karodur. */
function Flat({ rows, pieces, ctx, pad = 0.08 }: { rows: string[]; pieces: Piece[]; ctx: Ctx; pad?: number }) {
  const R = rows.length;
  const C = rows[0]!.length;
  const a = (S * (1 - pad * 2)) / Math.max(R, C);
  const x0 = (S - C * a) / 2;
  const y0 = (S - R * a) / 2;
  return (
    <>
      {rows.flatMap((row, ri) =>
        [...row].map((ch, ci) => {
          const x = x0 + ci * a;
          const y = y0 + ri * a;
          if (ch === 'd') return <RoundedRect key={`${ci}-${ri}`} x={x + a * 0.04} y={y + a * 0.04} width={a * 0.92} height={a * 0.92} r={a * 0.16} color={NAVY2} />;
          const cell = CELL[ch];
          if (!cell) return null;
          return <Tile key={`${ci}-${ri}`} x={x} y={y} size={a} type={cell.type} alt={(ci + ri) % 2 === 1} biome={cell.biome} />;
        }),
      )}
      {pieces.map((piece, i) => (
        <Sprite key={i} id={`f${i}`} piece={piece} px={x0 + (piece.c + 0.5) * a} py={y0 + (piece.r + 0.93) * a} size={a} ctx={ctx} />
      ))}
    </>
  );
}

const ICE = boardPalette('ice');
const SAND = boardPalette('desert');

function scene(v: string, ctx: Ctx): ReactNode {
  switch (v) {
    // 1 · Derinlikli tahta: yarısı buz yarısı çöl.
    case '1':
      return (
        <>
          <Backdrop colors={[NAVY2, NAVY]} />
          <Iso ctx={ctx} side={['#7FA9D6', '#B98545']} rows={['iis', 'iss', 'iss']} pieces={[
            { k: 'igloo', c: 0, r: 0, color: 'blue' }, { k: 'rock', c: 1, r: 0 },
            { k: 'igloo', c: 2, r: 1, color: 'orange', biome: 'desert' }, { k: 'snake', c: 1, r: 2, dir: 'right' },
            { k: 'peng', c: 0, r: 2, pose: 'slide', dir: 'right' } ]} />
        </>
      );
    // 2 · Derinlikli 2×2: iglo, çadır, yılan, penguen.
    case '2':
      return (
        <>
          <Backdrop colors={[NAVY2, NAVY]} />
          <Iso ctx={ctx} side={['#7FA9D6', '#B98545']} rows={['is', 'is']} cy={0.54} spriteScale={1.0} pieces={[
            { k: 'igloo', c: 0, r: 0, color: 'blue' }, { k: 'snake', c: 1, r: 0, dir: 'down' },
            { k: 'peng', c: 0, r: 1 }, { k: 'igloo', c: 1, r: 1, color: 'orange', biome: 'desert' } ]} />
        </>
      );
    // 3 · Buz adası: penguen kayıyor, kaya durduruyor, iglo bekliyor.
    case '3':
      return (
        <>
          <Backdrop colors={['#3D8DF0', '#1C4FB4']} />
          <Iso ctx={ctx} side={['#7FA9D6', '#5F8FC4']} rows={['iii', 'ici', 'iii']} pieces={[
            { k: 'igloo', c: 2, r: 0, color: 'blue' }, { k: 'rock', c: 2, r: 2 }, { k: 'rock', c: 0, r: 0 },
            { k: 'peng', c: 0, r: 2, pose: 'slide', dir: 'right', scale: 1.1 } ]} />
        </>
      );
    // 4 · Hangi yöne? Ortada penguen, dört yanında rüzgâr.
    case '4':
      return (
        <>
          <Backdrop colors={[NAVY2, NAVY]} />
          <Flat ctx={ctx} rows={[' U ', 'LiR', ' D ']} pieces={[{ k: 'peng', c: 1, r: 1, mood: 'surprised', scale: 1.05 }]} />
        </>
      );
    // 5 · Yuvaya dönüş: büyük iglo, kapısında el sallayan penguen.
    case '5':
      return (
        <>
          <Backdrop colors={['#8FD3FF', '#3D8DF0']} />
          <Oval x={-S * 0.2} y={S * 0.7} width={S * 1.4} height={S * 0.7} color="#EAF6FF" />
          <IglooSprite x={S * 0.02} y={-S * 0.06} size={S * 0.96} color="blue" />
          <PenguinSprite x={S * 0.5} y={S * 0.5} size={S * 0.42} character="piti" pose="wave" mood="excited" clock={ctx.clock} showSymbol={false} />
        </>
      );
    // 6 · Aydınlanan yol: sönük tahtada penguenden igloya giden karolar.
    case '6':
      return (
        <>
          <Backdrop colors={[NAVY, NAVY]} />
          <Flat ctx={ctx} rows={['ddi', 'ddi', 'iii']} pieces={[
            { k: 'igloo', c: 2, r: 0, color: 'blue' }, { k: 'peng', c: 0, r: 2, pose: 'slide', dir: 'right' } ]} />
        </>
      );
    // 7 · Karşılaşma: penguen ile yılan burun buruna.
    case '7':
      return (
        <>
          <Backdrop colors={['#F2A24A', '#C9652A']} />
          <Circle cx={S * 0.5} cy={S * 0.5} r={S * 0.42} color="#FFFFFF" opacity={0.14} />
          <Flat ctx={ctx} pad={0.02} rows={['ss']} pieces={[
            { k: 'peng', c: 0, r: 0, dir: 'right', mood: 'surprised' }, { k: 'snake', c: 1, r: 0, dir: 'left' } ]} />
        </>
      );
    // 8 · Çöl adası: çadır, kaktüs, bataklık kum, rüzgâr.
    default:
      return (
        <>
          <Backdrop colors={['#3A2350', '#1B1230']} />
          <Iso ctx={ctx} side={['#C28B49', '#A56E33']} rows={['ss>', 'sqs', 'ss^']} pieces={[
            { k: 'igloo', c: 0, r: 0, color: 'orange', biome: 'desert' }, { k: 'rock', c: 1, r: 0, biome: 'desert', variant: 0 },
            { k: 'snake', c: 2, r: 1, dir: 'left' },
            { k: 'peng', c: 0, r: 2, costume: { hat: 'pith' } } ]} />
        </>
      );
  }
}

export default function IconScene() {
  const { v = '1' } = useLocalSearchParams<{ v?: string }>();
  const clock = useSharedValue(1300);
  const movers = useRef(new Map<string, PenguinMover>());
  return (
    <View style={styles.root}>
      <Canvas style={{ position: 'absolute', left: 0, top: ICON_TOP, width: S, height: S }}>{scene(v, { clock, movers })}</Canvas>
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: '#FFFFFF' } });

// Kullanılmayan palet uyarısı olmasın: renkler taslaklarda elle seçildi.
void ICE;
void SAND;
