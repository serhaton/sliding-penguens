/**
 * "Buzul düellosu" videosunun kısa, oyunla açılan sürümü (sosyal medya için).
 * Reels ölçümleri (2026-12-14): 19 sn'lik videolarda izleyiciler 3–5. saniyede çıkıyordu.
 * Bu yüzden ilk karede telefondaki gerçek düello ve meydan okuyan yazı ekranda; kovboy sahneleri yok.
 * Sıra: oyun → skor tabelası (3–1, rövanş) → kapanış. Sahne duel.js, ses make-video.py --video duel-hook.
 */
(function () {
  const T = {
    play: [0, 4.4],           // masada tek telefon: gerçek düello, ilk kareden ekranda
    score: [4.4, 7.6],        // skor tabelası
    points: [4.9, 5.4, 5.9, 6.4], // Pip, Tango, Pip, Pip → 3–1
    rematch: 6.9,
    end: [7.6, 10.0],         // kapanış kartı
  };
  T.total = T.end[1];
  /** Sayıyı alan: 0 Pip, 1 Tango. */
  T.scorers = [0, 1, 0, 0];
  // duel.js: sahnelerin sırası ve "giriş animasyonu yok" işareti.
  const ORDER = ['play', 'score'];
  const HOOK = true;

  // Kaydın son 4,4 sn'si (6,4 sn'lik kesitin 2. saniyesinden): sonuç kartıyla biter.
  // 2,0 sn hamle aralığının (0,4 sn) katı; make-video.py'deki hamle sesleri böylece yerinde kalır.
  const CLIPS = [{ name: 'duel', start: T.play[0], end: T.play[1], from: 2.0 }];

  const TEXT = {
    en: {
      phone: 'Can you beat\nyour friend? 🤠📱',
      block: '',
      names: ['PIP', 'TANGO'],
      score: 'First to 3 wins 🏆',
      rematch: 'REMATCH!',
      tagline: '2 players · 1 phone',
      cta: 'Out now on App Store & Google Play',
      stores: 'Free · iPhone & Android',
    },
    tr: {
      phone: 'Arkadaşını\nyenebilir misin? 🤠📱',
      block: '',
      names: ['PITI', 'MANDİ'],
      score: '3 oyun alan kazanır 🏆',
      rematch: 'RÖVANŞ!',
      tagline: '2 oyuncu · 1 telefon',
      cta: "Şimdi App Store ve Google Play'de",
      stores: 'Ücretsiz · iPhone ve Android',
    },
  };

  const SOUNDS = [];
  SOUNDS.push([0.0, 'enter', 0.8]);
  SOUNDS.push([T.score[0] + 0.05, 'enter', 0.8]);
  T.points.forEach((at, i) => {
    SOUNDS.push([at, 'bump', 0.9], [at + 0.05, 'star', i === 3 ? 1.0 : 0.7]);
  });
  SOUNDS.push([T.points[3] + 0.1, 'win', 1.0]);
  SOUNDS.push([T.rematch, 'nope', 1.0], [T.rematch + 0.45, 'nope', 0.7]);
  SOUNDS.push([T.end[0] + 0.05, 'win', 1.0]);
  for (let i = 0; i < 7; i++) SOUNDS.push([T.end[0] + 0.25 + i * 0.07, 'tick', 0.8]);

  window.PROMO = { T, CLIPS, TEXT, SOUNDS, ORDER, HOOK };
})();
