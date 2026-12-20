/**
 * Oyun tahtası: bütün karolar, kayalar, igloolar ve penguenler tek Skia
 * tuvalinde. Dokunmayı hücreye çevirir ve motor olaylarını canlandırır.
 *
 * Akış: ekran bir `BoardSignal` verir →
 *   reset  : görünümü mantıksal durumdan baştan kurar (geri al, baştan başla)
 *   move   : olayları zaman çizelgesine dizer (kayma → çarpma / igloya giriş)
 *   reject : "hayır" sallanması
 * Mantıksal durum hemen değişir; burada gösterilen, ona doğru oynayan görüntüdür.
 */
import { Canvas, Group, RoundedRect } from '@shopify/react-native-skia';
import { Icon } from '@/components/ui/Icon';
import { useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, type GestureResponderEvent } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { PenguinSprite } from '@/components/penguin';
import { SceneFocus } from '@/components/sceneClock';

import type { Costume } from '@/components/penguin/types';
import type { CharacterId } from '@/data/characters';
import type { Avatar } from '@/game/avatar';
import { duelTeamColors } from '@/data/duel';
import { stepSnakes, type CellType, type Direction, type GameEvent, type GameState, type Igloo, type LevelDef, type PenguinColor, type Vec } from '@/engine';
import type { BoardSignal } from '@/game/useLevelSession';
import { audio, type SoundName } from '@/services/audio';
import { haptics } from '@/services/haptics';
import { useSettings } from '@/store/settings';
import { isTablet, s } from '@/theme';
import type { Biome } from '@/theme/biome';

import { BoardEffects, EFFECT_MS, type BoardEffect } from './BoardEffects';
import { BoardPenguin, type PenguinMover, type PenguinView } from './BoardPenguin';
import { IglooSprite } from './IglooSprite';
import { boardPalette } from './palette';
import { RockSprite } from './RockSprite';
import { SnakeSprite, type SnakeView } from './SnakeSprite';
import { SnowTrail } from './SnowTrail';
import { Tile } from './Tile';

/** ↻ işaretinin toplam kaç dönüşte gösterileceği (bkz. cueTurn). */
const TURN_CUE_LIMIT = 12;

export interface BoardProps {
  level: LevelDef;
  state: GameState;
  signal: BoardSignal;
  /** Tahtanın sığması gereken alan. */
  maxWidth: number;
  maxHeight: number;
  hintPenguinId?: string | null;
  /** İpucu penguenin üstünde "dokun" eli göster (öğretici). */
  showHand?: boolean;
  largeSymbols?: boolean;
  /** Ses ve titreşim yok (tanıtım animasyonlarındaki gösterim tahtası). */
  silent?: boolean;
  /**
   * Bölüm bitince penguenler igloolardan çıkıp dans etsin; `onFinished` dans
   * bittikten sonra çağrılır. Dalga aralarında kapalıdır (akışı yavaşlatmasın).
   */
  celebrate?: boolean;
  /**
   * Penguenler ve igloolar ters dursun (180°). Yüz yüze düelloda sıra üstteki
   * oyuncuya geçince açılır: karşıda oturan kişi tahtayı kendi yönünden görür.
   * Yalnızca çizimler döner; konumlar ve yön okları aynı kalır.
   */
  flipped?: boolean;
  /**
   * Takımın penguenlerinin görünümü (düello): oyuncunun profil pengueni,
   * kostümleriyle. Atkı yine takım rengindedir. Verilmeyen takım sade kalır.
   */
  teamLooks?: Readonly<Record<number, Avatar>>;
  /**
   * Bütün penguenlerin kostümü (macera ve günlük bulmaca): oyuncunun profil
   * penguenindeki şapka, saç ve gözlük. Karakterler ve atkı renkleri bölümün
   * verdiği gibi kalır (renk, penguenin hangi yuvaya gideceğini söyler).
   */
  costume?: Costume;
  /** Görünüm: buz (varsayılan) ya da çöl — karolar, engeller ve yuvalar buna göre çizilir. */
  biome?: Biome;
  onTapPenguin: (penguinId: string) => void;
  /** Bölüm bitti ve son animasyon tamamlandı. */
  onFinished?: () => void;
}

/** Kayma süresi: kısa mesafede bile hissedilir, uzun mesafede sıkmaz. */
const slideMs = (distance: number) => 120 + 85 * distance;
const WAVE_MS = 520;
/** Yılanın bir hücre ilerleme süresi (penguenin kayması bittikten sonra). */
const SNAKE_MS = 240;
const OOPS_MS = 750;
const MAX_CELL = isTablet ? s(118) : 88;
/** Bölüm sonu dansının süresi: bitiş kartı bundan sonra açılır. */
const PARTY_MS = 1100;
/** Sıra değişince çizimlerin karşı oyuncuya dönmesi: bekleme ve dönüş süresi (ms). */
const FLIP_DELAY_MS = 700;
const FLIP_MS = 320;

interface Trail {
  id: number;
  from: Vec;
  to: Vec;
  ms: number;
}

function viewsFromState(state: GameState): Record<string, PenguinView> {
  const views: Record<string, PenguinView> = {};
  for (const p of state.penguins) {
    views[p.id] = {
      x: p.x,
      y: p.y,
      moveMs: 0,
      dir: p.dir,
      pose: p.status === 'asleep' ? 'sleep' : 'idle',
      mood: 'happy',
      gone: p.status === 'home',
      squashTick: 0,
      nopeTick: 0,
    };
  }
  return views;
}

function snakeViewsFromState(state: GameState): Record<string, SnakeView> {
  const views: Record<string, SnakeView> = {};
  for (const k of state.snakes) views[k.id] = { x: k.x, y: k.y, dir: k.dir, moveMs: 0 };
  return views;
}

/**
 * Kaymanın düz parçaları: rüzgâr karosu yolu kırdıysa her köşede yeni bir parça
 * başlar. `at`: parçanın bittiği hücrenin `path` içindeki sırası (1'den başlar).
 */
function slideLegs(
  slide: Extract<GameEvent, { type: 'slide' }>,
  events: readonly GameEvent[],
): { to: Vec; dir: Direction; cells: number; at: number }[] {
  const legs: { to: Vec; dir: Direction; cells: number; at: number }[] = [];
  let start = 0;
  let dir = slide.dir;
  for (const event of events) {
    if (event.type !== 'gust' || event.penguinId !== slide.penguinId) continue;
    if (event.step > start) legs.push({ to: slide.path[event.step - 1]!, dir, cells: event.step - start, at: event.step });
    start = event.step;
    dir = event.to;
  }
  if (slide.path.length > start) {
    legs.push({ to: slide.to, dir, cells: slide.path.length - start, at: slide.path.length });
  }
  return legs;
}

export function Board({
  level,
  state,
  signal,
  maxWidth,
  maxHeight,
  hintPenguinId,
  showHand = false,
  largeSymbols = false,
  silent = false,
  celebrate = false,
  flipped = false,
  teamLooks,
  costume,
  biome = 'ice',
  onTapPenguin,
  onFinished,
}: BoardProps) {
  const palette = boardPalette(biome);
  const focused = useContext(SceneFocus);
  const cols = state.width;
  const rows = state.height;
  const cell = Math.max(24, Math.floor(Math.min(maxWidth / (cols + 0.5), maxHeight / (rows + 0.9), MAX_CELL)));
  // Kenar payı: üst satırdaki bayrak, "zzz" ve yıldızlar kırpılmasın.
  const padX = cell * 0.25;
  const padTop = cell * 0.55;
  const padBottom = cell * 0.35;

  const [views, setViews] = useState(() => viewsFromState(state));
  const [snakeViews, setSnakeViews] = useState(() => snakeViewsFromState(state));
  const [cells, setCells] = useState<readonly CellType[]>(state.cells);
  const [smoking, setSmoking] = useState<Record<string, boolean>>({});
  const [trail, setTrail] = useState<Trail | null>(null);
  /** Bölüm sonu: penguenler igloolardan çıkmış dans ediyor. */
  const [party, setParty] = useState(false);
  /**
   * Dolu igloolar (yalnızca yeri sınırlı igloolarda, yani düelloda): kapısında
   * sahibi durur. Dolu igloo kendi takımı için de engeldir; oyuncu bunu görmeli.
   */
  const [residents, setResidents] = useState(() => fullIgloos(state));
  /** Kısa efektler: dönüş işareti, kırılan buz. */
  const [effects, setEffects] = useState<readonly BoardEffect[]>([]);
  const effectId = useRef(0);

  // Dönüş, önceki hamlenin animasyonu bittikten sonra başlar. `turned`, çizimin
  // şu an hangi yöne baktığıdır (penguenin bakış yönü buna göre düzeltilir).
  const spin = useSharedValue(flipped ? Math.PI : 0);
  const [turned, setTurned] = useState(flipped);
  useEffect(() => {
    const timer = setTimeout(() => {
      setTurned(flipped);
      spin.set(withTiming(flipped ? Math.PI : 0, { duration: FLIP_MS }));
    }, FLIP_DELAY_MS);
    return () => clearTimeout(timer);
  }, [flipped, spin]);

  /** Bekleyen zamanlayıcılar; sıfırlamada ve ekrandan çıkarken iptal edilir. */
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  /** Penguenleri hemen kaydıran işlevler (bkz. BoardPenguin.movers). */
  const movers = useRef(new Map<string, PenguinMover>());
  /** Kayma sürerken yeni dokunuş alınmaz. */
  const busyUntil = useRef(0);
  const stateRef = useRef(state);
  const onFinishedRef = useRef(onFinished);
  const celebrateRef = useRef(celebrate);
  useEffect(() => {
    stateRef.current = state;
    onFinishedRef.current = onFinished;
    celebrateRef.current = celebrate;
  });

  // Ses ve titreşim tek kapıdan: sessiz modda ikisi de kapalı.
  const silentRef = useRef(silent);
  useEffect(() => {
    silentRef.current = silent;
  });
  const sfx = useCallback((name: SoundName) => {
    if (!silentRef.current) audio.play(name);
  }, []);
  const buzz = useCallback((kind: keyof typeof haptics) => {
    if (!silentRef.current) haptics[kind]();
  }, []);

  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);
  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);
  useEffect(() => clearTimers, [clearTimers]);

  const patch = useCallback((id: string, change: Partial<PenguinView>) => {
    setViews((all) => (all[id] ? { ...all, [id]: { ...all[id], ...change } } : all));
  }, []);

  /** Bir efekti hemen gösterir ve bitince kaldırır. */
  const flash = useCallback(
    (kind: BoardEffect['kind'], at: Vec) => {
      const id = ++effectId.current;
      setEffects((all) => [...all, { id, kind, x: at.x, y: at.y }]);
      later(EFFECT_MS, () => setEffects((all) => all.filter((e) => e.id !== id)));
    },
    [later],
  );

  /**
   * "Çarpınca dön" ↻ işareti: kural öğrenilene kadar gösterilir, sonra çıkmaz.
   * Sessiz tahtalar (tanıtım kartları, tur) kuralı anlatır: orada hep gösterilir, sayılmaz.
   */
  const cueTurn = useCallback(
    (at: Vec) => {
      if (silentRef.current) return flash('turn', at);
      const settings = useSettings.getState();
      if (settings.turnCuesShown >= TURN_CUE_LIMIT) return;
      settings.countTurnCue();
      flash('turn', at);
    },
    [flash],
  );

  // --- Sinyali canlandır ---
  useEffect(() => {
    const now = stateRef.current;

    if (signal.kind === 'reset') {
      clearTimers();
      busyUntil.current = 0;
      const fresh = viewsFromState(now);
      // Yeni dalga: penguenler önce görünmez kurulur, sonra belirerek gelir.
      const hidden = Object.fromEntries(
        Object.entries(fresh).map(([id, view]) => [id, { ...view, gone: true }]),
      );
      setViews(signal.appear ? hidden : fresh);
      if (signal.appear) {
        later(60, () => setViews(fresh));
        busyUntil.current = Date.now() + 380;
        sfx('wake');
      }
      setSnakeViews(snakeViewsFromState(now));
      setCells(now.cells);
      setSmoking({});
      setTrail(null);
      setParty(false);
      setResidents(fullIgloos(now));
      setEffects([]);
      return;
    }

    if (signal.kind === 'reject') {
      // Uyuyan ya da önü kapalı penguen: sevimli bir "hayır".
      setViews((all) => {
        const v = all[signal.penguinId];
        return v ? { ...all, [signal.penguinId]: { ...v, nopeTick: v.nopeTick + 1 } } : all;
      });
      sfx('nope');
      buzz('nope');
      return;
    }

    /**
     * Oyun bitti: (istenirse) önce küçük bir dans, sonra `onFinished`.
     * `at`: son animasyonun bittiği an (ms).
     */
    const finishGame = (at: number) => {
      if (!celebrateRef.current) {
        later(at + 150, () => onFinishedRef.current?.());
        return;
      }
      later(at + 150, () => {
        setParty(true);
        buzz('success');
        // Düello: yalnızca kazanan takım sevinir, kaybeden takım tatlı tatlı
        // surat asar. Berabere biten maçta kimse dans etmez.
        const final = stateRef.current;
        if (final.teams.length > 1) {
          const winner = final.result?.winner ?? null;
          setViews((all) => {
            const next = { ...all };
            for (const p of final.penguins) {
              const view = next[p.id];
              if (!view || p.status === 'home' || winner === null) continue;
              next[p.id] =
                p.team === winner ? { ...view, pose: 'dance', mood: 'excited' } : { ...view, mood: 'sad' };
            }
            return next;
          });
        }
      });
      later(at + 150 + PARTY_MS, () => onFinishedRef.current?.());
    };

    /** Yılanlar: penguenin hareketi bittikten (`at` ms) sonra bir hücre ilerler. */
    const moveSnakes = (at: number) => {
      const moves = signal.events.filter((e) => e.type === 'snakeMove');
      if (moves.length === 0) return;
      later(at, () => {
        for (const move of moves) movers.current.get(move.snakeId)?.(move.to.x, move.to.y, SNAKE_MS);
        setSnakeViews((all) => {
          const next = { ...all };
          for (const move of moves) next[move.snakeId] = { x: move.to.x, y: move.to.y, dir: move.dir, moveMs: SNAKE_MS };
          return next;
        });
        sfx('hiss');
      });
    };

    const slide = signal.events.find((e) => e.type === 'slide');
    if (!slide) {
      // Kayma yok: önü kapalı penguen yerinde döndü ("çarpınca dön" kuralı).
      const turn = signal.events.find((e) => e.type === 'turn');
      if (turn) {
        setViews((all) => {
          const v = all[turn.penguinId];
          // Şaşkın bir bakışla döner: "hamle yapıldı" belli olsun (düelloda
          // rakibin yerinde dönmesi yoksa hiçbir şey olmamış gibi görünüyordu).
          return v
            ? { ...all, [turn.penguinId]: { ...v, dir: turn.to, mood: 'surprised', squashTick: v.squashTick + 1 } }
            : all;
        });
        later(OOPS_MS, () => patch(turn.penguinId, { mood: 'happy' }));
        const turned = now.penguins.find((p) => p.id === turn.penguinId);
        if (turned) cueTurn(turned);
        sfx('bump');
        buzz('bump');
        busyUntil.current = Date.now() + 120;
      }
      moveSnakes(120);
      // Maçın son hamlesi yerinde dönme olabilir (hamle sınırı): oyun sonu
      // burada da işlenmeli, yoksa sonuç kartı hiç açılmaz.
      if (signal.events.some((e) => e.type === 'gameOver')) finishGame(250);
      return;
    }
    const id = slide.penguinId;
    const ms = slideMs(slide.distance);
    busyUntil.current = Date.now() + ms;

    // 1) Kayma başlar: animasyon hemen, yeniden çizim beklenmeden. Rüzgâr yolu
    //    kırdıysa kayma düz parçalara bölünür; her köşede yön değişir.
    const legs = slideLegs(slide, signal.events);
    let legFrom = slide.from;
    let legStart = 0;
    legs.forEach((leg, index) => {
      const legMs = (ms * leg.cells) / slide.distance;
      const from = legFrom;
      const go = () => {
        movers.current.get(id)?.(leg.to.x, leg.to.y, legMs);
        patch(id, { x: leg.to.x, y: leg.to.y, moveMs: legMs, dir: leg.dir, pose: 'slide', mood: 'excited' });
        setTrail({ id: signal.id * 16 + index, from, to: leg.to, ms: legMs });
      };
      if (index === 0) go();
      else {
        later(legStart, () => {
          go();
          flash('gust', from);
          sfx('gust');
        });
      }
      legFrom = leg.to;
      legStart += legMs;
    });
    sfx('tap');
    sfx('slide');
    buzz('tap');

    let endsAt = ms;
    for (const event of signal.events) {
      switch (event.type) {
        // 2) Çatlak buz: penguen üstünden ayrıldığı anda kırılır.
        case 'crackBreak':
          later(((event.step + 0.6) / slide.distance) * ms, () => {
            setCells((prev) => {
              const next = [...prev];
              next[event.y * cols + event.x] = 'water';
              return next;
            });
            flash('crack', event);
            sfx('crack');
            buzz('tap');
          });
          break;

        // 3a) Çarpıp durma: ezilme + "oops"; çarptığı penguenle bakışma.
        case 'bump': {
          const other = event.obstacle.kind === 'penguin' ? event.obstacle.penguinId : null;
          later(ms, () => {
            setViews((all) => {
              const next = { ...all };
              const me = next[id];
              if (me) next[id] = { ...me, moveMs: 0, pose: 'idle', mood: 'oops', squashTick: me.squashTick + 1 };
              const them = other ? next[other] : undefined;
              if (other && them && them.pose !== 'sleep') next[other] = { ...them, mood: 'surprised' };
              return next;
            });
            sfx('bump');
            buzz('bump');
          });
          later(ms + OOPS_MS, () => {
            patch(id, { mood: 'happy' });
            if (other) patch(other, { mood: 'happy' });
          });
          endsAt = Math.max(endsAt, ms + 250);
          break;
        }

        // Çarpınca döner: yön oku çarpma anında yeni yönü gösterir.
        // Başının üstünde kısa bir ↻: dönüşün saat yönünde olduğu görülsün.
        case 'turn':
          later(ms + 1, () => {
            patch(id, { dir: event.to });
            cueTurn(slide.to);
          });
          break;

        // Uyuyan penguen çarpılınca şaşkınlıkla uyanır.
        case 'wakeUp':
          later(ms, () => {
            patch(event.penguinId, { pose: 'idle', mood: 'surprised' });
            sfx('wake');
          });
          later(ms + OOPS_MS, () => patch(event.penguinId, { mood: 'happy' }));
          break;

        // 3b) Igloya giriş: kapıda el sallar, içeri girer, bacadan kalp çıkar.
        case 'enterIgloo':
          later(ms, () => {
            patch(id, { moveMs: 0, pose: 'wave', mood: 'happy' });
            sfx('enter');
            buzz('success');
          });
          later(ms + WAVE_MS, () => {
            patch(id, { gone: true });
            setSmoking((s) => ({ ...s, [event.iglooId]: true }));
          });
          later(ms + WAVE_MS + 2600, () => setSmoking((s) => ({ ...s, [event.iglooId]: false })));
          // Igloo dolduysa penguen kapıda görünür: buraya artık kimse giremez.
          if (fullIgloos(now)[event.iglooId]) {
            later(ms + WAVE_MS + 260, () => setResidents((r) => ({ ...r, [event.iglooId]: true })));
          }
          endsAt = Math.max(endsAt, ms + WAVE_MS + 350);
          break;

        // Bataklık kum: çarpmadan, yumuşakça saplanır.
        case 'sink':
          later(ms, () => {
            setViews((all) => {
              const me = all[id];
              return me
                ? { ...all, [id]: { ...me, moveMs: 0, pose: 'idle', mood: 'surprised', squashTick: me.squashTick + 1 } }
                : all;
            });
            flash('sink', event.at);
            sfx('sink');
            buzz('bump');
          });
          later(ms + OOPS_MS, () => patch(id, { mood: 'happy' }));
          endsAt = Math.max(endsAt, ms + 200);
          break;

        // Bölüm bitti: önce küçük bir dans, sonra bitiş kartı.
        case 'gameOver':
          finishGame(endsAt);
          break;
      }
    }
    // Engelsiz duruş (rüzgâr halkası): penguen kayma pozunda kalmasın.
    if (!signal.events.some((e) => e.type === 'bump' || e.type === 'sink' || e.type === 'enterIgloo')) {
      later(ms, () => patch(id, { moveMs: 0, pose: 'idle', mood: 'happy' }));
    }
    moveSnakes(ms);
    // Yalnızca yeni sinyalde çalışır; durum ve geri çağrılar ref'ten okunur.
  }, [signal, cols, patch, flash, cueTurn, later, clearTimers, sfx, buzz]);

  // Yılanların mantıksal durumu görünümle uyuşmuyorsa (ör. tahta başka bir
  // bölümle yeniden kullanıldı) görünüm durumdan kurulur.
  const snakeIds = state.snakes.map((k) => k.id).join();
  useEffect(() => {
    setSnakeViews((all) => (Object.keys(all).join() === snakeIds ? all : snakeViewsFromState(stateRef.current)));
  }, [snakeIds]);

  const handlePress = (e: GestureResponderEvent) => {
    if (Date.now() < busyUntil.current) return;
    const x = Math.floor((e.nativeEvent.locationX - padX) / cell);
    const y = Math.floor((e.nativeEvent.locationY - padTop) / cell);
    const hit = state.penguins.find((p) => p.status !== 'home' && p.x === x && p.y === y);
    if (hit) onTapPenguin(hit.id);
  };

  const defs = new Map(level.penguins.map((p, i) => [p.id ?? `p${i}`, p]));
  // Alttaki satır üsttekinin önünde: çizim sırası y'ye göre.
  const ordered = [...state.penguins].sort((a, b) => (views[a.id]?.y ?? a.y) - (views[b.id]?.y ?? b.y));
  const hinted = hintPenguinId ? views[hintPenguinId] : undefined;
  // Yılanların bir sonraki adımı (oyun bittiyse kıpırdamazlar).
  const upcoming = state.snakes.length > 0 && !state.result ? stepSnakes(state) : [];

  return (
    <Pressable
      // Parmak değdiği anda: kalkmasını beklemek her hamleye fark edilir bir gecikme ekler.
      onPressIn={handlePress}
      accessibilityRole="none"
      style={{ width: cols * cell + padX * 2, height: rows * cell + padTop + padBottom }}
    >
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        {/* Tuvalin içi ayrı bir React ağacı: odak bilgisi içeride yeniden sağlanır. */}
        <SceneFocus.Provider value={focused}>
        <RoundedRect
          x={padX - cell * 0.1}
          y={padTop - cell * 0.1}
          width={cols * cell + cell * 0.2}
          height={rows * cell + cell * 0.2}
          r={cell * 0.26}
          color={palette.frame}
        />
        {cells.map((type, i) => {
          const x = i % cols;
          const y = Math.floor(i / cols);
          return (
            <Tile
              key={i}
              x={padX + x * cell}
              y={padTop + y * cell}
              size={cell}
              type={type === 'rock' ? 'ice' : type}
              alt={(x + y) % 2 === 1}
              biome={biome}
            />
          );
        })}
        {cells.map((type, i) =>
          type === 'rock' ? (
            <RockSprite
              key={`r${i}`}
              x={padX + (i % cols) * cell}
              y={padTop + Math.floor(i / cols) * cell}
              size={cell}
              biome={biome}
              variant={i}
            />
          ) : null,
        )}
        {state.igloos.map((g) => (
          <Flip key={g.id} spin={spin} cx={padX + (g.x + 0.5) * cell} cy={padTop + (g.y + 0.5) * cell}>
            <IglooSprite
              x={padX + g.x * cell}
              y={padTop + g.y * cell}
              size={cell}
              color={iglooColor(g)}
              largeSymbol={largeSymbols}
              smoking={!!smoking[g.id]}
              biome={biome}
            />
          </Flip>
        ))}
        {/* Dolu igloolar: kapıda sahibi durur */}
        {!party &&
          state.igloos
            .filter((g) => residents[g.id])
            .map((g) => (
              <Flip key={`home-${g.id}`} spin={spin} cx={padX + (g.x + 0.5) * cell} cy={padTop + (g.y + 0.5) * cell}>
                <IglooParty
                  x={padX + g.x * cell}
                  y={padTop + g.y * cell}
                  cell={cell}
                  color={iglooColor(g)}
                  largeSymbol={largeSymbols}
                  look={g.team !== null ? teamLooks?.[g.team] : undefined}
                  costume={costume}
                  dancing={false}
                />
              </Flip>
            ))}
        {/*
          Bölüm sonu: igloonun kapısında sahibi dans eder. Düelloda yalnızca
          kazanan takımın penguenleri dans eder; kaybedenler kapıda surat asar,
          berabere biten maçta herkes sakin durur. Boş igloolarda kimse yoktur.
        */}
        {party &&
          state.igloos.filter((g) => g.occupants > 0).map((g) => (
            <Flip key={`party-${g.id}`} spin={spin} cx={padX + (g.x + 0.5) * cell} cy={padTop + (g.y + 0.5) * cell}>
              <IglooParty
                x={padX + g.x * cell}
                y={padTop + g.y * cell}
                cell={cell}
                color={iglooColor(g)}
                largeSymbol={largeSymbols}
                look={g.team !== null ? teamLooks?.[g.team] : undefined}
                costume={costume}
                dancing={state.teams.length === 1 || state.result?.winner === g.team}
                sad={state.teams.length > 1 && state.result?.winner != null && state.result.winner !== g.team}
              />
            </Flip>
          ))}
        {/* Penguenler ve kar zerreleri: tahtanın sol üst köşesine göre konumlanır */}
        <BoardLayer x={padX} y={padTop}>
          {trail && (
            <SnowTrail key={trail.id} from={trail.from} to={trail.to} ms={trail.ms} cell={cell} color={palette.trail} />
          )}
          {/* Yılanlar penguenlerin altında çizilir; okları sıradaki adımı gösterir. */}
          {state.snakes.map((snake, i) => {
            const view = snakeViews[snake.id];
            if (!view) return null;
            const step = upcoming[i];
            return (
              <SnakeSprite
                key={snake.id}
                id={snake.id}
                movers={movers}
                view={view}
                cell={cell}
                next={step?.moved ? step.snake.dir : null}
              />
            );
          })}
          {ordered.map((p) => {
            const view = views[p.id];
            if (!view) return null;
            return (
              <BoardPenguin
                key={p.id}
                id={p.id}
                movers={movers}
                view={view}
                cell={cell}
                character={teamLooks?.[p.team]?.character ?? (defs.get(p.id)?.character as CharacterId | undefined)}
                costume={teamLooks?.[p.team]?.costume ?? costume}
                color={p.color}
                largeSymbol={largeSymbols}
                hinted={hintPenguinId === p.id}
                spin={spin}
                turned={turned}
              />
            );
          })}
        </BoardLayer>
        </SceneFocus.Provider>
      </Canvas>

      {effects.length > 0 && <BoardEffects effects={effects} cell={cell} left={padX} top={padTop} tint={palette} />}

      {showHand && hinted && !hinted.gone && (
        <TapHand left={padX + (hinted.x + 0.5) * cell} top={padTop + (hinted.y + 0.55) * cell} size={cell * 0.6} />
      )}
    </Pressable>
  );
}

/** Çocuklarını (cx, cy) çevresinde `spin` radyan döndürür. */
function Flip({ spin, cx, cy, children }: { spin: SharedValue<number>; cx: number; cy: number; children: ReactNode }) {
  const transform = useDerivedValue(() => [{ rotate: spin.value }]);
  return (
    <Group transform={transform} origin={{ x: cx, y: cy }}>
      {children}
    </Group>
  );
}

/** Yeri sınırlı ve dolmuş igloolar: igloo kimliği → true. */
function fullIgloos(state: GameState): Record<string, boolean> {
  const full: Record<string, boolean> = {};
  for (const g of state.igloos) if (g.capacity !== null && g.occupants >= g.capacity) full[g.id] = true;
  return full;
}

/** Igloonun rengi: tek oyunculuda penguen rengi, düelloda takım rengi. */
function iglooColor(igloo: Igloo): PenguinColor {
  return igloo.color ?? duelTeamColors[igloo.team ?? 0] ?? 'blue';
}

/**
 * Igloonun kapısından çıkıp dans eden küçük penguen. Kapının dibinden
 * esneyerek büyür; igloonun önünde durduğu için kapıdan çıkmış görünür.
 */
function IglooParty({
  x,
  y,
  cell,
  color,
  largeSymbol,
  look,
  costume,
  dancing = true,
  sad = false,
}: {
  x: number;
  y: number;
  cell: number;
  color: PenguinColor;
  largeSymbol: boolean;
  /** Takımın profil pengueni (düello). */
  look?: Avatar;
  /** Takım görünümü yokken giyilen kostüm (macera). */
  costume?: Costume;
  /** Dans etsin mi (bölüm sonu)? Kapalıyken yalnızca kapıda durur. */
  dancing?: boolean;
  /** Surat assın mı (düelloyu kaybeden takım)? */
  sad?: boolean;
}) {
  const pop = useSharedValue(0);
  useEffect(() => {
    pop.set(withSpring(1, { damping: 9, stiffness: 220, mass: 0.6 }));
  }, [pop]);
  const size = cell * 0.62;
  // Büyüme merkezi: kapının eşiği.
  const origin = { x: x + cell / 2, y: y + cell * 0.9 };
  const transform = useDerivedValue(() => [{ scale: pop.value }]);
  return (
    <Group transform={transform} origin={origin}>
      <PenguinSprite
        x={x + (cell - size) / 2}
        y={y + cell * 0.92 - size}
        size={size}
        character={look?.character}
        costume={look?.costume ?? costume}
        color={color}
        pose={dancing ? 'dance' : 'idle'}
        mood={dancing ? 'excited' : sad ? 'sad' : 'happy'}
        largeSymbol={largeSymbol}
      />
    </Group>
  );
}

/** Tuval içinde öteleme. */
function BoardLayer({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return <Group transform={[{ translateX: x }, { translateY: y }]}>{children}</Group>;
}

/** Öğretici: "buraya dokun" eli, hafifçe aşağı yukarı oynar. */
function TapHand({ left, top, size }: { left: number; top: number; size: number }) {
  const bob = useSharedValue(0);
  useEffect(() => {
    bob.set(withRepeat(withSequence(withTiming(1, { duration: 450 }), withTiming(0, { duration: 450 })), -1));
  }, [bob]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: bob.get() * -size * 0.25 }, { scale: 1 - bob.get() * 0.08 }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.hand, { left, top }, style]}>
      <Icon name="hand.point.up.left.fill" size={size} tintColor="#1B2A4A" />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hand: { position: 'absolute' },
});
