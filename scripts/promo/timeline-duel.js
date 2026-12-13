/**
 * Dördüncü tanıtım videosu ("Buzul düellosu"): aynı telefonda yüz yüze düello, western şakasıyla.
 * Zaman çizelgesi, metinler ve ses işaretleri; sahne duel.js, ses karışımı make-video.py --video duel.
 */
(function () {
  const T = {
    standoff: [0, 3.2],       // gün batımı, karşı karşıya iki kovboy penguen
    roll: [0.3, 2.6],         // aralarından kartopu yuvarlanır
    stare: [3.2, 5.0],        // göz göze; saat tıkırdar
    draw: 4.35,               // "DRAW!"
    play: [5.0, 11.4],        // masada tek telefon: gerçek düello
    block: 7.0,               // ikinci yazı
    score: [11.4, 15.8],      // skor tabelası
    points: [12.0, 12.75, 13.5, 14.25], // Pip, Tango, Pip, Pip → 3–1
    rematch: 14.85,
    end: [15.8, 19.0],        // kapanış kartı
  };
  T.total = T.end[1];
  /** Sayıyı alan: 0 Pip, 1 Tango. */
  T.scorers = [0, 1, 0, 0];

  // Oyundan alınan görüntüler: clips/<dil>/<ad>/NNNN.jpg (30 kare/sn).
  const CLIPS = [{ name: 'duel', start: T.play[0], end: T.play[1], from: 0 }];

  const TEXT = {
    en: {
      standoff: "This ice ain't big enough\nfor the two of us. 🤠",
      draw: 'DRAW!',
      phone: 'One phone. Two players. 📱',
      block: 'Block your rival.\nSlide home first!',
      names: ['PIP', 'TANGO'],
      score: 'First to 3 wins 🏆',
      rematch: 'REMATCH!',
      tagline: '2 players · 1 phone',
      cta: 'Out now on App Store & Google Play',
      stores: 'Free · iPhone & Android',
    },
    tr: {
      standoff: 'Bu buzul\nikimize dar! 🤠',
      draw: 'ÇEK!',
      phone: 'Tek telefon. İki oyuncu. 📱',
      block: 'Rakibinin yolunu kes,\nyuvaya ilk sen var!',
      names: ['PITI', 'MANDİ'],
      score: '3 oyun alan kazanır 🏆',
      rematch: 'RÖVANŞ!',
      tagline: '2 oyuncu · 1 telefon',
      cta: "Şimdi App Store ve Google Play'de",
      stores: 'Ücretsiz · iPhone ve Android',
    },
  };

  // Ses işaretleri: [saniye, dosya, düzey (0–1)]. whistle ve wind make-video.py'de üretilir.
  const SOUNDS = [];
  SOUNDS.push([0.05, 'wind', 0.9], [0.35, 'whistle', 0.9]);
  for (let at = T.roll[0] + 0.2; at < T.roll[1]; at += 0.45) SOUNDS.push([at, 'bump', 0.25]);
  for (let at = T.stare[0] + 0.1; at < T.draw; at += 0.5) SOUNDS.push([at, 'tick', 1.0]);
  SOUNDS.push([T.draw - 0.03, 'tap', 1.0], [T.draw, 'win', 0.8]);
  SOUNDS.push([T.play[0] + 0.05, 'enter', 0.8], [T.block, 'tap', 0.7]);
  SOUNDS.push([T.score[0] + 0.05, 'enter', 0.8]);
  T.points.forEach((at, i) => {
    SOUNDS.push([at, 'bump', 0.9], [at + 0.05, 'star', i === 3 ? 1.0 : 0.7]);
  });
  SOUNDS.push([T.points[3] + 0.1, 'win', 1.0]);
  SOUNDS.push([T.rematch, 'nope', 1.0], [T.rematch + 0.45, 'nope', 0.7]);
  SOUNDS.push([T.end[0] + 0.05, 'win', 1.0]);
  for (let i = 0; i < 7; i++) SOUNDS.push([T.end[0] + 0.25 + i * 0.07, 'tick', 0.8]);

  window.PROMO = { T, CLIPS, TEXT, SOUNDS };
})();
