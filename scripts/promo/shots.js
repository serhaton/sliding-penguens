/**
 * Karakterli mağaza ekran görüntüleri: gökyüzü zemini ve başlık (make-store-assets.py ile
 * aynı stil), ortada oyundan alınmış gerçek ekran, çevresinde tanıtım videolarının penguenleri.
 *
 * Çizim 1080 birim genişliğinde yapılır ve çıktı boyutuna ölçeklenir; yükseklik
 * (L) çıktının en-boy oranından gelir (iPhone 6.9: 1080 × 2346).
 */
(function () {
  const params = new URLSearchParams(location.search);
  const SHOT = params.get('shot');
  const LANG = params.get('lang') || 'en';
  const OUT_W = Number(params.get('w') || 1320);
  const OUT_H = Number(params.get('h') || 2868);
  const SCREEN = params.get('screen');
  const { image, drawSprite, rng, loadFonts } = window.KIT;

  const S = OUT_W / 1080;
  const W = 1080;
  const L = OUT_H / S;
  const INK = '#1A2340';
  /** iPad: daha geniş kare, köşeleri az yuvarlak ekran; ekran ve penguen boyları buna göre. */
  const IPAD = OUT_W / OUT_H > 0.6;
  const PW = IPAD ? 720 : 740;
  const PENGUIN = IPAD ? 420 : 560;

  const CAPTIONS = {
    duel: { tr: 'Arkadaşınla\naynı telefonda düello', en: 'Duel a friend\non one phone' },
    duelCpu: { tr: 'Arkadaşınla ya da\nbilgisayarla düello', en: 'Duel a friend\nor the computer' },
    daily: { tr: 'Her gün\nyeni bir bulmaca', en: 'A fresh puzzle\nevery day' },
    wheel: { tr: 'Bulmacayı çöz,\nçarkı çevir', en: 'Solve it,\nspin the wheel' },
    // Eski görsellerin başlıkları (make-store-assets.py CAPTIONS).
    level: { tr: 'Penguene dokun,\nkaymasını izle', en: 'Tap a penguin,\nwatch it glide' },
    map: { tr: 'İki kıtada\n180 bulmaca', en: '180 puzzles\nacross two continents' },
    complete: { tr: 'Az hamle,\nçok yıldız', en: 'Fewer moves,\nmore stars' },
    cracked: { tr: 'Çatlak buz\nbir kez taşır', en: 'Cracked ice\nholds only once' },
    sleepy: { tr: 'Uykucuları\nuyandır', en: 'Wake up\nthe sleepy ones' },
    profile: { tr: 'Penguenini\ngiydir', en: 'Dress up\nyour penguin' },
    home: { tr: 'Kay. Çarp.\nYuvana dön.', en: 'Slide. Bump.\nCome home.' },
  };

  const cv = document.getElementById('c');
  cv.width = OUT_W;
  cv.height = OUT_H;
  const ctx = cv.getContext('2d');

  /** Sol üstten sağ alta üç duraklı gökyüzü (make-store-assets.py GRADIENT). */
  function sky(c) {
    const g = c.createLinearGradient(0, 0, W, L);
    g.addColorStop(0, 'rgb(143,227,245)');
    g.addColorStop(0.5, 'rgb(79,168,255)');
    g.addColorStop(1, 'rgb(91,123,255)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, L);
  }

  function snowDots(c, seed = 7) {
    const r = rng(seed);
    c.save();
    c.fillStyle = '#fff';
    for (let i = 0; i < 60; i++) {
      c.globalAlpha = 0.25 + r() * 0.45;
      c.beginPath();
      c.arc(r() * W, r() * L, 3 + r() * 6, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  /** Başlık: üstteki alanın ortasında, beyaz, hafif mavi gölgeli (mevcut görsellerle aynı). */
  function caption(c, text, areaH) {
    let size = 101;
    const lines = text.split('\n');
    c.save();
    for (;;) {
      c.font = `900 ${size}px Nunito`;
      if (Math.max(...lines.map((l) => c.measureText(l).width)) <= W * 0.86 || size < 40) break;
      size -= 3;
    }
    const lh = size * 1.12;
    const y0 = (areaH - lh * lines.length) / 2 + size * 0.86 + L * 0.012;
    c.textAlign = 'center';
    lines.forEach((l, i) => {
      c.fillStyle = 'rgba(27,60,140,0.27)';
      c.fillText(l, W / 2 + 2.5, y0 + i * lh + 4);
      c.fillStyle = '#fff';
      c.fillText(l, W / 2, y0 + i * lh);
    });
    c.restore();
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
  }

  /** Çerçeveli telefon: (cx, top) üst kenarın ortası, w ekran genişliği. Alt kenarı döner. */
  function phone(c, cx, top, w, rot = 0) {
    const im = image(SCREEN);
    const h = im.naturalWidth ? (im.naturalHeight * w) / im.naturalWidth : w * 2.17;
    const bezel = W * 0.012;
    const r = w * (IPAD ? 0.03 : 0.085);
    c.save();
    c.translate(cx, top + h / 2);
    c.rotate(rot);
    c.save();
    c.shadowColor = 'rgba(20,40,110,0.45)';
    c.shadowBlur = 60;
    c.shadowOffsetY = 18;
    c.fillStyle = INK;
    roundRect(c, -w / 2 - bezel, -h / 2 - bezel, w + bezel * 2, h + bezel * 2, r + bezel);
    c.fill();
    c.restore();
    c.save();
    roundRect(c, -w / 2, -h / 2, w, h, r);
    c.clip();
    if (im.naturalWidth) c.drawImage(im, -w / 2, -h / 2, w, h);
    c.restore();
    c.restore();
    return { top, bottom: top + h, h, left: cx - w / 2, right: cx + w / 2 };
  }

  function coin(c, x, y, r) {
    c.save();
    c.fillStyle = '#F2A500';
    c.beginPath();
    c.arc(x, y + r * 0.12, r, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#FFC93C';
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#F2A500';
    c.lineWidth = r * 0.14;
    c.beginPath();
    c.arc(x, y, r * 0.62, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  function sparkle(c, x, y, s) {
    c.save();
    c.translate(x, y);
    c.fillStyle = '#fff';
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rr = i % 2 ? s * 0.28 : s;
      c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    c.closePath();
    c.fill();
    c.restore();
  }

  const TOP = L * 0.2;

  /** Gerçek ekran ve bir köşeden telefonun önüne taşan kostümlü penguen. */
  function peek(c, sprite, side) {
    const right = side === 'right';
    const p = phone(c, W / 2 + (right ? -40 : 40), TOP + 20, PW);
    drawSprite(c, sprite, right ? 880 : 200, L + 40, PENGUIN, { rot: right ? -0.06 : 0.06 });
    return p;
  }

  const SHOTS = {
    duel(c) {
      const { cowboy } = window.DUEL_ART;
      const p = phone(c, W / 2, TOP + 20, IPAD ? 690 : 700);
      // Üstteki oyuncu (Tango) telefonun karşı tarafından, baş aşağı sarkar; Pip alttan bakar.
      c.save();
      c.translate(935, TOP - 30);
      c.rotate(Math.PI);
      cowboy(c, 1, 'proud', 'down', 0, 0, IPAD ? 300 : 400, { hatTilt: 0.08 });
      c.restore();
      cowboy(c, 0, 'surprised', 'down', 190, L + 70, IPAD ? 380 : 500, { hatTilt: -0.05 });
      return p;
    },
    daily: (c) => peek(c, 'look-star-happy', 'right'),
    level: (c) => peek(c, 'look-wizard-excited', 'right'),
    map: (c) => peek(c, 'look-punk-happy', 'left'),
    complete: (c) => peek(c, 'rio-idle', 'right'),
    cracked: (c) => peek(c, 'look-party-excited', 'right'),
    sleepy: (c) => peek(c, 'oslo-idle', 'left'),
    profile: (c) => peek(c, 'london-idle', 'left'),
    home: (c) => peek(c, 'cairo-idle', 'left'),
    wheel(c) {
      const p = phone(c, W / 2 + 40, TOP + 20, PW);
      coin(c, 120, L - 640, 44);
      coin(c, 210, L - 760, 30);
      coin(c, 960, TOP + 140, 36);
      sparkle(c, 90, L - 820, 34);
      sparkle(c, 990, TOP + 260, 28);
      drawSprite(c, 'look-royal-excited', 210, L + 40, PENGUIN, { rot: 0.06 });
      return p;
    },
  };

  /** Önizleme videosunun başlığı: saydam zeminde buz kalıbı yazı (tanıtım videolarındaki gibi). */
  function captionOverlay(c) {
    const text = params.get('text');
    const y = Number(params.get('y') || 0.19) * L;
    window.KIT.iceCaption(c, text, W / 2, y, 1, 1, { size: Number(params.get('size') || 74) });
  }

  function draw(c) {
    c.setTransform(S, 0, 0, S, 0, 0);
    if (SHOT === 'caption') {
      c.clearRect(0, 0, W, L);
      captionOverlay(c);
      return;
    }
    sky(c);
    snowDots(c);
    // iPad'in düello ekranı bilgisayara karşı: başlık eski görseldeki gibi.
    const text = IPAD && SHOT === 'duel' ? CAPTIONS.duelCpu[LANG] : CAPTIONS[SHOT][LANG];
    caption(c, text, TOP);
    SHOTS[SHOT](c);
  }

  window.renderShot = async function renderShot() {
    await loadFonts();
    const render = window.KIT.makeRender(() => draw(ctx));
    await render(0);
    return cv.toDataURL('image/png');
  };
})();
