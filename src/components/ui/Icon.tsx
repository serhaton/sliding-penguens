/**
 * İkon. Ekranlar expo-symbols'u doğrudan kullanmaz, bunu kullanır:
 *
 *   <Icon name="star.fill" size={s(22)} weight="bold" tintColor={colors.coin} />
 *
 * iOS'ta sistemin SF Symbols seti çizilir (bu dosya). Android'de aynı ad
 * Material Symbols karşılığına çevrilir (Icon.android.tsx). Kullanılabilecek
 * adlar iconGlyphs.ts'tedir.
 */
import { SymbolView, type SymbolWeight } from 'expo-symbols';

import type { IconName } from './iconGlyphs';

export type { IconName } from './iconGlyphs';

export interface IconProps {
  name: IconName;
  /** Kenar uzunluğu (pt). */
  size?: number;
  /** Yalnızca iOS: Android'de ikonlar hep kalın çizilir. */
  weight?: SymbolWeight;
  tintColor?: string;
}

export function Icon({ name, size, weight, tintColor }: IconProps) {
  return <SymbolView name={name} size={size} weight={weight} tintColor={tintColor} />;
}
