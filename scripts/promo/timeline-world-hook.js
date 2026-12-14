/**
 * İlk tanıtım videosunun ("Kay, çarp, yuvana dön") kısa, oyunla açılan sürümü (sosyal medya için).
 * Reels ölçümleri (2026-12-14): 19 sn'lik videolarda izleyiciler 3–5. saniyede çıkıyordu.
 * İlk karede gerçek oyun tahtası ve meydan okuyan soru; yerküre turu ve çarpma sahnesi yok.
 * Sıra: üç oynanış klibi (sonuncusu "Harika!" yıldızları) → kapanış. Sahne scene.js,
 * ses make-video.py --video world-hook (klip adları ve kaynakları ilk videoyla aynı).
 */
(function () {
  const T = {
    play: [0, 6.6],           // oynanış, ilk kareden ekranda
    end: [6.6, 9.4],          // kapanış kartı
  };
  T.total = T.end[1];
  const HOOK = true;

  const CLIPS = [
    { name: 'clip1', start: 0, end: 2.0, from: 0 },
    { name: 'clip2', start: 2.0, end: 4.0, from: 0 },
    { name: 'clip3', start: 4.0, end: 6.6, from: 0 },
  ];

  const TEXT = {
    en: {
      clips: ['Can you solve\nthis puzzle? 🤔', 'Bump to stop! 💥', 'Everyone home! ⭐'],
      tagline: 'Slide, bump, come home.',
      cta: 'Out now on the App Store · Free',
      stores: 'Coming soon to Google Play',
      ctaBoth: 'Out now · Free',
      storesBoth: 'App Store  ·  Google Play',
    },
    tr: {
      clips: ['Bu bulmacayı\nçözebilir misin? 🤔', 'Çarp, dursun! 💥', 'Herkes yuvada! ⭐'],
      tagline: 'Kay, çarp, yuvana dön.',
      cta: "Şimdi App Store'da · Ücretsiz",
      stores: "Google Play'de çok yakında",
      ctaBoth: 'Şimdi çıktı · Ücretsiz',
      storesBoth: 'App Store  ·  Google Play',
    },
  };

  // Oynanışın sesleri klip çözümlemesinden (make-video.py CLIP_SOUNDS) eklenir.
  const SOUNDS = [[T.end[0] + 0.05, 'win', 1.0]];
  for (let i = 0; i < 7; i++) SOUNDS.push([T.end[0] + 0.25 + i * 0.07, 'tick', 0.8]);

  window.PROMO = { T, CLIPS, TEXT, SOUNDS, HOOK };
})();
