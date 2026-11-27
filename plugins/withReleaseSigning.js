/**
 * Release derlemesini Play yükleme anahtarıyla (upload key) imzalar.
 *
 * `android/` her prebuild'de yeniden üretildiği için imza ayarı burada durur.
 * Anahtarın yolu ve şifreleri depoda değil, makinedeki `~/.gradle/gradle.properties`
 * dosyasında tutulur:
 *
 *   PENGOLO_UPLOAD_STORE_FILE=/Users/.../pengolo-upload.jks
 *   PENGOLO_UPLOAD_KEY_ALIAS=pengolo-upload
 *   PENGOLO_UPLOAD_STORE_PASSWORD=...
 *   PENGOLO_UPLOAD_KEY_PASSWORD=...
 *
 * Bu değerler yoksa release derlemesi eskisi gibi debug anahtarıyla imzalanır
 * (emülatörde denemek için yeterli, Play'e yüklenemez).
 */
const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// pengolo-release-signing';

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (mod) => {
    let gradle = mod.modResults.contents;
    if (gradle.includes(MARKER)) return mod;

    gradle = gradle.replace(
      /signingConfigs\s*\{/,
      `signingConfigs {
        ${MARKER}
        if (project.hasProperty('PENGOLO_UPLOAD_STORE_FILE')) {
            release {
                storeFile file(PENGOLO_UPLOAD_STORE_FILE)
                storePassword PENGOLO_UPLOAD_STORE_PASSWORD
                keyAlias PENGOLO_UPLOAD_KEY_ALIAS
                keyPassword PENGOLO_UPLOAD_KEY_PASSWORD
            }
        }`
    );

    // buildTypes.release içindeki debug imzasını, anahtar varsa release imzasıyla değiştir.
    gradle = gradle.replace(
      /(release\s*\{[^{}]*?)signingConfig\s*=?\s*signingConfigs\.debug/,
      `$1signingConfig = project.hasProperty('PENGOLO_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug`
    );

    mod.modResults.contents = gradle;
    return mod;
  });
};
