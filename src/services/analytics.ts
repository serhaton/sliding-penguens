/**
 * Ölçüm (analytics): oyuncuların oyunda ne yaptığını anlamak için adsız olaylar.
 * Ekranlar ve servisler ölçüm kütüphanesini doğrudan çağırmaz; yalnızca buradaki
 * `track` kullanılır. Böylece olay adları tek yerde durur ve arkadaki sağlayıcı
 * (Firebase Analytics) değişse de oyun kodu değişmez.
 *
 * Sağlayıcı `setAnalyticsBackend` ile bağlanır (bkz. services/analytics.firebase.ts).
 * Bağlı değilse olaylar yok sayılır: testlerde ve sağlayıcısız derlemelerde
 * hiçbir şey olmaz. Ölçüm asla oyunu bozmamalı: hatalar yutulur.
 *
 * Kişisel veri gönderilmez: ad, e-posta, cihaz kimliği ya da serbest metin yok.
 */

/** Olaylar ve taşıdıkları değerler. Adlar Firebase kurallarına uyar (küçük harf, alt çizgi, en çok 40 karakter). */
export interface AnalyticsEvents {
  /** Bölüm açıldı ya da baştan başlatıldı. `mode`: macera bölümü ya da günlük bulmaca. */
  level_start: { level: string; mode: LevelMode; attempt: number };
  level_complete: {
    level: string;
    mode: LevelMode;
    stars: number;
    moves: number;
    par: number;
    /** Bu denemede kullanılan ipucu ve geri alma sayısı. */
    hints: number;
    undos: number;
    /** Kaçıncı deneme (baştan başlatmalar dahil) ve bölümde geçen toplam süre. */
    attempt: number;
    seconds: number;
  };
  /** Oyuncu bölümü bitirmeden çıktı. */
  level_quit: { level: string; mode: LevelMode; moves: number; attempt: number; seconds: number };
  /** Çıkmaza girildi ("sıkıştın" uyarısı). */
  level_stuck: { level: string; mode: LevelMode; moves: number };
  /** Yardım kullanıldı. `method`: günün ücretsiz hakkı, coin ya da video. */
  help_used: { kind: 'hint' | 'undo'; method: 'free' | 'coins' | 'video'; level: string };
  /** Ücretsiz hak bitti, teklif kartı açıldı. */
  help_offer: { kind: 'hint' | 'undo'; level: string };
  /** Coin kazanıldı ya da harcandı. `source`: bölüm, günlük, çark, kostüm... */
  coins_earned: { source: string; amount: number };
  coins_spent: { source: string; amount: number };
  cosmetic_bought: { item: string; price: number };
  shop_view: { from: string };
  /** Gerçek parayla satın alma denemesi ve sonucu. */
  purchase: { product: string; status: string };
  ad_rewarded: { earned: boolean };
  ad_interstitial: { level: number };
  duel_end: { mode: string; result: string };
  wheel_spin: { spin: number; prize: string };
  share: { kind: 'level' | 'duel' | 'app' };
  /** Yıldız kapısına takıldı: sıradaki bölge için yıldız yetmiyor. */
  gate_blocked: { section: string; stars: number; needed: number };
  /** "Yeni sürüm var" penceresi: gösterildi, Güncelle'ye ya da Sonra'ya basıldı. */
  update_prompt: { action: 'shown' | 'update' | 'later' };
}

export type LevelMode = 'adventure' | 'daily';
export type AnalyticsEvent = keyof AnalyticsEvents;

/** Oyuncuyu gruplamak için kalıcı özellikler (hepsi adsız). */
export interface AnalyticsUserProps {
  /** Açılmış en ileri bölüm. */
  max_level?: string;
  total_stars?: string;
  no_ads?: string;
}

export interface AnalyticsBackend {
  log(event: string, params: Record<string, string | number>): void | Promise<void>;
  setUserProps(props: Record<string, string>): void | Promise<void>;
  screen(name: string): void | Promise<void>;
}

let backend: AnalyticsBackend | null = null;

export function setAnalyticsBackend(next: AnalyticsBackend | null): void {
  backend = next;
}

function safely(run: (backend: AnalyticsBackend) => void | Promise<void>): void {
  if (!backend) return;
  try {
    void Promise.resolve(run(backend)).catch(() => undefined);
  } catch {
    // Ölçüm hatası oyunu etkilemez.
  }
}

export function track<E extends AnalyticsEvent>(event: E, params: AnalyticsEvents[E]): void {
  safely((b) => {
    const flat: Record<string, string | number> = {};
    for (const [key, value] of Object.entries(params)) {
      flat[key] = typeof value === 'boolean' ? (value ? 1 : 0) : (value as string | number);
    }
    return b.log(event, flat);
  });
}

export function setUserProps(props: AnalyticsUserProps): void {
  safely((b) => b.setUserProps(props as Record<string, string>));
}

export function trackScreen(name: string): void {
  safely((b) => b.screen(name));
}
