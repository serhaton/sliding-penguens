package expo.modules.penguingamecenter

import android.app.Application
import android.content.Context
import com.google.android.gms.games.PlayGamesSdk
import expo.modules.core.interfaces.ApplicationLifecycleListener
import expo.modules.core.interfaces.Package

/**
 * Play Games, uygulama açılırken başlatılmak ister (oyuncu sessizce içeri
 * alınır). Modül bundan sonra kurulduğu için başlatma burada yapılır.
 */
class PenguinGameCenterPackage : Package {
  override fun createApplicationLifecycleListeners(context: Context?): List<ApplicationLifecycleListener> =
    listOf(
      object : ApplicationLifecycleListener {
        override fun onCreate(application: Application) {
          if (!PlayGamesConfig.isConfigured(application)) return
          try {
            PlayGamesSdk.initialize(application)
          } catch (_: Exception) {
            // Play Games asla oyunu bozmamalı.
          }
        }
      }
    )
}
