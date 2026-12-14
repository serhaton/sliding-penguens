package expo.modules.penguingamecenter

import android.app.Activity
import android.content.ClipData
import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.net.Uri
import android.util.Log
import androidx.core.content.FileProvider
import com.google.android.gms.games.PlayGames
import com.google.android.gms.games.SnapshotsClient
import com.google.android.gms.games.snapshot.SnapshotMetadataChange
import com.google.android.gms.tasks.Task
import com.google.android.gms.tasks.Tasks
import com.google.android.play.core.appupdate.AppUpdateManagerFactory
import com.google.android.play.core.install.model.UpdateAvailability
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.util.concurrent.TimeUnit

/**
 * iOS'taki Game Center modülünün Android karşılığı: Google Play Games.
 * JavaScript tarafı aynı adla (`PenguinGameCenter`) ve aynı çağrılarla kullanır.
 *
 *  - Giriş, liderlik tablosuna skor, başarım, Play Games ekranları.
 *  - Kayıtlı oyunlar (Saved Games): iOS'taki iCloud anahtar-değer deposunun
 *    yerini tutar. Her anahtar ayrı bir kayıttır; değer düz metindir.
 *
 * Oyuncu giriş yapmamışsa ya da Play Games proje kimliği tanımlı değilse bütün
 * çağrılar sessizce `false` (ya da boş) döner. Çağrılar arka plan iş parçacığında
 * çalışır, bu yüzden Play Games yanıtı burada beklenebilir.
 */
class PenguinGameCenterModule : Module() {
  private var signedIn = false

  private val context: Context?
    get() = appContext.reactContext

  private val configured: Boolean
    get() = context?.let { PlayGamesConfig.isConfigured(it) } ?: false

  /** Play Games istemcileri bir Activity ister; yoksa (arka plan) çağrı yapılmaz. */
  private val activity: Activity?
    get() = if (configured) appContext.currentActivity else null

  private fun <T> await(task: Task<T>, seconds: Long = TIMEOUT_SECONDS): T =
    Tasks.await(task, seconds, TimeUnit.SECONDS)

  /** Hata JavaScript'e iletilir; nedenini cihaz kaydında (logcat) görmek için önce yazılır. */
  private fun <T> logged(label: String, block: () -> T): T =
    try {
      block()
    } catch (e: Exception) {
      Log.w(TAG, "$label failed", e)
      throw e
    }

  private fun signIn(interactive: Boolean): Map<String, Any?> {
    val current = activity ?: return mapOf("authenticated" to false)
    return try {
      val client = PlayGames.getGamesSignInClient(current)
      var authenticated = await(client.isAuthenticated()).isAuthenticated()
      // Sessiz giriş olmadıysa pencere yalnızca oyuncu istediğinde açılır.
      // Oyuncu pencerede oyalanabilir: bu bekleme daha uzundur.
      if (!authenticated && interactive) {
        authenticated = await(client.signIn(), SIGN_IN_TIMEOUT_SECONDS).isAuthenticated()
      }
      signedIn = authenticated
      if (!authenticated) return mapOf("authenticated" to false)
      val alias = try {
        await(PlayGames.getPlayersClient(current).getCurrentPlayer()).getDisplayName()
      } catch (e: Exception) {
        Log.w(TAG, "alias failed", e)
        null
      }
      mapOf("authenticated" to true, "alias" to alias)
    } catch (e: Exception) {
      Log.w(TAG, "signIn failed", e)
      signedIn = false
      mapOf("authenticated" to false)
    }
  }

  override fun definition() = ModuleDefinition {
    Name("PenguinGameCenter")

    // Play Games proje kimliği bu derlemeye yazılmış mı?
    Function("isConfigured") { configured }

    Function("isAuthenticated") { signedIn }

    // Başka bir uygulama ses çalıyor mu (müzik, podcast)? Android bunu kendi
    // sesimizden ayırmaz: çağıran, kendi müziği çalarken sormamalıdır.
    Function("isOtherAudioPlaying") {
      val manager = context?.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
      manager?.isMusicActive ?: false
    }

    // Google Play'de bu cihaza uygun daha yeni bir sürüm var mı? Play Games'le
    // ilgisi yok (bkz. isOtherAudioPlaying). Uygulama Play'den kurulmadıysa
    // (emülatöre elle yüklenen APK) Play hata verir; o zaman `null` döner.
    AsyncFunction("playUpdateInfo") {
      val ctx = context ?: return@AsyncFunction null
      try {
        val info = await(AppUpdateManagerFactory.create(ctx).appUpdateInfo, UPDATE_TIMEOUT_SECONDS)
        mapOf(
          "available" to (info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE),
          "versionCode" to info.availableVersionCode(),
        )
      } catch (e: Exception) {
        Log.w(TAG, "playUpdateInfo failed", e)
        null
      }
    }

    // Sessiz giriş: oyuncu Play Games'e girmişse tamamlanır, pencere açmaz.
    AsyncFunction<Map<String, Any?>>("authenticate") { signIn(interactive = false) }

    // Oyuncunun isteğiyle giriş: gerekirse Play Games giriş penceresi açılır.
    AsyncFunction<Map<String, Any?>>("signInInteractive") { signIn(interactive = true) }

    AsyncFunction("submitScore") { leaderboardId: String, score: Double ->
      val current = activity
      if (current == null || !signedIn) return@AsyncFunction false
      try {
        await(PlayGames.getLeaderboardsClient(current).submitScoreImmediate(leaderboardId, score.toLong()))
        true
      } catch (e: Exception) {
        Log.w(TAG, "submitScore failed", e)
        false
      }
    }

    // Başarım: Play Games'te kilit açılır (yüzde kullanılmaz). Sistemin bandı görünür.
    AsyncFunction("reportAchievement") { achievementId: String, _: Double ->
      val current = activity
      if (current == null || !signedIn) return@AsyncFunction false
      try {
        await(PlayGames.getAchievementsClient(current).unlockImmediate(achievementId))
        true
      } catch (e: Exception) {
        Log.w(TAG, "reportAchievement failed", e)
        false
      }
    }

    // Play Games ekranı: 'leaderboards' | 'achievements' | 'leaderboard' (tek tablo).
    AsyncFunction("show") { kind: String, leaderboardId: String? ->
      val current = activity
      if (current == null || !signedIn) return@AsyncFunction false
      try {
        val intent = when {
          kind == "leaderboard" && leaderboardId != null ->
            await(PlayGames.getLeaderboardsClient(current).getLeaderboardIntent(leaderboardId))
          kind == "achievements" -> await(PlayGames.getAchievementsClient(current).getAchievementsIntent())
          else -> await(PlayGames.getLeaderboardsClient(current).getAllLeaderboardsIntent())
        }
        current.runOnUiThread {
          try {
            current.startActivityForResult(intent, REQUEST_DASHBOARD)
          } catch (e: Exception) {
            Log.w(TAG, "show.startActivity failed", e)
            // Ekran açılamadı: oyun etkilenmez.
          }
        }
        true
      } catch (e: Exception) {
        Log.w(TAG, "show failed", e)
        false
      }
    }

    // Görseli metinle birlikte paylaşır (sonuç kartı + mağaza bağlantısı). Play Games'le
    // ilgisi yok; oyunun tek yerel modülü bu olduğu için burada durur. expo-sharing
    // yalnızca dosya gönderebildiği için gerekir; dosyayı onun FileProvider'ı açar.
    AsyncFunction("shareImageWithText") { fileUrl: String, text: String ->
      val current = appContext.currentActivity ?: return@AsyncFunction false
      try {
        val path = Uri.parse(fileUrl).path ?: return@AsyncFunction false
        val uri = FileProvider.getUriForFile(current, current.packageName + ".SharingFileProvider", File(path))
        val send = Intent(Intent.ACTION_SEND).apply {
          type = "image/png"
          putExtra(Intent.EXTRA_STREAM, uri)
          putExtra(Intent.EXTRA_TEXT, text)
          // Paylaşım menüsündeki önizleme ve okuma izni bu alandan gelir.
          clipData = ClipData.newRawUri(null, uri)
          addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        current.runOnUiThread {
          try {
            current.startActivity(Intent.createChooser(send, null))
          } catch (e: Exception) {
            Log.w(TAG, "shareImageWithText.startActivity failed", e)
          }
        }
        true
      } catch (e: Exception) {
        Log.w(TAG, "shareImageWithText failed", e)
        false
      }
    }

    // Kayıtlı oyunlar: verilen önekle başlayan bütün kayıtlar (ad → metin).
    // Okunamazsa hata fırlatır; çağıran eldeki veriyi korur.
    AsyncFunction("cloudReadAll") { prefix: String -> logged("cloudReadAll") {
      val current = activity
      if (current == null || !signedIn) throw IllegalStateException("Play Games kullanılamıyor")
      val client = PlayGames.getSnapshotsClient(current)
      val names = mutableListOf<String>()
      val buffer = await(client.load(true)).get()
      if (buffer != null) {
        try {
          for (metadata in buffer) {
            val name = metadata.getUniqueName()
            if (name.startsWith(prefix)) names.add(name)
          }
        } finally {
          buffer.release()
        }
      }
      val out = mutableMapOf<String, String>()
      for (name in names) {
        val opened = await(client.open(name, false, SnapshotsClient.RESOLUTION_POLICY_MOST_RECENTLY_MODIFIED))
        val snapshot = (if (opened.isConflict()) null else opened.getData()) ?: continue
        try {
          out[name] = String(snapshot.getSnapshotContents().readFully(), Charsets.UTF_8)
        } finally {
          await(client.discardAndClose(snapshot))
        }
      }
      out
    } }

    // Kayıtlı oyunlar: tek kaydı yazar (yoksa oluşturur). Yazılamazsa hata fırlatır.
    AsyncFunction("cloudWrite") { name: String, value: String -> logged("cloudWrite") {
      val current = activity
      if (current == null || !signedIn) throw IllegalStateException("Play Games kullanılamıyor")
      val client = PlayGames.getSnapshotsClient(current)
      val opened = await(client.open(name, true, SnapshotsClient.RESOLUTION_POLICY_MOST_RECENTLY_MODIFIED))
      val snapshot = (if (opened.isConflict()) null else opened.getData())
        ?: throw IllegalStateException("Kayıt açılamadı")
      snapshot.getSnapshotContents().writeBytes(value.toByteArray(Charsets.UTF_8))
      await(client.commitAndClose(snapshot, SnapshotMetadataChange.EMPTY_CHANGE))
      true
    } }
  }

  private companion object {
    const val TIMEOUT_SECONDS = 20L
    const val SIGN_IN_TIMEOUT_SECONDS = 180L
    const val UPDATE_TIMEOUT_SECONDS = 10L
    const val REQUEST_DASHBOARD = 9041
    const val TAG = "PenguinPlayGames"
  }
}
