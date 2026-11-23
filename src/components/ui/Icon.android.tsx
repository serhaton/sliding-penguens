/**
 * İkonun Android yüzü: SF Symbols adı Material Symbols karakterine çevrilir ve
 * uygulamaya gömülü yazı tipiyle çizilir (app.json → expo-font eklentisi), bu
 * yüzden açılışta yükleme beklemesi olmaz. Ortak sözleşme için bkz. Icon.tsx.
 */
import { Text, View } from 'react-native';

import type { IconProps } from './Icon';
import { iconGlyphs } from './iconGlyphs';

/** Gömülü yazı tipleri: Android'de aile adı dosyanın adıdır. */
const FILLED = 'MaterialSymbols_700Bold_Filled';
const OUTLINE = 'MaterialSymbols_700Bold';

export function Icon({ name, size = 24, tintColor }: IconProps) {
  const glyph: { code: number; outline?: boolean } = iconGlyphs[name];
  return (
    <View style={{ width: size, height: size }}>
      <Text
        allowFontScaling={false}
        importantForAccessibility="no"
        style={{
          fontFamily: glyph.outline ? OUTLINE : FILLED,
          color: tintColor,
          fontSize: size,
          lineHeight: size,
          includeFontPadding: false,
          textAlign: 'center',
        }}
      >
        {String.fromCharCode(glyph.code)}
      </Text>
    </View>
  );
}
