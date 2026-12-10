/**
 * Penguen kalıplarını şeffaf PNG olarak dışa aktaran sahne (geliştirici aracı).
 * Tanıtım videosunun çizimleri buradan alınır (scripts/promo/export-sprites.py):
 * betik yerel sunucuda bir istek listesi sunar, bu ekran her isteği dondurulmuş
 * bir saatle çizer, tuvalin görüntüsünü alır ve sunucuya geri yollar.
 *
 *   pengolo://dev/sprites
 *
 * Liste: http://localhost:8799/sprites.json → [{ name, character, mood, pose, direction, costume, t }]
 */
import { Canvas, useCanvasRef } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { PenguinSprite, type PenguinLook } from '@/components/penguin';

const SERVER = 'http://localhost:8799';
/** Penguenin kenarı (pt); şapka, zıplama ve yıldızlar için çevresinde pay bırakılır. */
const SIZE = 300;
const PAD = 0.4;

interface SpriteRequest extends PenguinLook {
  name: string;
  /** Saatin değeri (ms): kayma ve göz kırpma gibi hareketlerin anı. */
  t?: number;
}

export default function SpriteExport() {
  const [queue, setQueue] = useState<SpriteRequest[] | null>(null);
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState('bekleniyor');
  const ref = useCanvasRef();
  const clock = useSharedValue(0);

  useEffect(() => {
    fetch(`${SERVER}/sprites.json?t=${Date.now()}`)
      .then((response) => response.json())
      .then((list: SpriteRequest[]) => setQueue(list))
      .catch((error: unknown) => setStatus(String(error)));
  }, []);

  const current = queue?.[index];

  useEffect(() => {
    if (!current) return;
    clock.set(current.t ?? 1300);
    // Saat ve çizim otursun diye birkaç kare beklenir.
    const timer = setTimeout(async () => {
      const image = await ref.current?.makeImageSnapshotAsync();
      const data = image?.encodeToBase64();
      await fetch(`${SERVER}/sprite`, {
        method: 'POST',
        body: JSON.stringify({ name: current.name, data }),
      }).catch(() => undefined);
      setStatus(`${index + 1}/${queue?.length}`);
      setIndex((n) => n + 1);
    }, 350);
    return () => clearTimeout(timer);
  }, [current, index, queue, clock, ref]);

  const width = SIZE * (1 + PAD * 2);
  const height = SIZE * (1 + PAD * 2);
  const { name: _name, t: _t, ...look } = current ?? { name: '' };

  return (
    <View style={styles.root} accessibilityLabel={status}>
      <Canvas ref={ref} style={{ width, height }}>
        {current ? <PenguinSprite key={current.name} x={SIZE * PAD} y={SIZE * PAD} size={SIZE} clock={clock} {...look} /> : null}
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'flex-start', justifyContent: 'flex-start', backgroundColor: '#FF00FF' },
});
