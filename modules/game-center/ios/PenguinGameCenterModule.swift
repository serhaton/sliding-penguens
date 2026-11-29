import AVFoundation
import ExpoModulesCore
import GameKit

/// Game Center köprüsü: giriş, liderlik tablosuna skor, başarım bildirme ve
/// Game Center ekranını açma. Coin ya da ilerleme burada saklanmaz; onlar
/// iCloud'dadır. Bütün çağrılar oyuncu giriş yapmamışsa sessizce `false` döner.
///
/// İleride (1.1) online düello için sıra tabanlı maçlar da bu modüle eklenecek.
public class PenguinGameCenterModule: Module {
  private let dashboardDelegate = DashboardDelegate()
  /// Sonucu bekleyen giriş çağrıları: hepsi aynı sonuçla birlikte kapanır.
  private var authWaiters: [Promise] = []
  /// Sistemin giriş penceresi şu an ekranda mı?
  private var authSheetShowing = false

  /// Bekleyen bütün giriş çağrılarını oyuncunun şu anki durumuyla kapatır.
  private func settleAuth() {
    let player = GKLocalPlayer.local
    var result: [String: Any] = ["authenticated": player.isAuthenticated]
    if player.isAuthenticated {
      result["alias"] = player.alias
    }
    let waiters = authWaiters
    authWaiters = []
    waiters.forEach { $0.resolve(result) }
  }

  public func definition() -> ModuleDefinition {
    Name("PenguinGameCenter")

    Function("isAuthenticated") { () -> Bool in
      GKLocalPlayer.local.isAuthenticated
    }

    // Başka bir uygulama ses çalıyor mu (müzik, podcast)? Oyun, fon sesini
    // oyuncunun kendi müziğinin üstüne bindirmemek için sorar. Game Center'la
    // ilgisi yok; oyunun tek yerel modülü bu olduğu için burada durur.
    Function("isOtherAudioPlaying") { () -> Bool in
      AVAudioSession.sharedInstance().isOtherAudioPlaying
    }

    // Giriş. Oyuncu cihazda Game Center'a girmişse sessizce tamamlanır;
    // girmemişse sistemin giriş penceresi açılır. Sonuç bir kez bildirilir.
    //
    // GameKit, oyuncu giriş penceresini bir kez kapattıktan sonra aynı açılışta
    // bloğu yeniden atasak da pencereyi bir daha açmaz ve bloğu çağırmayabilir.
    // O durumda çağrı sonsuza dek beklemesin diye kısa bir süre sonra "giriş
    // yok" olarak kapatılır (oyuncuya cihaz Ayarları'ndan giriş yapması söylenir).
    AsyncFunction("authenticate") { (promise: Promise) in
      self.authWaiters.append(promise)
      if GKLocalPlayer.local.isAuthenticated {
        self.settleAuth()
        return
      }
      GKLocalPlayer.local.authenticateHandler = { [weak self] viewController, _ in
        guard let self else { return }
        if let viewController {
          guard let presenter = self.appContext?.utilities?.currentViewController() else {
            self.settleAuth()
            return
          }
          // Giriş penceresi kapanınca sistem bu bloğu yeniden çağırır.
          self.authSheetShowing = true
          presenter.present(viewController, animated: true)
          return
        }
        self.authSheetShowing = false
        self.settleAuth()
      }
      DispatchQueue.main.asyncAfter(deadline: .now() + 6) { [weak self] in
        guard let self, !self.authSheetShowing else { return }
        self.settleAuth()
      }
    }.runOnQueue(.main)

    AsyncFunction("submitScore") { (leaderboardId: String, score: Int, promise: Promise) in
      guard GKLocalPlayer.local.isAuthenticated else {
        promise.resolve(false)
        return
      }
      GKLeaderboard.submitScore(
        score, context: 0, player: GKLocalPlayer.local, leaderboardIDs: [leaderboardId]
      ) { error in
        promise.resolve(error == nil)
      }
    }

    // Başarım: `percent` 0–100. Tamamlanınca sistemin başarım bandı görünür.
    AsyncFunction("reportAchievement") { (achievementId: String, percent: Double, promise: Promise) in
      guard GKLocalPlayer.local.isAuthenticated else {
        promise.resolve(false)
        return
      }
      let achievement = GKAchievement(identifier: achievementId)
      achievement.percentComplete = percent
      achievement.showsCompletionBanner = true
      GKAchievement.report([achievement]) { error in
        promise.resolve(error == nil)
      }
    }

    // Game Center ekranı: 'leaderboards' | 'achievements' | 'leaderboard' (tek tablo).
    AsyncFunction("show") { (kind: String, leaderboardId: String?) -> Bool in
      guard GKLocalPlayer.local.isAuthenticated,
        let presenter = self.appContext?.utilities?.currentViewController()
      else {
        return false
      }
      let controller: GKGameCenterViewController
      if kind == "leaderboard", let leaderboardId {
        controller = GKGameCenterViewController(
          leaderboardID: leaderboardId, playerScope: .global, timeScope: .allTime)
      } else if kind == "achievements" {
        controller = GKGameCenterViewController(state: .achievements)
      } else {
        controller = GKGameCenterViewController(state: .leaderboards)
      }
      controller.gameCenterDelegate = self.dashboardDelegate
      presenter.present(controller, animated: true)
      return true
    }.runOnQueue(.main)
  }
}

/// Game Center ekranı kapatılınca onu ekrandan kaldırır.
private class DashboardDelegate: NSObject, GKGameCenterControllerDelegate {
  func gameCenterViewControllerDidFinish(_ gameCenterViewController: GKGameCenterViewController) {
    gameCenterViewController.dismiss(animated: true)
  }
}
