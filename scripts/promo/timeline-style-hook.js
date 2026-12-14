/**
 * "Gardırop" videosunun kısa, oyunla açılan sürümü (sosyal medya için).
 * Reels ölçümleri (2026-12-14): 19 sn'lik videolarda izleyiciler 3–5. saniyede çıkıyordu.
 * Bu yüzden ilk karede oyunun gerçek gardırop ekranı (kostümler değişiyor) ve soru yazısı var;
 * giriş animasyonu, klon ordusu ve podyum sahneleri yok.
 * Sıra: gardırop → bütün kadro → kısa oynanış → kapanış. Sahne style.js, ses make-video.py --video style-hook.
 */
(function () {
  const T = {
    // Gardırop kesiti TR'de 101 kare (3,37 sn): sahne 3,3 sn'de biter ki ekran boş kalmasın.
    wardrobe: [0, 3.3],       // oyundan Penguenim ekranı: beş kostüm, her biri 0,7 sn
    cast: [3.3, 4.7],         // bütün kadro dans eder
    play: [4.7, 6.4],         // kısa oynanış
    end: [6.4, 9.2],          // kapanış kartı
  };
  T.total = T.end[1];
  // style.js: sahnelerin sırası ve "giriş animasyonu yok" işareti.
  const ORDER = ['wardrobe', 'cast', 'play'];
  const HOOK = true;

  // Podyum bu sürümde yok; style.js'in beklediği adlar boş kalır.
  const LOOKS = [];
  T.lookStarts = [];
  const FLASHES = [];

  const CLIPS = [
    { name: 'wardrobe', start: T.wardrobe[0], end: T.wardrobe[1], from: 0 },
    { name: 'play', start: T.play[0], end: T.play[1], from: 0 },
  ];

  const TEXT = {
    en: {
      wardrobe: 'Which look\nis yours? 👇',
      cast: '25 costume pieces.\nThousands of combos. ✨',
      play: 'Then slide, bump,\nget home!',
      tagline: 'Slide, bump, come home.',
      cta: 'Out now · Free',
      stores: 'App Store  ·  Google Play',
      ctaSoon: 'Out now on the App Store · Free',
      storesSoon: 'Coming soon to Google Play',
      ctaBoth: 'Out now · Free',
      storesBoth: 'App Store  ·  Google Play',
    },
    tr: {
      wardrobe: 'Hangisi\nsenin tarzın? 👇',
      cast: '25 kostüm parçası,\nbinlerce kombin ✨',
      play: 'Sonra kay, çarp,\nyuvana dön!',
      tagline: 'Kay, çarp, yuvana dön.',
      cta: 'Şimdi çıktı · Ücretsiz',
      stores: 'App Store  ·  Google Play',
      ctaSoon: "Şimdi App Store'da · Ücretsiz",
      storesSoon: "Google Play'de çok yakında",
      ctaBoth: 'Şimdi çıktı · Ücretsiz',
      storesBoth: 'App Store  ·  Google Play',
    },
  };

  // Ses işaretleri: [saniye, dosya, düzey (0–1)]. Gardırop dokunuşları ve oynanış sesleri make-video.py'de.
  const SOUNDS = [];
  SOUNDS.push([T.cast[0] + 0.02, 'enter', 0.9], [T.cast[0] + 0.3, 'star', 0.7]);
  SOUNDS.push([T.end[0] + 0.05, 'win', 1.0]);
  for (let i = 0; i < 7; i++) SOUNDS.push([T.end[0] + 0.25 + i * 0.07, 'tick', 0.8]);

  window.PROMO = { T, CLIPS, TEXT, SOUNDS, LOOKS, FLASHES, ORDER, HOOK };
})();
