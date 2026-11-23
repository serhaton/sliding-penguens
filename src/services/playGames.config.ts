/**
 * Google Play Games kimlikleri (yalnızca Android).
 *
 * Game Center'da başarım ve tablo kimliklerini biz seçeriz (`sp_ach_…`,
 * `sp_lb_…`); Play Games ise her birine kendi kimliğini verir (`CgkI…` ile
 * başlar). Bu tablo ikisini eşler: soldaki ad oyunun kullandığı Game Center
 * kimliği, sağdaki Play Console'un verdiği kimlik.
 *
 * Doldurmak için: Play Console → Play Games Services → Başarımlar / Liderlik
 * tabloları → her satırın kimliğini kopyala. "Kaynakları al" (Get resources)
 * bağlantısı hepsini tek listede verir.
 *
 * Boş bırakılan kimlik Play Games'e bildirilmez; oyun içindeki başarım ve coin
 * ödülü bundan etkilenmez.
 */
export const playGamesIds: Readonly<Record<string, string>> = {
  // Liderlik tabloları
  sp_lb_total_stars: '',
  sp_lb_daily_streak: '',
  sp_lb_hard_cpu_wins: '',

  // Başarımlar
  sp_ach_first_igloo: '',
  sp_ach_levels_10: '',
  sp_ach_levels_30: '',
  sp_ach_levels_60: '',
  sp_ach_levels_90: '',
  sp_ach_three_stars_10: '',
  sp_ach_three_stars_50: '',
  sp_ach_no_undo_10: '',
  sp_ach_turn_master: '',
  sp_ach_cracked_ice_master: '',
  sp_ach_sleepy_friend: '',
  sp_ach_streak_7: '',
  sp_ach_streak_30: '',
  sp_ach_first_duel_win: '',
  sp_ach_beat_hard_cpu: '',
  sp_ach_duel_wins_25: '',
  sp_ach_block_3: '',
  sp_ach_collector_5: '',
};
