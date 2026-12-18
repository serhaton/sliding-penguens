/**
 * Çöl macerası videoları (sosyal medya, "hook" kuralıyla): altı kısa video, her biri ~9,5 sn.
 *
 *   python3 scripts/promo/make-video.py <çalışma> <çıktı> --video desert-snake [--stores apple|both]
 *
 * Her videoda ilk karede gerçek çöl tahtası ve meydan okuyan soru var; kamera tahtayı
 * bütün gösterir ve videonun can alıcı anında yalnızca bir kez yakınlaşıp uzaklaşır. Kapanışta çöl kıyafetli altı penguen
 * piramitlerin önünde dans eder. Sahne desert.js; kayıtlar record-clips.py --desert.
 *
 * Zamanlar: klibin `rel` değeri bölüm ekranının açılışından itibaren ham kayıttaki saniyedir
 * (oyun ?auto= ile ilk hamleyi açılıştan 1,5 sn sonra, sonrakileri 1,75 sn arayla yapar).
 * `at(clip, rel)` bunu videodaki saniyeye çevirir; kamera ve sesler bu anlara bağlanır.
 *
 * Bu dosya Node'da (make-video.py) window.DESERT_VARIANT ile, tarayıcıda adresteki
 * video=desert-<ad> ile okunur.
 */
(function () {
  const variant =
    window.DESERT_VARIANT ||
    (typeof location !== 'undefined' ? new URLSearchParams(location.search).get('video') || '' : '').replace('desert-', '');

  /** Hamle anları (bölüm açılışından itibaren, ham kayıtta). */
  const move = (k) => 1.5 + k * 1.75;
  /** Klibin içindeki ham saniyeyi videodaki saniyeye çevirir. */
  const at = (clip, rel) => clip.start + (rel - clip.rel) / clip.speed;

  // Kapanış kartı ortak: metinler dile göre, mağaza satırı --stores ile.
  const END = {
    en: {
      tagline: 'New adventure coming soon:\nthe Desert! 🏜️',
      cta: 'Free on the App Store',
      stores: '',
      ctaBoth: 'Free to play',
      storesBoth: 'App Store  ·  Google Play',
    },
    tr: {
      tagline: 'Yeni macera yakında:\nÇöl! 🏜️',
      cta: "App Store'da · Ücretsiz",
      stores: '',
      ctaBoth: 'Ücretsiz oyna',
      storesBoth: 'App Store  ·  Google Play',
    },
  };

  /**
   * Kamera anahtar kareleri: [videodaki saniye, ölçek, u, v]. (u, v) klip karesinde ekranın
   * ortasına gelen nokta (0–1); null ise kamera hareketi izler (make-video.py track_action:
   * karede o an neyin kıpırdadığı). Aradaki geçiş yumuşak; `punch` anlarında kısa sarsıntı.
   */
  const VIDEOS = {
    // 1) Yılan: yakın planda yılanla açılır, her hamlede yılan bir kare ilerler.
    snake: () => {
      const clip = { name: 'snake', level: 155, rel: 1.2, speed: 1.6, start: 0 };
      clip.end = at(clip, 11.2);
      const T = { play: [0, clip.end], end: [clip.end, clip.end + 3.1] };
      const S = (k) => at(clip, move(k) + 0.25);
      return {
        T, clips: [clip], music: 'cobra',
        camera: [
          [0, 1.0, 0.5, 0.5], [S(1) - 0.45, 1.0, 0.5, 0.5], [S(1) - 0.05, 2.4, 0.28, 0.33],
          [S(1) + 0.6, 2.5, 0.29, 0.33], [S(1) + 0.95, 1.0, 0.5, 0.5], [clip.end, 1.0, 0.5, 0.5],
        ],
        punches: [S(1)],
        bursts: [[S(1) + 0.05, 'TSSS!', 'TSSS!']],
        captions: [
          [0, S(1) + 0.1, { en: 'This snake blocks\nyour way! 🐍', tr: 'Bu yılan yolunu\nkesiyor! 🐍' }],
          [S(1) + 0.15, clip.end, { en: 'Can you get\nhome first? 🏠', tr: 'Ondan önce\nyuvaya varabilir misin?' }],
        ],
        sfx: [
          ...[0, 1, 2, 3, 4].flatMap((k) => [[S(k) - 0.2, 'slide', 0.9], [S(k) + 0.15, 'hiss', 0.9]]),
          [S(1) - 0.45, 'whoosh-in', 0.9], [S(1), 'boom', 0.8], [S(1) + 0.6, 'whoosh-out', 0.8], [S(4) + 0.4, 'enter', 0.9], [at(clip, 10.4), 'win', 0.9],
        ],
      };
    },

    // 2) Bataklık kum: penguen kuma saplanır, kamera dibine kadar girer.
    quicksand: () => {
      const clip = { name: 'quicksand', level: 101, rel: 1.2, speed: 1.75, start: 0 };
      clip.end = at(clip, 12.1);
      const T = { play: [0, clip.end], end: [clip.end, clip.end + 3.1] };
      const S = (k) => at(clip, move(k) + 0.25);
      const sink = at(clip, 7.6);
      return {
        T, clips: [clip], music: 'dunes',
        camera: [
          [0, 1.0, 0.5, 0.5], [sink - 0.35, 1.0, 0.5, 0.5], [sink, 3.0, 0.43, 0.45], [sink + 0.75, 3.1, 0.43, 0.45],
          [sink + 1.05, 1.1, 0.5, 0.5], [clip.end, 1.0, 0.5, 0.5],
        ],
        punches: [sink],
        bursts: [[sink + 0.05, 'GLUB!', 'GLUB!']],
        captions: [
          [0, sink - 0.4, { en: 'Can you escape\nthe quicksand? 😱', tr: 'Kumda batmadan\nçıkabilir misin? 😱' }],
          [sink + 1.05, clip.end, { en: 'Stuck… then home! ⭐', tr: 'Saplandı… ama yuvada! ⭐' }],
        ],
        sfx: [
          ...[0, 1, 2, 3, 4, 5].map((k) => [S(k) - 0.2, 'slide', 0.9]),
          [sink - 0.4, 'riser', 0.8], [sink, 'boom', 1.0], [sink + 0.05, 'sink', 1.0],
          [sink + 0.95, 'whoosh-out', 0.9],
          [at(clip, 11.4), 'win', 0.9],
        ],
      };
    },

    // 3) Rüzgâr: oklar penguenleri savurur; kamera okların üstüne dalar.
    wind: () => {
      const clip = { name: 'wind', level: 125, rel: 1.2, speed: 1.75, start: 0 };
      clip.end = at(clip, 12.1);
      const T = { play: [0, clip.end], end: [clip.end, clip.end + 3.1] };
      const S = (k) => at(clip, move(k) + 0.25);
      const gust1 = at(clip, 1.85);
      const gust2 = at(clip, 6.5);
      return {
        T, clips: [clip], music: 'sandstorm',
        camera: [
          [0, 1.0, 0.5, 0.5], [gust2 - 0.45, 1.0, 0.5, 0.5], [gust2 - 0.05, 2.4, 0.5, 0.71],
          [gust2 + 0.55, 2.5, 0.48, 0.72], [gust2 + 0.9, 1.0, 0.5, 0.5], [clip.end, 1.0, 0.5, 0.5],
        ],
        punches: [gust2],
        bursts: [[gust2 + 0.05, 'VUUŞ!', 'WHOOSH!']],
        captions: [
          [0, S(1) - 0.05, { en: 'Where will the wind\nblow you? 🌪️', tr: 'Rüzgâr seni nereye\nsavuracak? 🌪️' }],
          [S(1), clip.end, { en: 'Use the wind\nto get home! 💨', tr: 'Rüzgârı kullan,\nyuvana dön! 💨' }],
        ],
        sfx: [
          ...[0, 1, 2, 3, 4, 5].map((k) => [S(k) - 0.2, 'slide', 0.9]),
          [gust1, 'gust', 0.8], [gust2, 'gust', 1.0], [gust2 + 0.02, 'boom', 0.7],
          [gust2 - 0.45, 'whoosh-in', 0.8], [gust2 + 0.75, 'whoosh-out', 0.9],
          [at(clip, 11.4), 'win', 0.9],
        ],
      };
    },

    // 4) Yolculuk: buzul penguenleri çölde! Tahta küçülür, dev piramitler belirir, sonra yılanlı tahtaya dalış.
    journey: () => {
      const a = { name: 'journey-a', level: 92, rel: 1.2, speed: 1.6, start: 0 };
      a.end = at(a, 6.1);
      const reveal = [a.end - 0.9, a.end + 0.5];
      const b = { name: 'journey-b', level: 152, rel: 1.4, speed: 1.75, start: a.end };
      b.end = b.start + 3.1;
      const T = { play: [0, b.end], end: [b.end, b.end + 3.1], reveal };
      const A = (k) => at(a, move(k) + 0.25);
      const B = (k) => at(b, move(k) + 0.25);
      return {
        T, clips: [a, b], music: 'caravan',
        camera: [
          [0, 1.0, 0.5, 0.5], [reveal[0], 1.0, 0.5, 0.5], [reveal[0] + 0.7, 0.28, 0.5, 0.5], [a.end, 0.28, 0.5, 0.5],
          [a.end + 0.5, 1.0, 0.5, 0.5], [b.end, 1.0, 0.5, 0.5],
        ],
        punches: [reveal[0] + 0.7],
        bursts: [],
        captions: [
          [0, reveal[0] + 0.3, { en: 'Penguins…\nin the DESERT?! 🏜️', tr: 'Penguenler\nçölde mi?! 🏜️' }],
          [reveal[0] + 0.35, a.end + 0.45, { en: 'Pyramids! 🔺', tr: 'Piramitler! 🔺' }],
          [a.end + 0.5, b.end, { en: 'Sand, wind\nand snakes! 🐍', tr: 'Kum, rüzgâr\nve yılanlar! 🐍' }],
        ],
        sfx: [
          ...[0, 1, 2].map((k) => [A(k) - 0.2, 'slide', 0.9]),
          [reveal[0] - 0.4, 'riser', 0.9], [reveal[0] + 0.05, 'whoosh-out', 1.0], [reveal[0] + 0.65, 'gong', 1.0],
          [reveal[0] + 0.7, 'boom', 0.9], [a.end + 0.05, 'whoosh-in', 1.0],
          [B(0) - 0.2, 'slide', 0.9], [B(1) - 0.2, 'slide', 0.9], [B(1) + 0.15, 'hiss', 0.9],
        ],
      };
    },

    // 5) Piramidin bilmecesi: iki yılanlı, üç penguenli zor bölüm; hızlı oyun, sert kamera.
    riddle: () => {
      const clip = { name: 'riddle', level: 168, rel: 1.2, speed: 2.5, start: 0 };
      clip.end = at(clip, 17.1);
      const T = { play: [0, clip.end], end: [clip.end, clip.end + 3.1] };
      const S = (k) => at(clip, move(k) + 0.25);
      const snakeB = [0.57, 0.86];
      return {
        T, clips: [clip], music: 'mirage',
        camera: [
          [0, 1.0, 0.5, 0.5], [S(2) - 0.45, 1.0, 0.5, 0.5], [S(2) - 0.1, 2.3, ...snakeB],
          [S(3) - 0.1, 2.3, ...snakeB], [S(3) + 0.2, 1.0, 0.5, 0.5], [clip.end, 1.0, 0.5, 0.5],
        ],
        punches: [S(2) - 0.1],
        bursts: [],
        captions: [
          [0, S(3) + 0.1, { en: '2 snakes, 3 penguins…\nCan you solve it? 🧠', tr: '2 yılan, 3 penguen…\nÇözebilir misin? 🧠' }],
          [S(3) + 0.15, clip.end, { en: 'The riddle of\nthe pyramids 🔺', tr: 'Piramitlerin\nbilmecesi 🔺' }],
        ],
        sfx: [
          ...[0, 1, 2, 3, 4, 5, 6, 7, 8].flatMap((k) => [[S(k) - 0.12, 'slide', 0.8], [S(k) + 0.1, 'hiss', 0.55]]),
          [0.02, 'gong', 0.8], [S(2) - 0.45, 'whoosh-in', 0.9], [S(2) - 0.1, 'boom', 0.7],
          [S(3) + 0.05, 'whoosh-out', 0.9], [at(clip, 16.3), 'win', 0.9],
        ],
      };
    },

    // 6) Çöl kombinleri: kısa oynanıştan sonra numaralı altı yeni kombin.
    style: () => {
      const clip = { name: 'style', level: 165, rel: 1.2, speed: 2.2, start: 0 };
      clip.end = at(clip, 7.0);
      const looks = ['pharaoh', 'sheikh', 'sunny', 'safari', 'fez', 'nomad'];
      const step = 0.62;
      const lookStart = clip.end;
      const T = { play: [0, clip.end], looks: [lookStart, lookStart + looks.length * step], end: [0, 0] };
      T.end = [T.looks[1], T.looks[1] + 3.1];
      const S = (k) => at(clip, move(k) + 0.25);
      return {
        T, clips: [clip], music: 'oasis', looks, step,
        camera: [
          [0, 1.0, 0.5, 0.5], [clip.end, 1.0, 0.5, 0.5],
        ],
        punches: [],
        bursts: [],
        captions: [
          [0, T.looks[1], { en: 'Which desert look\nis yours? 👇', tr: 'Hangi çöl kombini\nsenin? 👇' }],
        ],
        lookCaption: { en: 'Comment your number! 👇', tr: 'Numaranı yorumlara yaz! 👇' },
        sfx: [
          ...[0, 1, 2].map((k) => [S(k) - 0.15, 'slide', 0.9]),
          ...looks.flatMap((_, i) => [[lookStart + i * step, 'whoosh-in', 0.6], [lookStart + i * step + 0.03, 'star', 0.7]]),
        ],
      };
    },

    // 7) Firavun konvoyu (Türkiye'deki "konvoy" akımının penguen hâli): buz rengi tahta glitch'le
    //    çatlayıp kuma döner, sonra yılan eskortlu, ışıklı konvoy kameraya doğru kayar.
    //    Trend ses paylaşırken uygulama içinden eklenir; buradaki müzik yedektir.
    convoy: () => {
      const clip = { name: 'convoy', level: 155, rel: 1.2, speed: 1.0, start: 0 };
      clip.end = 1.4;
      const T = { play: [0, 1.4], glitch: [0.6, 1.4], convoy: [1.4, 6.5], end: [6.5, 9.6] };
      const slides = [1.5, 2.4, 3.3, 4.2, 5.1];
      return {
        T, clips: [clip], music: 'cobra',
        camera: [[0, 1.0, 0.5, 0.5], [1.4, 1.0, 0.5, 0.5]],
        punches: [T.glitch[0]],
        bursts: [],
        captions: [
          [0, T.convoy[0], { en: 'Penguins fell into\nthe DESERT?! 😱', tr: 'Penguenler çöle\nmi düştü?! 😱' }],
          [T.convoy[0] + 0.05, 4.0, { en: 'Make way for\nthe Pharaoh! 👑', tr: 'Yol verin,\nFiravun geliyor! 👑' }],
          [4.0, 5.95, { en: 'Can YOU find\nthe way home? 🧠', tr: 'Peki sen yolu\nbulabilir misin? 🧠' }],
        ],
        sfx: [
          [0.15, 'riser', 0.9], [T.glitch[0], 'boom', 1.0], [T.glitch[0] + 0.02, 'thunder', 0.7],
          [T.convoy[0] - 0.1, 'whoosh-in', 1.0], [T.convoy[0], 'gong', 1.0], [T.convoy[0] + 0.05, 'wind', 0.5],
          ...slides.map((t) => [t, 'slide', 0.8]),
          [2.0, 'hiss', 0.8], [3.0, 'hiss', 0.8], [4.6, 'hiss', 0.8],
          [5.7, 'riser', 0.8], [6.35, 'whoosh-out', 1.0],
        ],
      };
    },
  };

  const make = VIDEOS[variant];
  if (!make) {
    window.PROMO = { T: { total: 0 }, CLIPS: [], SOUNDS: [] };
    return;
  }
  const v = make();
  v.T.total = v.T.end[1];
  // Kapanışın sesleri: kazanma, yıldızlar, gong.
  const e0 = v.T.end[0];
  const SOUNDS = [...v.sfx, [e0 + 0.02, 'gong', 0.8], [e0 + 0.05, 'win', 0.9]];
  for (let i = 0; i < 7; i++) SOUNDS.push([e0 + 0.3 + i * 0.07, 'tick', 0.7]);
  window.PROMO = {
    ...v,
    variant,
    CLIPS: v.clips,
    SOUNDS: SOUNDS.filter(([t]) => t >= 0 && t < v.T.end[1]).map(([t, name, level]) => [Math.round(t * 100) / 100, name, level]),
    TEXT: END,
  };
})();
