/**
 * Platforma göre değişen metinler: bulut yedeği ve oyun servisi iOS'ta iCloud
 * ile Game Center, Android'de Google Play Games adıyla anılır.
 *
 *   t(serviceText.cloudTitle)  →  "iCloud yedekleme" / "Bulut yedekleme"
 */
import { Platform } from 'react-native';

import type { TranslationKey } from './tr';

interface ServiceText {
  cloudTitle: TranslationKey;
  cloudOffHint: TranslationKey;
  gamesTitle: TranslationKey;
  gamesFailed: TranslationKey;
  gamesAchievements: TranslationKey;
}

const ios: ServiceText = {
  cloudTitle: 'icloud.title',
  cloudOffHint: 'icloud.offHint',
  gamesTitle: 'gamecenter.title',
  gamesFailed: 'gamecenter.failed',
  gamesAchievements: 'gamecenter.achievements',
};

const android: ServiceText = {
  cloudTitle: 'playgames.cloudTitle',
  cloudOffHint: 'playgames.cloudOffHint',
  gamesTitle: 'playgames.title',
  gamesFailed: 'playgames.failed',
  gamesAchievements: 'playgames.achievements',
};

export const serviceText: ServiceText = Platform.OS === 'android' ? android : ios;
