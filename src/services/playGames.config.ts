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
  sp_lb_total_stars: 'CgkI0Z3ioOIMEAIQEw',
  sp_lb_daily_streak: 'CgkI0Z3ioOIMEAIQFA',
  sp_lb_hard_cpu_wins: 'CgkI0Z3ioOIMEAIQFQ',

  // Başarımlar
  sp_ach_first_igloo: 'CgkI0Z3ioOIMEAIQAQ',
  sp_ach_levels_10: 'CgkI0Z3ioOIMEAIQAg',
  sp_ach_levels_30: 'CgkI0Z3ioOIMEAIQAw',
  sp_ach_levels_60: 'CgkI0Z3ioOIMEAIQBA',
  sp_ach_levels_90: 'CgkI0Z3ioOIMEAIQBQ',
  sp_ach_three_stars_10: 'CgkI0Z3ioOIMEAIQBg',
  sp_ach_three_stars_50: 'CgkI0Z3ioOIMEAIQBw',
  sp_ach_no_undo_10: 'CgkI0Z3ioOIMEAIQCA',
  sp_ach_turn_master: 'CgkI0Z3ioOIMEAIQCQ',
  sp_ach_cracked_ice_master: 'CgkI0Z3ioOIMEAIQCg',
  sp_ach_sleepy_friend: 'CgkI0Z3ioOIMEAIQCw',
  sp_ach_streak_7: 'CgkI0Z3ioOIMEAIQDA',
  sp_ach_streak_30: 'CgkI0Z3ioOIMEAIQDQ',
  sp_ach_first_duel_win: 'CgkI0Z3ioOIMEAIQDg',
  sp_ach_beat_hard_cpu: 'CgkI0Z3ioOIMEAIQDw',
  sp_ach_duel_wins_25: 'CgkI0Z3ioOIMEAIQEA',
  sp_ach_block_3: 'CgkI0Z3ioOIMEAIQEQ',
  sp_ach_collector_5: 'CgkI0Z3ioOIMEAIQEg',

  // Çöl kıtası: Play Console'da henüz oluşturulmadı (boş kimlik bildirilmez).
  sp_ach_desert_arrival: 'CgkI0Z3ioOIMEAIQFg',
  sp_ach_quicksand_master: 'CgkI0Z3ioOIMEAIQFw',
  sp_ach_wind_master: 'CgkI0Z3ioOIMEAIQGA',
  sp_ach_snake_charmer: 'CgkI0Z3ioOIMEAIQGQ',
  sp_ach_desert_stars: 'CgkI0Z3ioOIMEAIQGg',
  sp_ach_desert_wardrobe: 'CgkI0Z3ioOIMEAIQGw',
};
