/**
 * Android uygulamasını "oyun" olarak işaretler (`android:appCategory="game"`).
 *
 * Android 16'dan itibaren geniş ekranlı cihazlar (tablet, katlanır telefon)
 * uygulamaların yön kilidini yok sayar ve onları yatay da açar. Oyunlar bu
 * kuralın dışındadır; sistem oyunu bu işaretten tanır. Pengolo yalnızca dikey
 * tasarlandığı için işaret gerekir. Ayarlar'daki depolama dökümünde ve oyun
 * modlarında da uygulamanın doğru sınıflanmasını sağlar.
 */
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

module.exports = function withAndroidGameCategory(config) {
  return withAndroidManifest(config, (mod) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    application.$['android:appCategory'] = 'game';
    return mod;
  });
};
