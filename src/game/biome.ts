/**
 * Oyuncunun bulunduğu kıta ve görünümü (buz / çöl).
 *
 * Oyuncu, sıradaki bölümünün kıtasındadır. Tek istisna: yeni kıtanın ilk
 * bölümünün önündeki yıldız kapısı henüz açılmadıysa oyuncu hâlâ önceki
 * kıtadadır (çöle ayak basmadan ekranlar kuma dönmez).
 */
import { useEffect } from 'react';

import { continentOfWorld, continents, firstLevelNumber, type Continent } from '@/data/continents';
import { getLevel } from '@/data/levels';
import { useSettings } from '@/store/settings';

import { useProgress, type Progress } from './progress';

export function playerContinent(progress: Pick<Progress, 'currentId' | 'currentNumber' | 'gate'>): Continent {
  const continent = continentOfWorld(getLevel(progress.currentId)?.world);
  const index = continents.indexOf(continent);
  const atDoor = progress.gate?.levelId === progress.currentId && progress.currentNumber === firstLevelNumber(continent);
  return atDoor && index > 0 ? continents[index - 1]! : continent;
}

/** Oyuncunun kıtası; ilerleme değişince yeniden hesaplanır. */
export function usePlayerContinent(): Continent {
  return playerContinent(useProgress());
}

/**
 * Kök yerleşimde bir kez kullanılır: ayarlardaki görünümü ilerlemeyle eşit tutar.
 * Ekranlar görünümü `useTheme()` üzerinden okur.
 */
export function usePlayerBiomeSync(): void {
  const biome = usePlayerContinent().biome;
  const setBiome = useSettings((s) => s.setBiome);
  useEffect(() => setBiome(biome), [biome, setBiome]);
}
