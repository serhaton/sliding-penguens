/**
 * Uygulamadan açılan dış adresler. Sitenin yolu değişirse yalnızca bu dosya
 * (ve appstore.md'deki "Adresler" tablosu) güncellenir.
 */
import { Linking, Platform } from 'react-native';

import type { Language } from '@/i18n';

const SITE_ROOT = 'https://serhaton.com/sliding-penguens';
const SITE = `${SITE_ROOT}/1.3`;
const APP_STORE = 'https://apps.apple.com/app/id6836513717';
const PLAY_PACKAGE = 'com.serhatonal.pengoloGame';
const PLAY_STORE = `https://play.google.com/store/apps/details?id=${PLAY_PACKAGE}`;

export const links = {
  /** Gizlilik politikası, oyunun dilinde. App Store Connect'teki adresle aynı sayfa. */
  privacy: (language: Language) => `${SITE}/${language}/privacy.html`,
  /**
   * Paylaşılan bağlantı. Sayfa (docs/get/index.html, scripts/make-site.py üretir) açan
   * cihaza bakar: Android'i Google Play'e, iPhone/iPad/Mac'i App Store'a yönlendirir.
   * Böylece bağlantı, gönderenin değil alanın cihazına göre doğru mağazayı açar.
   */
  share: `${SITE_ROOT}/get/`,
  /**
   * "Oyunu puanla" için sırayla denenecek adresler. iOS doğrudan yorum yazma
   * ekranını açar; Android önce Play Store uygulamasını, o yoksa tarayıcıyı dener.
   */
  /** "Yeni sürüm var" penceresindeki "Güncelle": oyunun mağaza sayfası. */
  store:
    Platform.OS === 'android'
      ? [`market://details?id=${PLAY_PACKAGE}`, PLAY_STORE]
      : [APP_STORE.replace('https://', 'itms-apps://'), APP_STORE],
  rate:
    Platform.OS === 'android'
      ? [`market://details?id=${PLAY_PACKAGE}`, PLAY_STORE]
      : [`${APP_STORE}?action=write-review`],
};

/** Adresleri sırayla dener; biri açılınca durur. Hiçbiri açılmazsa sessizce `false` döner. */
export async function openFirst(urls: readonly string[]): Promise<boolean> {
  for (const url of urls) {
    try {
      await Linking.openURL(url);
      return true;
    } catch {
      // Sıradaki adres denenir.
    }
  }
  return false;
}
