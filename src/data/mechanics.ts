/**
 * Mekanik tanıtımları. Yeni bir kural ilk kez geldiğinde, o bölümden önce kısa
 * ve yazısız bir gösterim oynar: küçük bir tahtada gerçek motor ve gerçek
 * animasyonlarla, kuralı gösteren birkaç hamle döngü hâlinde tekrarlanır.
 *
 * Yeni bir mekanik eklemek için: buraya bir gösterim bölümü ve hamle dizisi
 * yaz, sonra o mekaniğin ilk bölümüne `intro` olarak ver (data/levels/index.ts).
 */
import type { LevelDef } from '@/engine';
import type { TranslationKey } from '@/i18n';
import type { Biome } from '@/theme/biome';

export type MechanicId = 'turn' | 'waves' | 'cracked' | 'sleep' | 'quicksand' | 'wind' | 'snake';

export interface MechanicIntro {
  id: MechanicId;
  /** Kısa başlık (iki üç kelime). Anlatımı animasyon yapar. */
  titleKey: TranslationKey;
  /** Gösterim tahtasının görünümü (verilmezse buz). */
  biome?: Biome;
  /** Gösterim tahtası. */
  demo: LevelDef;
  /** Sırayla dokunulacak penguenler. */
  script: string[];
}

export const mechanics: Record<MechanicId, MechanicIntro> = {
  // Çarpınca dön: kayaya çarpar, aşağı döner, yuvasına iner.
  turn: {
    id: 'turn',
    titleKey: 'intro.turn',
    demo: {
      id: 'intro-turn',
      rules: { turnOnBump: true },
      grid: ['....', '...#', '....', '....'],
      penguins: [{ id: 'piti', character: 'piti', color: 'blue', dir: 'right', x: 0, y: 1 }],
      igloos: [{ color: 'blue', x: 2, y: 3 }],
    },
    script: ['piti', 'piti'],
  },

  // Dalgalar: biri yuvaya girince yenisi gelir.
  waves: {
    id: 'waves',
    titleKey: 'intro.waves',
    demo: {
      id: 'intro-waves',
      grid: ['....', '....', '....'],
      penguins: [{ id: 'piti', character: 'piti', color: 'blue', dir: 'right', x: 0, y: 1 }],
      igloos: [
        { color: 'blue', x: 3, y: 1 },
        { color: 'red', x: 1, y: 0 },
      ],
      waves: [[{ id: 'nar', character: 'nar', color: 'red', dir: 'up', x: 1, y: 2 }]],
    },
    script: ['piti', 'nar'],
  },

  // Çatlak buz: Nar geçince buz kırılır; Pıtı suyun önünde durur, dönüp yuvasına iner.
  cracked: {
    id: 'cracked',
    titleKey: 'intro.cracked',
    demo: {
      id: 'intro-cracked',
      rules: { turnOnBump: true },
      grid: ['.....', '..+..', '.....'],
      penguins: [
        { id: 'nar', character: 'nar', color: 'red', dir: 'up', x: 2, y: 2 },
        { id: 'piti', character: 'piti', color: 'blue', dir: 'right', x: 0, y: 1 },
      ],
      igloos: [
        { color: 'red', x: 2, y: 0 },
        { color: 'blue', x: 1, y: 2 },
      ],
    },
    script: ['nar', 'piti', 'piti'],
  },

  // Uyuyan penguen: Pıtı çarpınca Nar uyanır; ikisi de yuvasına gider.
  sleep: {
    id: 'sleep',
    titleKey: 'intro.sleep',
    demo: {
      id: 'intro-sleep',
      rules: { turnOnBump: true },
      grid: ['....', '....', '....'],
      penguins: [
        { id: 'piti', character: 'piti', color: 'blue', dir: 'right', x: 0, y: 1 },
        { id: 'nar', character: 'nar', color: 'red', dir: 'up', x: 3, y: 1, asleep: true },
      ],
      igloos: [
        { color: 'blue', x: 2, y: 2 },
        { color: 'red', x: 3, y: 0 },
      ],
    },
    script: ['piti', 'nar', 'piti'],
  },

  // Bataklık kum: Pıtı kuma saplanıp durur, ikinci dokunuşta yuvasına varır.
  quicksand: {
    id: 'quicksand',
    titleKey: 'intro.quicksand',
    biome: 'desert',
    demo: {
      id: 'intro-quicksand',
      rules: { turnOnBump: true },
      grid: ['.....', '..:..', '.....'],
      penguins: [{ id: 'piti', character: 'piti', color: 'blue', dir: 'right', x: 0, y: 1 }],
      igloos: [{ color: 'blue', x: 4, y: 1 }],
    },
    script: ['piti', 'piti'],
  },

  // Rüzgâr: Pıtı rüzgâr karosunda aşağı döner ve durmadan yuvasına iner.
  wind: {
    id: 'wind',
    titleKey: 'intro.wind',
    biome: 'desert',
    demo: {
      id: 'intro-wind',
      rules: { turnOnBump: true },
      grid: ['..v.', '....', '....'],
      penguins: [{ id: 'piti', character: 'piti', color: 'blue', dir: 'right', x: 0, y: 0 }],
      igloos: [{ color: 'blue', x: 2, y: 2 }],
    },
    script: ['piti'],
  },

  // Yılan: Pıtı'nın yolunu kesiyor. Nar oynayınca yılan bir adım ilerler, yol açılır.
  snake: {
    id: 'snake',
    titleKey: 'intro.snake',
    biome: 'desert',
    demo: {
      id: 'intro-snake',
      rules: { turnOnBump: true },
      grid: ['....', '....', '....'],
      penguins: [
        { id: 'piti', character: 'piti', color: 'blue', dir: 'right', x: 0, y: 1 },
        { id: 'nar', character: 'nar', color: 'red', dir: 'right', x: 0, y: 0 },
      ],
      igloos: [
        { color: 'blue', x: 3, y: 1 },
        { color: 'red', x: 3, y: 0 },
      ],
      snakes: [{ id: 'yilan', x: 2, y: 1, dir: 'down' }],
    },
    script: ['nar', 'piti'],
  },
};

export function getMechanic(id: string | undefined): MechanicIntro | undefined {
  return id ? mechanics[id as MechanicId] : undefined;
}
