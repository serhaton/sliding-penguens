/**
 * Tanıtım videosunun zaman çizelgesi, metinleri ve ses işaretleri.
 * Süreler saniyedir. Sahne (scene.js) ve ses karışımı (make-video.py) buradan okur.
 */
(function () {
  const T = {
    hookEnd: 2.35,       // çarpma sahnesinin sonu (camın dağılması 1.95'te başlar)
    shatter: 1.95,
    impact: 0.55,
    rio: [2.0, 2.6, 3.6],        // yolculuk başlar, varış, ayrılış
    london: [3.6, 4.15, 5.15],
    tokyo: [5.15, 5.75, 6.75],
    wide: [6.75, 7.35],          // uzak çekim
    home: [7.35, 8.75],          // Güney Kutbu'na dönüş ve kayış
    dive: [8.75, 9.25],          // Antarktika'ya dalış, beyaz geçiş
    play: [9.25, 15.85],         // oynanış
    end: [15.85, 19.0],          // kapanış kartı
  };
  T.total = T.end[1];

  // Oynanış klipleri: clips/<name>/NNNN.jpg (30 kare/sn), `from` klibin içindeki başlangıç saniyesi.
  const CLIPS = [
    { name: 'clip1', start: 9.25, end: 11.25, from: 0 },
    { name: 'clip2', start: 11.25, end: 13.25, from: 0 },
    { name: 'clip3', start: 13.25, end: 15.85, from: 0 },
  ];

  const TEXT = {
    en: {
      hook: 'Wrong turn.\nAgain. 🙄',
      bonk: 'BONK!',
      rio: 'Rio: way too hot 🥵',
      london: 'London: tea yes, ice no ☕',
      tokyo: 'Tokyo: too loud 🎧',
      wide: 'Time to slide home! 🧊',
      clips: ['Tap. Slide. Wheee!', 'Bump to stop! 💥', 'Everyone home! ⭐'],
      tagline: 'Slide, bump, come home.',
      cta: 'Out now on the App Store · Free',
      stores: 'Coming soon to Google Play',
      ctaBoth: 'Out now · Free',
      storesBoth: 'App Store  ·  Google Play',
    },
    tr: {
      hook: 'Yine yanlış\nyere kaydı. 🙄',
      bonk: 'BONK!',
      rio: 'Rio: Fazla sıcak 🥵',
      london: 'Londra: Çay var, buz yok ☕',
      tokyo: 'Tokyo: Çok gürültülü 🎧',
      wide: 'Eve kayma vakti! 🧊',
      clips: ['Dokun, kaysın!', 'Çarp, dursun! 💥', 'Herkes yuvada! ⭐'],
      tagline: 'Kay, çarp, yuvana dön.',
      cta: "Şimdi App Store'da · Ücretsiz",
      stores: "Google Play'de çok yakında",
      ctaBoth: 'Şimdi çıktı · Ücretsiz',
      storesBoth: 'App Store  ·  Google Play',
    },
  };

  // Ses işaretleri: [saniye, dosya, düzey (0–1)]. Oynanışın sesleri klip çözümlemesinden eklenir.
  const SOUNDS = [
    [0.0, 'slide', 0.9],
    [0.18, 'slide', 0.6],
    [T.impact, 'bump', 1.0],
    [T.impact + 0.02, 'crack', 1.0],
    [0.62, 'nope', 0.8],
    [T.shatter, 'crack', 1.0],
    [T.shatter + 0.08, 'crack', 0.7],
    [T.rio[1] - 0.05, 'tap', 0.9],
    [T.rio[1] + 0.12, 'wake', 0.7],
    [T.london[0] + 0.05, 'slide', 0.5],
    [T.london[1] - 0.05, 'tap', 0.9],
    [T.london[1] + 0.12, 'wake', 0.7],
    [T.tokyo[0] + 0.05, 'slide', 0.5],
    [T.tokyo[1] - 0.05, 'tap', 0.9],
    [T.tokyo[1] + 0.12, 'wake', 0.7],
    [T.wide[1] - 0.2, 'star', 0.7],
    [T.home[0] + 0.25, 'slide', 0.8],
    [T.home[0] + 0.4, 'slide', 0.7],
    [T.home[0] + 0.55, 'slide', 0.6],
    [T.home[1] - 0.25, 'enter', 0.9],
    [T.dive[1] - 0.15, 'star', 0.9],
    [T.end[0] + 0.05, 'win', 1.0],
  ];
  // Kapanıştaki harfler tek tek düşer.
  for (let i = 0; i < 7; i++) SOUNDS.push([T.end[0] + 0.25 + i * 0.07, 'tick', 0.8]);

  window.PROMO = { T, CLIPS, TEXT, SOUNDS };
})();
