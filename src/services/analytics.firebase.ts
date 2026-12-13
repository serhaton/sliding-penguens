/**
 * Ölçümün Firebase Analytics bağlantısı. Oyun kodu burayı çağırmaz; yalnızca
 * kök yerleşim açılışta `startAnalytics` der, olaylar `services/analytics`
 * üzerinden gelir.
 *
 * Geliştirme derlemesinde (Metro ile çalışırken) toplama kapalıdır: deneme
 * oturumları gerçek oyuncu verisine karışmasın.
 */
import {
  getAnalytics,
  logEvent,
  logScreenView,
  setAnalyticsCollectionEnabled,
  setUserProperties,
} from '@react-native-firebase/analytics';

import { wallet } from '@/economy/wallet';
import { progressOf } from '@/game/progress';

import { setAnalyticsBackend, setUserProps } from './analytics';

/**
 * Firebase'in kendine ayırdığı adlarla çakışan olaylar. `purchase` gelir
 * raporlarına yazılır; bizim olayımız iptal ve hataları da taşıdığı için ayrı adla gider.
 */
const EVENT_NAMES: Record<string, string> = {
  purchase: 'iap_result',
};

/**
 * Parametre adı GA'nın kendi boyutuyla çakışanlar. GA'da yerleşik bir `level`
 * boyutu var ve sayı bekliyor; `w2-15` gibi değerlerimiz orada boş kalıyordu.
 */
const PARAM_NAMES: Record<string, string> = {
  level: 'level_id',
};

/**
 * GA'da metin boyutu olarak kayıtlı parametreler (scripts/analytics/ga_definitions.py).
 * Sayı olarak giderse boyut boş görünür (1.3.0'da `stars` ve `earned` öyleydi),
 * bu yüzden metne çevrilir. Metrikler sayı olarak kalır.
 */
const DIMENSION_PARAMS = new Set([
  'level',
  'mode',
  'stars',
  'kind',
  'method',
  'source',
  'item',
  'from',
  'product',
  'status',
  'earned',
  'result',
  'prize',
  'section',
]);

export function toFirebaseParams(
  params: Record<string, string | number>,
): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(params)) {
    out[PARAM_NAMES[key] ?? key] = DIMENSION_PARAMS.has(key) ? String(value) : value;
  }
  return out;
}

let started = false;

export function startAnalytics(): void {
  if (started) return;
  started = true;
  try {
    const analytics = getAnalytics();
    void setAnalyticsCollectionEnabled(analytics, !__DEV__).catch(() => undefined);
    setAnalyticsBackend({
      log: (event, params) => logEvent(analytics, EVENT_NAMES[event] ?? event, toFirebaseParams(params)),
      setUserProps: (props) => setUserProperties(analytics, props),
      screen: (name) => logScreenView(analytics, { screen_name: name, screen_class: name }),
    });
    watchProgress();
  } catch {
    // Firebase bu derlemede yoksa (ör. eski geliştirme istemcisi) ölçüm sessizce kapalı kalır.
  }
}

/** İlerleme değiştikçe oyuncu özelliklerini günceller (yalnızca değer değiştiğinde). */
function watchProgress(): void {
  let last = '';
  const sync = () => {
    const progress = progressOf(wallet().getSnapshot().state.stars);
    const props = {
      max_level: String(progress.currentNumber),
      total_stars: String(progress.totalStars),
    };
    const key = `${props.max_level}:${props.total_stars}`;
    if (key === last) return;
    last = key;
    setUserProps(props);
  };
  sync();
  wallet().subscribe(sync);
}
