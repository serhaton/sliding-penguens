/**
 * Oyuncunun bölümlerdeki ilerlemesi.
 *
 * Ayrı bir kayıt tutulmaz: ilerleme, cüzdandaki yıldız tablosundan türetilir
 * (bölüm kimliği → en yüksek yıldız). O tablo iCloud'la eşitlendiği için
 * ilerleme de cihazlar arasında kendiliğinden taşınır ve coinlerle asla
 * çelişmez.
 *
 * Buradaki fonksiyonlar saftır (test edilebilir); ekranlar `useProgress()`
 * kancasını kullanır.
 */
import { gateStars, levels as allLevels, levelSections } from '@/data/levels';
import { useWallet, wallet } from '@/economy/wallet';
import type { LevelDef } from '@/engine';
import { useSettings } from '@/store/settings';

export type StarTable = Readonly<Record<string, number>>;

/** Haritadaki bir düğümün durumu. */
export type NodeStatus = 'done' | 'current' | 'locked';

/** Yıldız kapısı: sıradaki bölge, önceki bölgede yeterli yıldız toplanınca açılır. */
export interface Gate {
  /** Kapının önünde beklenen bölüm (yeni bölgenin ilk bölümü). */
  levelId: string;
  /** Yıldız toplanacak (önceki) bölgenin ilk ve son bölüm numarası. */
  from: number;
  to: number;
  /** O bölgede toplanan ve gereken yıldız. */
  have: number;
  need: number;
}

/** Bir bölge: ilk bölümünün numarası (1'den başlar) ve bölüm sayısı. */
export interface SectionSpan {
  first: number;
  count: number;
  /** Bu bölgeden sonrakine geçmek için burada toplanması gereken yıldız. */
  need: number;
}

export interface GateOptions {
  sections: readonly SectionSpan[];
  /**
   * Bu numaraya kadarki bölümler kapıdan muaf: kapılar gelmeden önce oyuncunun
   * zaten ulaştığı yer. Kimsenin açık bölümü sonradan kilitlenmez.
   */
  freeUntil: number;
}

export interface Progress {
  /** Sıradaki oynanacak bölüm (hepsi bittiyse sonuncusu). */
  currentId: string;
  /** Sıradaki bölümün numarası (1'den başlar). */
  currentNumber: number;
  /** Hiç bölüm bitirilmemiş: ilk açılış. */
  fresh: boolean;
  /** Bütün bölümler bitti. */
  allDone: boolean;
  /** Sıradaki bölüm bir yıldız kapısının ardındaysa kapı; değilse `null`. */
  gate: Gate | null;
  totalStars: number;
  maxStars: number;
  starsOf: (levelId: string) => number;
  statusOf: (levelId: string) => NodeStatus;
}

export function computeProgress(
  stars: StarTable,
  levels: readonly LevelDef[] = allLevels,
  gates?: GateOptions,
): Progress {
  const starsOf = (id: string) => Math.min(3, Math.max(0, Math.floor(stars[id] ?? 0)));
  // İlk bitirilmemiş bölüm. Sıra atlanamaz: önceki bitmeden sonraki açılmaz.
  const firstOpen = levels.findIndex((level) => starsOf(level.id) === 0);
  const allDone = firstOpen === -1;
  const currentIndex = allDone ? levels.length - 1 : firstOpen;
  const currentId = levels[currentIndex]?.id ?? '';

  // Yıldız kapısı: sıradaki bölüm bir bölgenin ilk bölümüyse ve önceki bölgede
  // yeterli yıldız yoksa. Bölgeye bir kez girildiyse (ilk bölümü bitti) kapı kalkar.
  let gate: Gate | null = null;
  if (gates && !allDone && currentIndex + 1 > gates.freeUntil) {
    const at = gates.sections.findIndex((section) => section.first === currentIndex + 1);
    const before = at > 0 ? gates.sections[at - 1] : undefined;
    if (before) {
      const have = levels
        .slice(before.first - 1, before.first - 1 + before.count)
        .reduce((sum, level) => sum + starsOf(level.id), 0);
      if (have < before.need) {
        gate = { levelId: currentId, from: before.first, to: before.first + before.count - 1, have, need: before.need };
      }
    }
  }

  return {
    gate,
    currentId,
    currentNumber: currentIndex + 1,
    fresh: firstOpen === 0,
    allDone,
    totalStars: levels.reduce((sum, level) => sum + starsOf(level.id), 0),
    maxStars: levels.length * 3,
    starsOf,
    statusOf: (id) => {
      const index = levels.findIndex((level) => level.id === id);
      if (index < 0 || index > currentIndex) return 'locked';
      if (index === currentIndex && !allDone) return 'current';
      return 'done';
    },
  };
}

/** İlerleme; yıldızlar değişince (bu cihazda ya da iCloud'dan) yeniden hesaplanır. */
const SECTION_SPANS: readonly SectionSpan[] = levelSections.map((section) => ({
  first: section.first,
  count: section.levels.length,
  need: gateStars(section.key, section.levels.length),
}));

/** Kapı ayarı. Muafiyet henüz kaydedilmediyse (-1) kapı uygulanmaz. */
export function gateOptions(freeUntil: number): GateOptions | undefined {
  return freeUntil < 0 ? undefined : { sections: SECTION_SPANS, freeUntil };
}

export function useProgress(): Progress {
  const { state } = useWallet();
  const freeUntil = useSettings((s) => s.gateFreeUntil);
  return computeProgress(state.stars, allLevels, gateOptions(freeUntil));
}

/** Kancasız: o anki cüzdan ve ayarlardan ilerleme (olay işleyicilerinde). */
export function progressOf(stars: StarTable): Progress {
  return computeProgress(stars, allLevels, gateOptions(useSettings.getState().gateFreeUntil));
}

/** Bulut eşitlemesi en fazla bu kadar beklenir; sonra eldeki ilerlemeyle kaydedilir. */
const GATE_STAMP_WAIT_MS = 6000;

/**
 * Kapı muafiyetini bir kez kaydeder: kapılar gelmeden önce oyuncunun ulaştığı
 * bölüm. Önce bulutla eşitlenir ki yeniden kurulumda eski ilerleme de sayılsın.
 * Yeni oyuncuda bu 1'dir: bütün kapılar geçerlidir.
 */
export function stampGateExemption(): void {
  if (useSettings.getState().gateFreeUntil >= 0) return;
  const stamp = () =>
    useSettings.getState().stampGateFree(computeProgress(wallet().getSnapshot().state.stars).currentNumber);
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, GATE_STAMP_WAIT_MS));
  void Promise.race([wallet().sync().catch(() => undefined), timeout]).then(stamp);
}
