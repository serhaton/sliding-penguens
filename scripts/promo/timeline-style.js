/**
 * İkinci tanıtım videosu ("Gardırop"): zaman çizelgesi, metinler ve ses işaretleri.
 * Süreler saniyedir. Sahne (style.js) ve ses karışımı (make-video.py --video style) buradan okur.
 */
(function () {
  const T = {
    hook: [0, 2.6],
    poof: 1.55,               // klon ordusunda Piti'nin değiştiği an
    runway: [2.6, 8.6],       // podyum: her kombin 1.2 sn
    cast: [8.6, 10.0],        // bütün kadro
    wardrobe: [10.0, 13.5],   // oyundan Penguenim ekranı
    play: [13.5, 15.8],       // kısa oynanış
    end: [15.8, 19.0],        // kapanış kartı
  };
  T.total = T.end[1];

  /** Podyumdaki kombinler (sprites.py LOOKS ile aynı adlar), sırayla. */
  const LOOKS = ['viking', 'wizard', 'party', 'punk', 'royal'];
  T.lookStarts = LOOKS.map((_, i) => T.runway[0] + i * 1.2);

  // Oyundan alınan görüntüler: clips/<dil>/<ad>/NNNN.jpg (30 kare/sn).
  const CLIPS = [
    { name: 'wardrobe', start: T.wardrobe[0], end: T.wardrobe[1], from: 0 },
    { name: 'play', start: T.play[0], end: T.play[1], from: 0 },
  ];

  const TEXT = {
    en: {
      hook: 'Worst part of being a penguin:\neveryone wears the same tux 🤵',
      hook2: 'Not anymore. 😎',
      poof: 'POOF!',
      looks: ['Viking mode ⚔️', 'Wizard in training 🪄', 'Party animal 🥳', 'Punk, but cute 🤘', 'Royalty 👑'],
      cast: '25 costume pieces.\nThousands of combos. ✨',
      wardrobe: 'Earn coins.\nWear anything. 🪙',
      play: 'Then slide, bump,\nget home!',
      tagline: 'Slide, bump, come home.',
      cta: 'Out now on the App Store · Free',
      stores: '',
      ctaSoon: 'Out now on the App Store · Free',
      storesSoon: 'Coming soon to Google Play',
      ctaBoth: 'Out now · Free',
      storesBoth: 'App Store  ·  Google Play',
    },
    tr: {
      hook: 'Penguen olmanın en zor yanı:\nherkes aynı giyiniyor 🤵',
      hook2: 'Artık değil. 😎',
      poof: 'POF!',
      looks: ['Viking modu ⚔️', 'Büyücü çırağı 🪄', 'Parti hayvanı 🥳', 'Punk ama tatlı 🤘', 'Kraliyet ailesi 👑'],
      cast: '25 kostüm parçası,\nbinlerce kombin ✨',
      wardrobe: 'Coinlerinle aç,\nistediğini giy 🪙',
      play: 'Sonra kay, çarp,\nyuvana dön!',
      tagline: 'Kay, çarp, yuvana dön.',
      cta: "Şimdi App Store'da · Ücretsiz",
      stores: '',
      ctaSoon: "Şimdi App Store'da · Ücretsiz",
      storesSoon: "Google Play'de çok yakında",
      ctaBoth: 'Şimdi çıktı · Ücretsiz',
      storesBoth: 'App Store  ·  Google Play',
    },
  };

  /** Podyumdaki foto flaşları: [saniye, x, y]. Her birinde deklanşör sesi. */
  const FLASHES = [];
  {
    let s = 17;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let t = T.runway[0] + 0.25; t < T.runway[1] - 0.1; t += 0.28 + r() * 0.3) {
      const left = r() < 0.5;
      FLASHES.push([t, left ? 60 + r() * 220 : 800 + r() * 220, 900 + r() * 700]);
    }
  }

  // Ses işaretleri: [saniye, dosya, düzey (0–1)]. Oyundan alınan görüntülerin sesleri make-video.py'de.
  const SOUNDS = [
    [0.45, 'nope', 0.7],
    [T.poof - 0.04, 'slide', 0.8],
    [T.poof, 'crack', 0.7],
    [T.poof + 0.02, 'tap', 1.0],
    [T.poof + 0.1, 'star', 1.0],
    [T.poof + 0.35, 'wake', 0.8],
    [T.runway[0] - 0.05, 'win', 0.8],
  ];
  for (const at of T.lookStarts) {
    SOUNDS.push([at - 0.06, 'slide', 0.7], [at + 0.02, 'tap', 1.0], [at + 0.1, 'star', 0.8]);
  }
  for (const [at] of FLASHES) SOUNDS.push([at, 'tick', 0.55]);
  SOUNDS.push([T.cast[0] + 0.02, 'enter', 0.9], [T.cast[0] + 0.3, 'star', 0.7]);
  SOUNDS.push([T.end[0] + 0.05, 'win', 1.0]);
  for (let i = 0; i < 7; i++) SOUNDS.push([T.end[0] + 0.25 + i * 0.07, 'tick', 0.8]);

  window.PROMO = { T, CLIPS, TEXT, SOUNDS, LOOKS, FLASHES };
})();
