/**
 * Görünüm (biome): oyunun hangi diyarda geçtiği. Renk paletini, ekran zeminini,
 * tahtanın parçalarını ve haritayı belirler.
 *
 *  - ice: Antarktika (kar, buz, iglo).
 *  - desert: Çöl (kum, kaktüs, vaha, çadır).
 *
 * Hangisinin geçerli olduğu:
 *  1. Bir ekran kendi görünümünü dayatabilir (`BiomeProvider`): bölüm ekranı
 *     oynanan bölümün kıtasını, harita gösterilen kıtayı verir. Böylece çöle
 *     geçmiş oyuncu eski bir Antarktika bölümünü yine buzda oynar.
 *  2. Dayatma yoksa oyuncunun bulunduğu kıta geçerlidir (ayarlar deposundaki
 *     `biome`; ilerleme değiştikçe kök yerleşim günceller).
 *
 * Skia tuvalinin içi ayrı bir React ağacıdır: bağlam oraya geçmez. Tuval içinde
 * çizilen parçalar görünümü özellik (prop) olarak alır.
 */
import { createContext, createElement, type ReactNode } from 'react';

export type Biome = 'ice' | 'desert';

export const BiomeContext = createContext<Biome | null>(null);

/** Altındaki ekran parçalarına bu görünümü dayatır. */
export function BiomeProvider({ biome, children }: { biome: Biome; children: ReactNode }) {
  return createElement(BiomeContext.Provider, { value: biome }, children);
}
