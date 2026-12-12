/**
 * Üçüncü tanıtım videosu ("Sabah rutini"): günlük bulmaca ve şans çarkı.
 * Zaman çizelgesi, metinler ve ses işaretleri; sahne daily.js, ses karışımı make-video.py --video daily.
 */
(function () {
  const T = {
    wake: [0, 2.2],
    alarm: 0.35,              // çalar saat çalmaya başlar
    jump: 0.75,               // Piti yataktan fırlar
    puzzle: [2.2, 6.4],       // telefonda gerçek günlük bulmaca
    solved: 5.9,              // bulmaca çözülür: coinler saçılır
    wheel: [6.4, 10.6],       // şov sahnesinde dev çark
    spin: [7.05, 9.3],        // çark döner, durur
    win: 9.45,                // taç: POF
    again: [10.6, 13.4],      // bir daha çevirmeye çalışır: "yarın gel"
    nope: 11.35,              // Piti ağlamaya başlar
    streak: [13.4, 15.8],     // günler hızla geçer, seri artar
    end: [15.8, 19.0],        // kapanış kartı
  };
  T.total = T.end[1];
  T.days = 6;                 // seri sayacı 1'den 7'ye: 6 sabah
  T.dayLength = (T.streak[1] - T.streak[0] - 0.4) / T.days;
  /** Çarkın dönüşü: 0 → 1 (yavaşlayarak). */
  T.spinTurns = 4.6;

  // Oyundan alınan görüntüler: clips/<dil>/<ad>/NNNN.jpg (30 kare/sn).
  const CLIPS = [
    { name: 'puzzle', start: T.puzzle[0], end: T.puzzle[1], from: 0 },
    { name: 'wheel', start: T.again[0], end: T.again[1], from: 0 },
  ];

  const TEXT = {
    en: {
      alarm: 'BRRRING!',
      puzzle: 'Brain first 🧠',
      wheel: 'Then luck 🎡',
      again: '…come back tomorrow.',
      streak: 'days',
      tagline: 'Slide, bump, come home.',
      cta: 'Out now on App Store & Google Play',
      stores: 'Free · iPhone & Android',
      ctaApple: 'Out now on the App Store · Free',
      storesApple: '',
    },
    tr: {
      alarm: 'DIRRRN!',
      puzzle: 'Önce beyin 🧠',
      wheel: 'Sonra şans 🎡',
      again: '…yarın gel.',
      streak: 'gün',
      tagline: 'Kay, çarp, yuvana dön.',
      cta: "Şimdi App Store ve Google Play'de",
      stores: 'Ücretsiz · iPhone ve Android',
      ctaApple: "Şimdi App Store'da · Ücretsiz",
      storesApple: '',
    },
  };

  /** Çarkın dönüş açısı (tur cinsinden), t anında. */
  T.wheelTurn = (t) => {
    const p = Math.max(0, Math.min(1, (t - T.spin[0]) / (T.spin[1] - T.spin[0])));
    return T.spinTurns * (1 - Math.pow(1 - p, 3));
  };

  // Ses işaretleri: [saniye, dosya, düzey (0–1)].
  const SOUNDS = [];
  // Çalar saat: hızlı tıkırtı dizisi
  for (let at = T.alarm; at < T.jump + 0.35; at += 0.06) SOUNDS.push([at, 'tick', 0.9]);
  SOUNDS.push([T.jump, 'wake', 1.0], [T.jump + 0.05, 'bump', 0.7]);
  SOUNDS.push([T.puzzle[0] + 0.05, 'enter', 0.8]);
  SOUNDS.push([T.solved, 'win', 0.9]);
  for (let i = 0; i < 5; i++) SOUNDS.push([T.solved + 0.15 + i * 0.08, 'star', 0.7]);
  SOUNDS.push([T.wheel[0] + 0.05, 'enter', 0.8], [T.spin[0] - 0.05, 'tap', 1.0]);
  // Çarkın tıkırtısı: her dilim geçişinde, yavaşladıkça seyrekleşir.
  {
    let last = 0;
    for (let t = T.spin[0]; t < T.spin[1]; t += 1 / 60) {
      const slice = Math.floor(T.wheelTurn(t) * 8);
      if (slice !== last) {
        SOUNDS.push([t, 'tick', 0.75]);
        last = slice;
      }
    }
  }
  SOUNDS.push([T.win - 0.05, 'slide', 0.8], [T.win, 'star', 1.0], [T.win + 0.1, 'win', 1.0]);
  SOUNDS.push([T.again[0] + 0.3, 'tap', 1.0], [T.again[0] + 0.55, 'tap', 1.0], [T.again[0] + 0.8, 'tap', 1.0]);
  SOUNDS.push([T.nope, 'nope', 1.0], [T.nope + 0.5, 'nope', 0.7]);
  for (let d = 0; d < T.days; d++) {
    const at = T.streak[0] + 0.2 + (d + 1) * T.dayLength - 0.1;
    SOUNDS.push([at, 'wake', 0.6], [at + 0.05, 'star', 0.6]);
  }
  SOUNDS.push([T.end[0] + 0.05, 'win', 1.0]);
  for (let i = 0; i < 7; i++) SOUNDS.push([T.end[0] + 0.25 + i * 0.07, 'tick', 0.8]);

  window.PROMO = { T, CLIPS, TEXT, SOUNDS };
})();
