/**
 * Grafik düzeyi: zayıf telefonlarda oyun akıcı kalsın diye "hafif" mod.
 *
 * Hafif modda bekleme animasyonları durur (penguenlerin nefesi ve göz kırpması,
 * bayrak, su, düşen kar). Böylece ekranda bir şey olmadığı sürece hiçbir tuval
 * yeniden çizilmez; kayma, zıplama ve kutlama animasyonları aynen oynar.
 *
 * Neden: Skia tuvali her yeniden çizimde sahnesini ana iş parçacığında kurar.
 * Galaxy A21'de (Helio P35, 3 GB) boşta duran tahta bu yüzden saniyede 12 kare
 * çiziyordu ve ana iş parçacığı %94 doluydu (ölçüm: 2026-11-29).
 *
 * Otomatik seçim belleğe bakar: 4 GB ve altı Android cihazlar hafif başlar.
 * iOS'ta otomatik seçim hep tamdır (desteklenen en eski cihazlar yeterince
 * hızlı); oyuncu Ayarlar'dan her iki platformda da değiştirebilir.
 */
import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { useSettings } from '@/store/settings';

export type GraphicsPreference = 'system' | 'light' | 'full';

/** "4 GB" telefonlar 4 GiB'in biraz altında bildirir; pay bırakılır. */
const LOW_MEMORY_BYTES = 4.5 * 1024 ** 3;

/** Bu cihazda otomatik seçim hafif mod mu? */
export const lowEndDevice =
  Platform.OS === 'android' && Device.totalMemory !== null && Device.totalMemory <= LOW_MEMORY_BYTES;

export function isLightGraphics(preference: GraphicsPreference): boolean {
  return preference === 'light' || (preference === 'system' && lowEndDevice);
}

/** Hafif mod açık mı? Skia tuvalinin içinde de çağrılabilir (bağlam kullanmaz). */
export function useLightGraphics(): boolean {
  return isLightGraphics(useSettings((state) => state.graphics));
}
