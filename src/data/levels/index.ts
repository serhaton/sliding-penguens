/**
 * Bölüm kataloğu. Ekranlar bölümlere yalnızca buradan ulaşır.
 *
 * İki kıta, her biri üç macera; her macera 30 bölüm ve üç bölgedir. Zorluk
 * kuralların kendisinden gelir. Antarktika:
 *
 *   Macera 1 — Buz Kıyısı
 *     1–10   A  sabit yön (kimi önce çekeceğim)
 *     11–20  B  çarpınca dön (park et, çarptır)
 *     21–30  C  dalgalar (aynı tahtada art arda gelen gruplar; uzun bölümler)
 *   Macera 2 — Çatlak Buz (üstünden bir kez geçilir, sonra suya döner)
 *     31–40  A  iki penguen      41–50  B  park + üç penguen      51–60  C  dalgalar
 *   Macera 3 — Uyuyan Penguen (çarpılınca uyanır; uyurken engeldir)
 *     61–70  A  bir uykucu       71–80  B  çatlakla, iki uykucu    81–90  C  dalgalar
 *
 * Çöl (bölüm numaraları Antarktika'dan devam eder):
 *
 *   Macera 4 — Bataklık Kum (üstüne gelen penguen durur)
 *     91–100  A  iki penguen     101–110  B  geniş tahta, üç penguen   111–120  C  dalgalar
 *   Macera 5 — Rüzgâr (karoya giren penguen okun yönüne döner, kaymayı sürdürür)
 *     121–130 A  iki penguen     131–140  B  kumla, üç penguen         141–150  C  dalgalar
 *   Macera 6 — Yılan (her hamleden sonra bir hücre ilerleyen engel)
 *     151–160 A  bir yılan       161–170  B  rüzgârla, iki yılan       171–180  C  dalgalar
 *
 * Her mekaniğin ilk bölümleri elle yazılmış öğreticidir (handmade.ts), gerisi
 * üreticiden gelir (world*.json; `npm run levels:generate`).
 * Bölüm numaraları burada, sıraya göre verilir.
 */
import type { LevelDef, PenguinColor } from '@/engine';
import type { TranslationKey } from '@/i18n';

import { handmade2A, handmade3A, handmade4A, handmade5A, handmade6A, handmadeA, handmadeB } from './handmade';
import w1a from './world1-a.json';
import w1b from './world1-b.json';
import w1c from './world1-c.json';
import w2a from './world2-a.json';
import w2b from './world2-b.json';
import w2c from './world2-c.json';
import w3a from './world3-a.json';
import w3b from './world3-b.json';
import w3c from './world3-c.json';
import w4a from './world4-a.json';
import w4b from './world4-b.json';
import w4c from './world4-c.json';
import w5a from './world5-a.json';
import w5b from './world5-b.json';
import w5c from './world5-c.json';
import w6a from './world6-a.json';
import w6b from './world6-b.json';
import w6c from './world6-c.json';

/** Bir maceranın bölgesi: adı, haritadaki rengi ve bölümleri. */
export interface LevelSection {
  /** Macera numarası (bölüm verisindeki `world`). */
  episode: number;
  key: 'A' | 'B' | 'C';
  /** Haritada bölgenin ilk düğümünün üstünde yazan ad. */
  titleKey: TranslationKey;
  /** Haritada bu bölgenin düğüm rengi. */
  color: PenguinColor;
  /** Bu bölgenin ilk seviyesinden önce tanıtılacak mekanik. */
  intro?: string;
  levels: LevelDef[];
}

const generated = (data: unknown) => data as LevelDef[];

const sections: LevelSection[] = [
  { episode: 1, key: 'A', titleKey: 'map.sectionA', color: 'blue', levels: [...handmadeA, ...generated(w1a)] },
  { episode: 1, key: 'B', titleKey: 'map.sectionB', color: 'purple', intro: 'turn', levels: [...handmadeB, ...generated(w1b)] },
  { episode: 1, key: 'C', titleKey: 'map.sectionC', color: 'green', intro: 'waves', levels: generated(w1c) },
  { episode: 2, key: 'A', titleKey: 'map.section2A', color: 'orange', intro: 'cracked', levels: [...handmade2A, ...generated(w2a)] },
  { episode: 2, key: 'B', titleKey: 'map.section2B', color: 'yellow', levels: generated(w2b) },
  { episode: 2, key: 'C', titleKey: 'map.section2C', color: 'blue', levels: generated(w2c) },
  { episode: 3, key: 'A', titleKey: 'map.section3A', color: 'red', intro: 'sleep', levels: [...handmade3A, ...generated(w3a)] },
  { episode: 3, key: 'B', titleKey: 'map.section3B', color: 'purple', levels: generated(w3b) },
  { episode: 3, key: 'C', titleKey: 'map.section3C', color: 'green', levels: generated(w3c) },
  // --- Çöl ---
  { episode: 4, key: 'A', titleKey: 'map.section4A', color: 'orange', intro: 'quicksand', levels: [...handmade4A, ...generated(w4a)] },
  { episode: 4, key: 'B', titleKey: 'map.section4B', color: 'red', levels: generated(w4b) },
  { episode: 4, key: 'C', titleKey: 'map.section4C', color: 'yellow', levels: generated(w4c) },
  { episode: 5, key: 'A', titleKey: 'map.section5A', color: 'green', intro: 'wind', levels: [...handmade5A, ...generated(w5a)] },
  { episode: 5, key: 'B', titleKey: 'map.section5B', color: 'blue', levels: generated(w5b) },
  { episode: 5, key: 'C', titleKey: 'map.section5C', color: 'orange', levels: generated(w5c) },
  { episode: 6, key: 'A', titleKey: 'map.section6A', color: 'purple', intro: 'snake', levels: [...handmade6A, ...generated(w6a)] },
  { episode: 6, key: 'B', titleKey: 'map.section6B', color: 'red', levels: generated(w6b) },
  { episode: 6, key: 'C', titleKey: 'map.section6C', color: 'green', levels: generated(w6c) },
];

/** Sıra numarası verilmiş, tanıtımı işaretlenmiş bölgeler. */
export const levelSections: readonly (LevelSection & { first: number })[] = (() => {
  let next = 1;
  return sections.map((section) => {
    const first = next;
    const levels = section.levels.map((level, i) => ({
      ...level,
      id: String(first + i),
      world: section.episode,
      ...(i === 0 && section.intro ? { intro: section.intro } : {}),
    }));
    next += levels.length;
    return { ...section, levels, first };
  });
})();

export const levels: readonly LevelDef[] = levelSections.flatMap((section) => section.levels);

/**
 * Tasarım kuralı: ilk bu kadar bölümde çıkmaz yok (Macera 1'in A ve B bölgeleri). Oyuncu hangi sırayla
 * dokunursa dokunsun bölüm bitirilebilir kalır; yanlış sıra yalnızca hamle
 * (yıldız) kaybettirir. Kilitlenme tuzakları ancak bundan sonra, ölçülü gelir
 * ve oyun çıkmazı fark edip "geri al" der. Testler bu sayıyı kullanır.
 */
export const FORGIVING_LEVELS = 19;

/**
 * Yıldız kapısı: bir bölgeden sonrakine geçmek için o bölgede toplanması gereken
 * yıldız oranı (0–1; bölge 10 bölüm, en çok 30 yıldız). Oyuncu eksik yıldızlarını
 * tamamlamak için bölümleri yeniden oynar.
 *
 * Eşik bölge türüne göredir, çünkü 3 yıldızın bedeli çok farklıdır:
 *  - A ve B (tek tahta): 3 yıldız 6–14 hamleyi hatasız yapmaktır → 30'da 27.
 *  - C (dalgalı): 30–50 hamlenin tamamı hatasız olmalıdır → 30'da 21.
 * Sayılar oyuncu benzetimiyle seçildi (1.3.0): her kapı aşağı yukarı aynı emeği
 * ister. Gerçek veri (ölçümdeki `gate_blocked`) gelince yeniden ayarlanır.
 */
export const GATE_STAR_RATIO: Readonly<Record<LevelSection['key'], number>> = { A: 0.9, B: 0.9, C: 0.7 };

/** `key` türündeki `count` bölümlük bir bölgeden çıkmak için gereken yıldız. */
export function gateStars(key: LevelSection['key'], count: number): number {
  return Math.ceil(count * 3 * GATE_STAR_RATIO[key]);
}

/** Bölümün bölgesi (macera + A/B/C); bulunamazsa undefined. */
export function sectionOf(id: string): (LevelSection & { first: number }) | undefined {
  return levelSections.find((section) => section.levels.some((level) => level.id === id));
}

export function getLevel(id: string): LevelDef | undefined {
  return levels.find((level) => level.id === id);
}

/** Bölümün sıra numarası (1'den başlar); bulunamazsa 0. */
export function levelNumber(id: string): number {
  return levels.findIndex((level) => level.id === id) + 1;
}

/** Sıradaki bölüm; sonuncuysa undefined. */
export function nextLevel(id: string): LevelDef | undefined {
  const index = levels.findIndex((level) => level.id === id);
  return index >= 0 ? levels[index + 1] : undefined;
}
