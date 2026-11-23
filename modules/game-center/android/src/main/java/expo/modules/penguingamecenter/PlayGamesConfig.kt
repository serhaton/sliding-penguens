package expo.modules.penguingamecenter

import android.content.Context
import android.content.pm.PackageManager

/**
 * Play Games proje kimliği uygulamaya yazılmış mı?
 *
 * Kimlik app.json'daki `./plugins/withPlayGames` eklentisiyle gelir. Yazılmadıysa
 * Play Games hiç başlatılmaz ve modülün bütün çağrıları sessizce `false` döner:
 * oyun Play Games'siz de eksiksiz çalışır.
 */
internal object PlayGamesConfig {
  private const val APP_ID_KEY = "com.google.android.gms.games.APP_ID"

  fun isConfigured(context: Context): Boolean = try {
    val info = context.packageManager.getApplicationInfo(context.packageName, PackageManager.GET_META_DATA)
    !info.metaData?.getString(APP_ID_KEY).isNullOrBlank()
  } catch (_: Exception) {
    false
  }
}
