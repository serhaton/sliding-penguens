/**
 * Google Play Games proje kimliğini Android uygulamasına yazar.
 *
 *   ["./plugins/withPlayGames", { "projectId": "123456789012" }]
 *
 * Kimlik, Play Console → Play Games Services → Yapılandırma sayfasındaki
 * "Proje kimliği"dir (yalnızca rakam). Verilmezse hiçbir şey yazılmaz ve oyun
 * Play Games'siz çalışır: liderlik tabloları, başarımlar ve bulut yedeği kapalı
 * kalır (bkz. modules/game-center/android).
 *
 * Play Games kimliği metin kaynağı olarak ister: doğrudan sayı yazılırsa
 * Android onu sayıya çevirir ve kimlik okunamaz.
 */
const { AndroidConfig, withAndroidManifest, withStringsXml } = require('expo/config-plugins');

const RESOURCE = 'game_services_project_id';
const META_DATA = 'com.google.android.gms.games.APP_ID';

module.exports = function withPlayGames(config, props = {}) {
  const projectId = String(props.projectId ?? '').trim();
  if (!projectId) return config;
  if (!/^\d+$/.test(projectId)) {
    throw new Error(`withPlayGames: projectId yalnızca rakam olmalı, gelen: "${projectId}"`);
  }

  config = withStringsXml(config, (mod) => {
    mod.modResults = AndroidConfig.Strings.setStringItem(
      [{ $: { name: RESOURCE, translatable: 'false' }, _: projectId }],
      mod.modResults,
    );
    return mod;
  });

  return withAndroidManifest(config, (mod) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    AndroidConfig.Manifest.addMetaDataItemToMainApplication(application, META_DATA, `@string/${RESOURCE}`);
    return mod;
  });
};
