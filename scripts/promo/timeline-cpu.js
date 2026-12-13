/**
 * Beşinci tanıtım videosu ("Bilgisayara karşı"): üç zorluk, üç karakter.
 * Zaman çizelgesi, metinler ve ses işaretleri; sahne cpu.js, ses karışımı make-video.py --video cpu.
 */
(function () {
  const T = {
    intro: [0, 3.0],          // Pip ısınır, önünde üç kart: Kolay, Orta, Zor
    pick: 2.3,                // "Kolay" kartı öne çıkar
    easy: [3.0, 6.0],         // uykucu rakip
    easyWin: 4.3,             // Pip tek hamlede kazanır
    splash: 5.15,             // uykucu suya düşer
    medium: [6.0, 9.0],       // ukala rakip
    mediumWin: 7.9,           // kıl payı
    boss: [9.0, 10.8],        // final boss girişi
    thunder: 9.15,
    calc: 10.0,               // "HESAPLANDI."
    play: [10.8, 14.6],       // gerçek oyun: Zor seviyeye karşı
    win: [14.6, 16.4],        // Pip kazanır, boss'un gözlüğü düşer
    end: [16.4, 19.0],        // kapanış kartı
  };
  T.total = T.end[1];

  // Oyundan alınan görüntüler: clips/<dil>/<ad>/NNNN.jpg (30 kare/sn).
  const CLIPS = [{ name: 'cpu', start: T.play[0], end: T.play[1], from: 0 }];

  const TEXT = {
    en: {
      intro: "Tonight's opponent:\nthe computer. 🤖",
      cards: ['EASY', 'MEDIUM', 'HARD'],
      easy: 'Easy: perfect\nfor beginners 😴',
      medium: 'Medium: makes\nyou think 🤓',
      hard: 'Hard: …good luck. 😎',
      thinking: 'Thinking…',
      calc: 'CALCULATED.',
      win1: 'WIN!',
      play: 'Your move… 😰',
      winBurst: 'YOU WIN!',
      win: 'No friends around?\nNo problem! 💪',
      tagline: 'Vs. computer · 3 levels',
      cta: 'Out now on App Store & Google Play',
      stores: 'Free · iPhone & Android',
    },
    tr: {
      intro: 'Bu akşamki rakibim:\nbilgisayar. 🤖',
      cards: ['KOLAY', 'ORTA', 'ZOR'],
      easy: 'Kolay: Yeni\nbaşlayanlara 😴',
      medium: 'Orta: Biraz\nkafa yorar 🤓',
      hard: 'Zor: …iyi şanslar. 😎',
      thinking: 'Düşünüyor…',
      calc: 'HESAPLANDI.',
      win1: 'KAZANDIN!',
      play: 'Sıra sende… 😰',
      winBurst: 'KAZANDIN!',
      win: 'Arkadaşın yanında yok mu?\nSorun değil! 💪',
      tagline: 'Bilgisayara karşı · 3 zorluk',
      cta: "Şimdi App Store ve Google Play'de",
      stores: 'Ücretsiz · iPhone ve Android',
    },
  };

  // Ses işaretleri: [saniye, dosya, düzey (0–1)]. bell, snore, splash, thunder make-video.py'de üretilir.
  const SOUNDS = [];
  SOUNDS.push([0.1, 'bell', 0.8]);
  for (let at = 0.5; at < 2.2; at += 0.42) SOUNDS.push([at, 'tap', 0.45]);
  SOUNDS.push([T.pick, 'enter', 0.9]);
  SOUNDS.push([T.easy[0] + 0.15, 'snore', 0.9], [T.easy[0] + 0.95, 'snore', 0.7]);
  SOUNDS.push([T.easyWin - 0.25, 'slide', 0.8], [T.easyWin, 'star', 0.9]);
  SOUNDS.push([T.splash - 0.25, 'slide', 0.6], [T.splash, 'splash', 1.0]);
  for (let at = T.medium[0] + 0.3; at < T.mediumWin - 0.3; at += 0.18) SOUNDS.push([at, 'tick', 0.45]);
  SOUNDS.push([T.mediumWin - 0.3, 'slide', 0.8], [T.mediumWin, 'star', 0.9], [T.mediumWin + 0.1, 'nope', 0.6]);
  SOUNDS.push([T.thunder, 'thunder', 1.0], [T.boss[0] + 0.5, 'bump', 0.7], [T.boss[0] + 0.85, 'bump', 0.7]);
  SOUNDS.push([T.calc, 'tap', 1.0], [T.calc + 0.05, 'crack', 0.35]);
  SOUNDS.push([T.play[0] + 0.05, 'enter', 0.8]);
  SOUNDS.push([T.win[0] + 0.05, 'win', 1.0], [T.win[0] + 0.25, 'crack', 1.0]);
  SOUNDS.push([T.end[0] + 0.05, 'win', 1.0]);
  for (let i = 0; i < 7; i++) SOUNDS.push([T.end[0] + 0.25 + i * 0.07, 'tick', 0.8]);

  window.PROMO = { T, CLIPS, TEXT, SOUNDS };
})();
