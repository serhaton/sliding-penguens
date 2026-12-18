/**
 * Tema girişi. Bileşenler yalnızca `useTheme()` çağırır.
 *
 * Tema seçimi ayarlar deposundan gelir: 'system' ise cihazın açık/koyu
 * tercihini izler, 'day' / 'night' ise kullanıcının seçimi geçerlidir.
 */
import { useContext } from 'react';
import { useColorScheme } from 'react-native';

import { useSettings } from '@/store/settings';

import { BiomeContext, type Biome } from './biome';
import { dayColors, desertDayColors, desertNightColors, nightColors, type ThemeColors } from './colors';

export * from './biome';
export * from './colors';
export * from './device';
export * from './tokens';

export type ThemeName = 'day' | 'night';
export type ThemePreference = 'system' | ThemeName;

export interface Theme {
  name: ThemeName;
  isNight: boolean;
  /** Diyar: buz ya da çöl (bkz. biome.ts). */
  biome: Biome;
  colors: ThemeColors;
}

const themes: Record<Biome, Record<ThemeName, Theme>> = {
  ice: {
    day: { name: 'day', isNight: false, biome: 'ice', colors: dayColors },
    night: { name: 'night', isNight: true, biome: 'ice', colors: nightColors },
  },
  desert: {
    day: { name: 'day', isNight: false, biome: 'desert', colors: desertDayColors },
    night: { name: 'night', isNight: true, biome: 'desert', colors: desertNightColors },
  },
};

/** Tercihi ve cihaz ayarını somut bir temaya çevirir (saf fonksiyon, test edilebilir). */
export function resolveThemeName(
  preference: ThemePreference,
  systemScheme: string | null | undefined,
): ThemeName {
  if (preference !== 'system') return preference;
  return systemScheme === 'dark' ? 'night' : 'day';
}

export function useTheme(): Theme {
  const preference = useSettings((s) => s.theme);
  const playerBiome = useSettings((s) => s.biome);
  const forced = useContext(BiomeContext);
  const systemScheme = useColorScheme();
  return themes[forced ?? playerBiome][resolveThemeName(preference, systemScheme)];
}
