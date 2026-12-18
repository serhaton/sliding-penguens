/**
 * Oyunun büyük yapısı: Kıta → Episode → Bölüm.
 *
 *  - Kıta: haritası ve konsepti olan büyük paket (Antarktika ve Çöl; her biri
 *    90 bölüm). Her kıtanın kendi görünümü (`biome`) vardır: oyuncu o kıtadayken
 *    ekran zeminleri, tahta ve harita o görünüme bürünür (bkz. theme/biome.ts).
 *    Yeni kıtalar kendi konseptleriyle bu listeye eklenir.
 *  - Episode: 30 bölümlük grup. Her episode yeni bir mekanik getirir ve kıta
 *    haritasında bir bölgeyi kaplar.
 *  - Bölüm: tek bir bulmaca.
 *
 * Bölümleri henüz hazır olmayan episode'lar da burada durur: haritada kilitli
 * bölge olarak görünürler, oyuncu devamının geleceğini bilir.
 *
 * Not: bölüm verisindeki `world` alanı (LevelDef.world) episode numarasıdır;
 * motor ve üretici o adı kullanmaya devam ediyor.
 */
import type { PenguinColor } from '@/engine/types';
import type { TranslationKey } from '@/i18n';
import type { Biome } from '@/theme/biome';

export interface Episode {
  /** Kıta içinde 1'den başlar; bölüm verisindeki `world` alanıyla aynı. */
  id: number;
  titleKey: TranslationKey;
  /** Bu episode'daki bölüm sayısı (bölümleri hazır olmasa da haritada yer ayrılır). */
  levelCount: number;
  /** Haritadaki bölgenin rengi. */
  color: PenguinColor;
}

export type ContinentId = 'antarctica' | 'desert';

export interface Continent {
  id: ContinentId;
  titleKey: TranslationKey;
  /** Kıtanın görünümü: zemin, tahta ve harita renkleri. */
  biome: Biome;
  episodes: readonly Episode[];
}

export const LEVELS_PER_EPISODE = 30;

export const antarctica: Continent = {
  id: 'antarctica',
  titleKey: 'map.antarctica',
  biome: 'ice',
  episodes: [
    { id: 1, titleKey: 'map.episode1', levelCount: LEVELS_PER_EPISODE, color: 'blue' },
    { id: 2, titleKey: 'map.episode2', levelCount: LEVELS_PER_EPISODE, color: 'orange' },
    { id: 3, titleKey: 'map.episode3', levelCount: LEVELS_PER_EPISODE, color: 'red' },
  ],
};

/**
 * Çöl: penguenler Antarktika'dan sonra kumlara geçer. Buz yerine kum, kaya
 * yerine kaktüs, su yerine vaha, iglo yerine çadır; üç yeni kural.
 */
export const desert: Continent = {
  id: 'desert',
  titleKey: 'map.desert',
  biome: 'desert',
  episodes: [
    { id: 4, titleKey: 'map.episode4', levelCount: LEVELS_PER_EPISODE, color: 'orange' },
    { id: 5, titleKey: 'map.episode5', levelCount: LEVELS_PER_EPISODE, color: 'green' },
    { id: 6, titleKey: 'map.episode6', levelCount: LEVELS_PER_EPISODE, color: 'purple' },
  ],
};

/** Bütün kıtalar, açılma sırasıyla. */
export const continents: readonly Continent[] = [antarctica, desert];

export function getContinent(id: string | undefined): Continent {
  return continents.find((continent) => continent.id === id) ?? antarctica;
}

/** Macera numarasından (bölüm verisindeki `world`) kıta. Bilinmiyorsa Antarktika. */
export function continentOfWorld(world: number | undefined): Continent {
  return continents.find((continent) => continent.episodes.some((episode) => episode.id === world)) ?? antarctica;
}

/** Kıtanın ilk bölümünün sıra numarası (1'den başlar). */
export function firstLevelNumber(continent: Continent): number {
  let first = 1;
  for (const other of continents) {
    if (other.id === continent.id) break;
    first += other.episodes.reduce((sum, episode) => sum + episode.levelCount, 0);
  }
  return first;
}
