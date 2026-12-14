/**
 * "Sabah rutini" videosunun kısa, oyunla açılan sürümü (sosyal medya için).
 * Reels ölçümleri (2026-12-14): 19 sn'lik videolarda izleyiciler 3–5. saniyede çıkıyordu.
 * Bu yüzden ilk karede gerçek günlük bulmaca ve meydan okuyan yazı ekranda; uyanma sahnesi yok.
 * Sıra: günlük bulmaca → şans çarkı (taç) → kapanış. Sahne daily.js, ses make-video.py --video daily-hook.
 */
(function () {
  const T = {
    puzzle: [0, 4.2],         // telefonda gerçek günlük bulmaca, ilk kareden ekranda
    solved: 3.7,              // bulmaca çözülür: coinler saçılır
    wheel: [4.2, 7.6],        // şov sahnesinde dev çark
    spin: [4.45, 6.45],       // çark döner, durur
    win: 6.6,                 // taç: POF
    end: [7.6, 10.2],         // kapanış kartı
  };
  T.total = T.end[1];
  T.spinTurns = 4.2;
  // daily.js: sahnelerin sırası ve "giriş animasyonu yok" işareti.
  const ORDER = ['puzzle', 'wheel'];
  const HOOK = true;

  const CLIPS = [{ name: 'puzzle', start: T.puzzle[0], end: T.puzzle[1], from: 0 }];

  const TEXT = {
    en: {
      puzzle: "Can you solve\ntoday's puzzle? 🧠",
      wheel: 'Then spin for a prize 🎡',
      tagline: 'A new puzzle every day',
      cta: 'Out now on App Store & Google Play',
      stores: 'Free · iPhone & Android',
      ctaApple: 'Out now on the App Store · Free',
      storesApple: '',
    },
    tr: {
      puzzle: 'Bugünün bulmacasını\nçözebilir misin? 🧠',
      wheel: 'Sonra çarkı çevir 🎡',
      tagline: 'Her gün yeni bir bulmaca',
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

  const SOUNDS = [];
  SOUNDS.push([0.0, 'enter', 0.8]);
  SOUNDS.push([T.solved, 'win', 0.9]);
  for (let i = 0; i < 5; i++) SOUNDS.push([T.solved + 0.15 + i * 0.08, 'star', 0.7]);
  SOUNDS.push([T.wheel[0] + 0.05, 'enter', 0.8], [T.spin[0] - 0.05, 'tap', 1.0]);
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
  SOUNDS.push([T.end[0] + 0.05, 'win', 1.0]);
  for (let i = 0; i < 7; i++) SOUNDS.push([T.end[0] + 0.25 + i * 0.07, 'tick', 0.8]);

  window.PROMO = { T, CLIPS, TEXT, SOUNDS, ORDER, HOOK };
})();
