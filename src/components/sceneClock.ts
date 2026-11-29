/**
 * Sahne saati: sürekli dönen animasyonların (kar, boşta duran penguen) ortak
 * zaman kaynağı. Skia'nın `useClock`'undan iki farkı var:
 *
 *  - Ekran odakta değilken durur. Yığındaki alt ekranlar (ör. Penguenim açıkken
 *    ana ekran) görünmedikleri hâlde her karede yeniden çizilmez.
 *  - İstenirse seyrek tıklar (`minFrameMs`): yavaş animasyonlar her karede
 *    çizilmek zorunda kalmaz. 120 Hz ekranlı orta sınıf Android telefonlarda
 *    asıl yükü bu kaldırır.
 */
import { createContext, useContext, useEffect } from 'react';
import { useFrameCallback, useSharedValue, type SharedValue } from 'react-native-reanimated';

/** Bu ekran şu an odakta mı? `Screen` sağlar; ekran dışında (açılış, kök katman) hep doğrudur. */
export const SceneFocus = createContext(true);

export function useSceneClock(minFrameMs = 0): SharedValue<number> {
  const focused = useContext(SceneFocus);
  /** Odaktayken geçen toplam süre (ms). */
  const elapsed = useSharedValue(0);
  /** Çizimin okuduğu saat: `minFrameMs`den sık değişmez. */
  const clock = useSharedValue(0);
  const frame = useFrameCallback((info) => {
    'worklet';
    // Duraklamadan dönüşte tek karede büyük bir sıçrama olmasın.
    elapsed.value += Math.min(info.timeSincePreviousFrame ?? 0, 100);
    if (elapsed.value - clock.value >= minFrameMs) clock.value = elapsed.value;
  });
  const { setActive } = frame;
  useEffect(() => setActive(focused), [focused, setActive]);
  return clock;
}
