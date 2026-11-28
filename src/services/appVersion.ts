/**
 * Uygulamanın sürümü ve derleme numarası, ekranda gösterilecek biçimde:
 * "1.1.0 (6)". Ayarlar'ın altında ve tanıtım ekranında yazar; bir sorun
 * bildirilirken hangi derlemenin kullanıldığı buradan okunur.
 *
 * Sürüm, derlemeye gömülü uygulama yapılandırmasından gelir (app.json).
 * Derleme numarası iOS'ta Info.plist'ten (CFBundleVersion) okunur.
 */
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const version = Constants.expoConfig?.version ?? '';

const build =
  Platform.OS === 'android'
    ? Constants.expoConfig?.android?.versionCode
    : (Constants.platform?.ios?.buildNumber ?? Constants.expoConfig?.ios?.buildNumber);

export const appVersion = build != null && `${build}` !== '' ? `${version} (${build})` : version;
