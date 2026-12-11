/**
 * Oyunda kullanılan ikonlar. Ad, iOS'un SF Symbols adıdır; karşısındaki değer
 * aynı ikonun Android'deki Material Symbols karşılığıdır (bkz. Icon.android.tsx).
 *
 * Yeni bir ikon kullanmak için buraya bir satır eklenir: `Icon` yalnızca bu
 * tablodaki adları kabul eder, böylece Android'de karşılığı olmayan bir ikon
 * derlemede yakalanır.
 *
 * `code`: Material Symbols yazı tipindeki karakter kodu (expo-symbols'un
 * symbols.json dosyasından). `outline`: dolgusuz çizilir.
 */
import type { SFSymbol } from 'expo-symbols';

interface Glyph {
  /** Material Symbols adı (yalnızca okunabilirlik için). */
  material: string;
  code: number;
  outline?: boolean;
}

export const iconGlyphs = {
  'chevron.left': { material: 'chevron_left', code: 0xe5cb },
  'chevron.right': { material: 'chevron_right', code: 0xe5cc },
  'arrow.up.right': { material: 'north_east', code: 0xf1e1 },
  'arrow.clockwise': { material: 'refresh', code: 0xe5d5 },
  'arrow.counterclockwise': { material: 'replay', code: 0xe042 },
  'arrow.uturn.backward': { material: 'undo', code: 0xe166 },
  'arrow.triangle.2.circlepath': { material: 'sync', code: 0xe627 },
  'square.and.arrow.up': { material: 'ios_share', code: 0xe6b8 },
  'star.fill': { material: 'star', code: 0xe838 },
  'house.fill': { material: 'home', code: 0xe88a },
  'flame.fill': { material: 'local_fire_department', code: 0xef55 },
  'play.fill': { material: 'play_arrow', code: 0xe037 },
  'play.rectangle.fill': { material: 'smart_display', code: 0xf06a },
  'trophy.fill': { material: 'trophy', code: 0xe71a },
  trophy: { material: 'trophy', code: 0xe71a, outline: true },
  'lock.fill': { material: 'lock', code: 0xe897 },
  'checkmark.circle.fill': { material: 'check_circle', code: 0xe86c },
  'xmark.circle.fill': { material: 'cancel', code: 0xe5c9 },
  'exclamationmark.triangle.fill': { material: 'warning', code: 0xe002 },
  'bell.fill': { material: 'notifications', code: 0xe7f4 },
  'equal.circle.fill': { material: 'equal', code: 0xf77b },
  'person.crop.circle.fill': { material: 'account_circle', code: 0xe853 },
  'person.2.fill': { material: 'group', code: 0xe7ef },
  'map.fill': { material: 'map', code: 0xe55b },
  'bag.fill': { material: 'shopping_bag', code: 0xf1cc },
  'cart.fill': { material: 'shopping_cart', code: 0xe8cc },
  'gift.fill': { material: 'featured_seasonal_and_gifts', code: 0xef91 },
  'lightbulb.fill': { material: 'lightbulb', code: 0xe0f0 },
  'gamecontroller.fill': { material: 'sports_esports', code: 0xea28 },
  'tshirt.fill': { material: 'apparel', code: 0xef7b },
  'hand.point.up.left.fill': { material: 'touch_app', code: 0xe913 },
  'puzzlepiece.fill': { material: 'extension', code: 0xe87b },
  'location.fill': { material: 'near_me', code: 0xe569 },
  'gearshape.fill': { material: 'settings', code: 0xe8b8 },
  sparkles: { material: 'auto_awesome', code: 0xe65f },
  rosette: { material: 'military_tech', code: 0xea3f },
  'list.number': { material: 'format_list_numbered', code: 0xe242 },
  globe: { material: 'language', code: 0xe894, outline: true },
  calendar: { material: 'calendar_month', code: 0xebcc, outline: true },
  desktopcomputer: { material: 'desktop_windows', code: 0xe30c, outline: true },
} as const satisfies Partial<Record<SFSymbol, Glyph>>;

export type IconName = keyof typeof iconGlyphs;
