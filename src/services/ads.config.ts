/**
 * Reklam ayarları: reklam birimi kimlikleri ve araya giren reklamın kuralları.
 * Sıklığı ayarlamak için yalnızca bu dosya değişir.
 *
 * Tasarım kuralları: banner yok, açılış reklamı yok. Ödüllü video her zaman
 * oyuncunun isteğiyle açılır. Araya giren reklam yalnızca macera bölümleri
 * arasında, seyrek çıkar; düelloda ve günlük bulmacada hiç çıkmaz.
 */
import { Platform } from 'react-native';

interface AdUnits {
  rewarded: string;
  interstitial: string;
}

/**
 * AdMob reklam birimleri. Her platformun kendi uygulaması ve birimleri vardır
 * (AdMob → Uygulamalar). Uygulama kimliği (`ca-app-pub-…~…`) app.json'dadır.
 *
 * Boş bırakılan birim için reklam istenmez: ödüllü video butonları görünmez,
 * araya reklam girmez. Oyun bunun dışında aynı çalışır.
 */
const UNITS: Record<'ios' | 'android', AdUnits> = {
  ios: {
    rewarded: 'ca-app-pub-4475107857161348/5702326651',
    interstitial: 'ca-app-pub-4475107857161348/7346580814',
  },
  // TODO(android): AdMob'da Android uygulaması açılınca iki birimin kimliği buraya yazılır.
  android: {
    rewarded: '',
    interstitial: '',
  },
};

/** Google'ın test birimleri: her zaman reklam döner, tıklamak hesabı riske atmaz. */
const TEST_UNITS: Record<'ios' | 'android', AdUnits> = {
  ios: {
    rewarded: 'ca-app-pub-3940256099942544/1712485313',
    interstitial: 'ca-app-pub-3940256099942544/4411468910',
  },
  android: {
    rewarded: 'ca-app-pub-3940256099942544/5224354917',
    interstitial: 'ca-app-pub-3940256099942544/1033173712',
  },
};

const platform = Platform.OS === 'android' ? 'android' : 'ios';

export const adsConfig = {
  /** Bu platformun AdMob reklam birimleri. */
  units: UNITS[platform],
  /** Geliştirme sürümünde Google'ın test birimleri kullanılır: gerçek reklama yanlışlıkla tıklanmasın. */
  testUnits: TEST_UNITS[platform],
  /** İzin soruları ve reklam yüklemesi bu bölüm bitince başlar (ilk açılışta soru sorulmaz). */
  startAfterLevel: 3,
  interstitial: {
    /** İlk bu kadar bölümde araya reklam girmez. */
    freeLevels: 8,
    /** En az bu kadar bölüm bitirildikten sonra bir reklam. */
    everyLevels: 2,
    /** İki reklam arasında en az bu kadar süre (ms). */
    minGapMs: 65_000,
  },
} as const;
