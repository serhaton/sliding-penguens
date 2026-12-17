/**
 * Geri düğmesi: önceki ekrana döner; önceki ekran yoksa ana ekrana gider.
 *
 * Oyun kapalıyken bir bağlantıyla (App Store in-app event, bildirim, pengolo://)
 * açıldığında yığında yalnızca o ekran olabilir; düz `router.back()` o zaman hiçbir
 * şey yapmaz ve oyuncu ekranda kalır. Kök yerleşimdeki `anchor: 'index'` ana ekranı
 * zaten alta koyar; bu yardımcı ikinci güvencedir.
 */
import { router } from 'expo-router';

export function goBack(): void {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
