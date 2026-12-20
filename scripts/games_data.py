"""Başarımlar ve liderlik tabloları: Play Games ve Game Center betiklerinin ortak listesi.

Oyundaki koşullar src/game/achievements.ts, adlar src/i18n içinde. Burada
mağazalara yazılan başlık, açıklama ve puanlar durur.
"""

# (oyundaki kimlik, puan, İngilizce ad, İngilizce açıklama, Türkçe ad, Türkçe açıklama)
# Adlar oyunun kendi yazılarıyla aynı (src/i18n). Puanların toplamı 1000'i geçemez.
ACHIEVEMENTS = [
    ('first-igloo', 10, 'First igloo', 'Bring a penguin home to its igloo for the first time.',
     'İlk igloo', 'Bir pengueni ilk kez iglosuna ulaştır.'),
    ('levels-10', 20, '10 levels', 'Complete 10 levels.', '10 bölüm', '10 bölüm bitir.'),
    ('levels-30', 45, 'Ice Shore explorer', 'Complete 30 levels.', 'Buz Kıyısı kâşifi', '30 bölüm bitir.'),
    ('levels-60', 65, '60 levels', 'Complete 60 levels.', '60 bölüm', '60 bölüm bitir.'),
    ('levels-90', 110, 'Conqueror of Antarctica', 'Complete all 90 levels in Antarctica.',
     'Antarktika fatihi', "Antarktika'daki 90 bölümün hepsini bitir."),
    ('three-stars-10', 20, '3 stars, 10 times', 'Earn 3 stars on 10 levels.',
     '10 kez 3 yıldız', '10 bölümde 3 yıldız al.'),
    ('three-stars-50', 90, '3 stars, 50 times', 'Earn 3 stars on 50 levels.',
     '50 kez 3 yıldız', '50 bölümde 3 yıldız al.'),
    ('no-undo-10', 35, '10 levels without undo', 'Complete 10 levels without using undo.',
     'Geri almadan 10 bölüm', 'Geri al kullanmadan 10 bölüm bitir.'),
    ('turn-master', 45, 'Turn master', 'Complete every level of Spin Glacier (levels 11 to 20).',
     'Dönme ustası', 'Dönme Buzulu\'nun bütün bölümlerini bitir (11-20. bölümler).'),
    ('cracked-ice-master', 45, 'Cracked ice master', 'Complete every level of the Cracked Ice episode (levels 31 to 60).',
     'Çatlak buz ustası', 'Çatlak Buz macerasının bütün bölümlerini bitir (31-60. bölümler).'),
    ('sleepy-friend', 45, 'Friend of the sleepy', 'Complete every level of the Sleepy Penguin episode (levels 61 to 90).',
     'Uykucuların dostu', 'Uyuyan Penguen macerasının bütün bölümlerini bitir (61-90. bölümler).'),
    ('streak-7', 45, '7-day streak', 'Solve the daily puzzle 7 days in a row.',
     '7 günlük seri', 'Günlük bulmacayı 7 gün üst üste çöz.'),
    ('streak-30', 130, '30-day streak', 'Solve the daily puzzle 30 days in a row.',
     '30 günlük seri', 'Günlük bulmacayı 30 gün üst üste çöz.'),
    ('first-duel-win', 20, 'First duel win', 'Win your first duel.', 'İlk düello galibiyeti', 'İlk düellonu kazan.'),
    ('beat-hard-cpu', 65, 'Beat the hard computer', 'Win a duel against the computer on hard.',
     'Zor yapay zekâyı yen', 'Zor seviyedeki bilgisayara karşı bir düello kazan.'),
    ('duel-wins-25', 90, '25 duel wins', 'Win 25 duels.', '25 düello galibiyeti', '25 düello kazan.'),
    ('block-3', 35, "Block your rival's path 3 times", "In duels, make your rival's penguin bump into yours and stop 3 times.",
     'Rakibin yolunu 3 kez kes', 'Düelloda rakibinin pengueni 3 kez seninkine çarpıp dursun.'),
    ('collector-5', 45, 'Collector: 5 outfits', 'Own 5 outfits.', 'Koleksiyoncu: 5 kostüm', '5 kostüme sahip ol.'),
    # Çöl kıtası (mağazalarda henüz oluşturulmadı). Eski başarımların puanı değiştirilemediği için
    # kalan 40 puan bunlara paylaştırıldı.
    ('desert-arrival', 5, 'Desert arrival', 'Complete the first level in the desert (level 91).',
     'Çöle varış', 'Çöldeki ilk bölümü bitir (91. bölüm).'),
    ('quicksand-master', 5, 'Sand master', 'Complete every level of the first desert episode (levels 91 to 120).',
     'Kum ustası', 'İlk çöl macerasının bütün bölümlerini bitir (91-120. bölümler).'),
    ('wind-master', 5, 'Dancing with the wind', 'Complete every level of the second desert episode (levels 121 to 150).',
     'Rüzgârla dans', 'İkinci çöl macerasının bütün bölümlerini bitir (121-150. bölümler).'),
    ('snake-charmer', 10, 'Snake charmer', 'Complete every level of the third desert episode (levels 151 to 180).',
     'Yılan terbiyecisi', 'Üçüncü çöl macerasının bütün bölümlerini bitir (151-180. bölümler).'),
    ('desert-stars', 10, 'Desert star', 'Earn 3 stars on all 90 desert levels.',
     'Çöl yıldızı', 'Çöldeki 90 bölümün hepsinde 3 yıldız al.'),
    ('desert-wardrobe', 5, 'Desert wardrobe', 'Own every item of the desert collection.',
     'Çöl gardırobu', 'Çöl koleksiyonunun bütün parçalarına sahip ol.'),
]

# (oyundaki kimlik, en yüksek skor, İngilizce ad, Türkçe ad)
LEADERBOARDS = [
    ('sp_lb_total_stars', 540, 'Total stars', 'Toplam yıldız'),
    ('sp_lb_daily_streak', 100000, 'Daily streak', 'Günlük seri'),
    ('sp_lb_hard_cpu_wins', 1000000, 'Hard computer wins', 'Zor bilgisayar galibiyetleri'),
]

