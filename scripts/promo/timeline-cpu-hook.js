/**
 * "Bilgisayara karşı" videosunun kısa, oyunla açılan sürümü (sosyal medya için).
 * Reels ölçümleri (2026-12-14): 19 sn'lik videolarda izleyiciler 3–5. saniyede çıkıyordu.
 * Bu yüzden ilk karede tahta ve meydan okuyan yazı ekranda; giriş animasyonu ve hikâye sahneleri yok.
 * Sıra: oyun (Zor seviyeye karşı) → zafer → kapanış. Sahne cpu.js, ses make-video.py --video cpu-hook.
 */
(function () {
  const T = {
    play: [0, 3.8],           // gerçek oyun: Zor seviyeye karşı, ilk kareden ekranda
    win: [3.8, 5.6],          // Pip kazanır, boss'un gözlüğü düşer
    end: [5.6, 8.4],          // kapanış kartı
  };
  T.total = T.end[1];
  // cpu.js: sahnelerin sırası ve "giriş animasyonu yok" işareti.
  const ORDER = ['play', 'win'];
  const HOOK = true;

  const CLIPS = [{ name: 'cpu', start: T.play[0], end: T.play[1], from: 0 }];

  const TEXT = {
    en: {
      play: 'Can you beat\nHARD mode? 😎',
      winBurst: 'YOU WIN!',
      win: 'No friends around?\nNo problem! 💪',
      tagline: 'Vs. computer · 3 levels',
      cta: 'Out now on App Store & Google Play',
      stores: 'Free · iPhone & Android',
    },
    tr: {
      play: 'Zor seviyeyi\nyenebilir misin? 😎',
      winBurst: 'KAZANDIN!',
      win: 'Arkadaşın yanında yok mu?\nSorun değil! 💪',
      tagline: 'Bilgisayara karşı · 3 zorluk',
      cta: "Şimdi App Store ve Google Play'de",
      stores: 'Ücretsiz · iPhone ve Android',
    },
  };

  const SOUNDS = [];
  SOUNDS.push([0.0, 'enter', 0.8]);
  SOUNDS.push([T.win[0] + 0.05, 'win', 1.0], [T.win[0] + 0.25, 'crack', 1.0]);
  SOUNDS.push([T.end[0] + 0.05, 'win', 1.0]);
  for (let i = 0; i < 7; i++) SOUNDS.push([T.end[0] + 0.25 + i * 0.07, 'tick', 0.8]);

  window.PROMO = { T, CLIPS, TEXT, SOUNDS, ORDER, HOOK };
})();
