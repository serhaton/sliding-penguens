/**
 * Paylaşım servisi: ekrandaki bir görünümü (sonuç kartı) PNG'ye çevirir ve sistemin
 * paylaşım menüsünü açar. Ekranlar view-shot ve expo-sharing'i doğrudan çağırmaz.
 * Oyunun kendisi de buradan paylaşılır (Ayarlar'daki "Oyunu paylaş").
 */
import * as Sharing from 'expo-sharing';
import type { ComponentRef, RefObject } from 'react';
import { PixelRatio, Platform, Share, type View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { t } from '@/i18n';

import native from '../../modules/game-center/src/PenguinGameCenterModule';
import { links } from './links';

/** Görüntüsü alınacak görünümün ref'i: `useRef<ViewHandle>(null)`. */
export type ViewHandle = ComponentRef<typeof View>;
export type CardRef = RefObject<ViewHandle | null>;

/** Paylaşılan görselin piksel genişliği (sosyal medya için yeterince keskin). */
const TARGET_WIDTH_PX = 1080;

/**
 * Görünümü PNG dosyasına çevirir ve dosyanın adresini döner.
 * `aspect`: yükseklik / genişlik oranı (kartın oranı korunur).
 */
export async function captureCard(ref: CardRef, aspect: number): Promise<string> {
  // view-shot ölçüyü nokta (pt) cinsinden ister; çıktı fiziksel pikseldir.
  const width = TARGET_WIDTH_PX / PixelRatio.get();
  const uri = await captureRef(ref, {
    format: 'png',
    quality: 1,
    result: 'tmpfile',
    width,
    height: width * aspect,
  });
  return uri.startsWith('file://') ? uri : `file://${uri}`;
}

/** Paylaşılan her şeyin yanında giden kısa metin: oyunun adı ve mağaza bağlantısı. */
const appMessage = () => t('share.app', { url: links.share });

/**
 * Kartı, oyunun mağaza bağlantısını taşıyan metinle birlikte paylaşım menüsüyle
 * paylaşır. Paylaşım menüsü açıldıysa `true` döner. Metni gösterip göstermemek
 * hedef uygulamaya kalır (bazıları görsel varken metni atar).
 * Paylaşım asla oyunu bozmamalı: hata olursa sessizce `false` döner.
 */
export async function shareCard(ref: CardRef, aspect: number): Promise<boolean> {
  try {
    const uri = await captureCard(ref, aspect);
    // expo-sharing yalnızca dosya gönderir; görsel + metin için iOS'ta React
    // Native'in paylaşımı, Android'de oyunun yerel modülü kullanılır.
    if (Platform.OS === 'ios') {
      await Share.share({ url: uri, message: appMessage() });
      return true;
    }
    if (native?.shareImageWithText && (await native.shareImageWithText(uri, appMessage()))) return true;
    // Yerel modül yoksa (eski derleme) yalnızca görsel gider.
    if (!(await Sharing.isAvailableAsync())) return false;
    await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png' });
    return true;
  } catch {
    return false;
  }
}

/**
 * Oyunu paylaşır: sistemin paylaşım menüsü, hazır kısa bir metin ve mağaza
 * bağlantısıyla açılır (oyuncu göndermeden önce metni değiştirebilir).
 * Hata olursa sessizce `false` döner.
 */
export async function shareApp(): Promise<boolean> {
  try {
    await Share.share({ message: appMessage() });
    return true;
  } catch {
    return false;
  }
}
