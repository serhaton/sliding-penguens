/**
 * Yerel oyun servisi modülünün JavaScript yüzü: iOS'ta Game Center, Android'de
 * Google Play Games (aynı ad, aynı çağrılar). Modül bu derlemede yoksa (eski
 * geliştirme derlemesi) `null` döner; çağıran buna göre davranır.
 * Ekranlar burayı değil, services/gameCenter.ts'i kullanır.
 */
import { requireOptionalNativeModule } from 'expo';

export interface GameCenterNative {
  isAuthenticated(): boolean;
  authenticate(): Promise<{ authenticated: boolean; alias?: string | null }>;
  submitScore(leaderboardId: string, score: number): Promise<boolean>;
  reportAchievement(achievementId: string, percent: number): Promise<boolean>;
  show(kind: 'leaderboards' | 'achievements' | 'leaderboard', leaderboardId: string | null): Promise<boolean>;
  /**
   * Başka bir uygulama şu an ses çalıyor mu (müzik, podcast)? Game Center'la
   * ilgisi yok; oyunun tek yerel modülü bu olduğu için burada durur. Eski
   * derlemelerde bulunmayabilir.
   */
  isOtherAudioPlaying?(): boolean;

  // --- Yalnızca Android (Google Play Games) ---

  /** Play Games proje kimliği bu derlemeye yazılmış mı (app.json → withPlayGames)? */
  isConfigured?(): boolean;
  /** Oyuncunun isteğiyle giriş: gerekirse Play Games giriş penceresi açılır. */
  signInInteractive?(): Promise<{ authenticated: boolean; alias?: string | null }>;
  /** Kayıtlı oyunlar: önekle başlayan bütün kayıtlar (ad → metin). Okunamazsa hata fırlatır. */
  cloudReadAll?(prefix: string): Promise<Record<string, string>>;
  /** Kayıtlı oyunlar: tek kaydı yazar. Yazılamazsa hata fırlatır. */
  cloudWrite?(name: string, value: string): Promise<boolean>;
  /**
   * Görsel dosyasını metinle birlikte paylaşım menüsüne verir. Play Games'le ilgisi
   * yok (bkz. isOtherAudioPlaying). Eski derlemelerde bulunmayabilir.
   */
  shareImageWithText?(fileUrl: string, text: string): Promise<boolean>;
  /**
   * Google Play'de bu cihaza uygun daha yeni bir sürüm var mı? Play Games'le ilgisi
   * yok. Play'den kurulmamış derlemede `null` döner. Eski derlemelerde bulunmayabilir.
   */
  playUpdateInfo?(): Promise<{ available: boolean; versionCode: number } | null>;
}

export default requireOptionalNativeModule<GameCenterNative>('PenguinGameCenter');
