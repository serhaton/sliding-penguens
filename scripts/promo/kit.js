/**
 * Tanıtım videolarının ortak çizim takımı (window.KIT): yardımcılar, penguen
 * çizimi, kar, buz kalıbı altyazı, çizgi roman yazısı ve kapanış kartı.
 * Sahneler (scene.js, style.js) buradan alır; böylece videolar aynı görünür.
 */
(function () {
  const params = new URLSearchParams(location.search);
  const ASSETS = params.get('assets');
  const W = 1080;
  const H = 1920;
  const FPS = 30;

  // ───────────────────────────── yardımcılar ─────────────────────────────
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const easeOut = (p) => 1 - Math.pow(1 - p, 3);
  const easeIn = (p) => p * p * p;
  const easeOutBack = (p) => {
    const c1 = 1.9;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
  };
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => {
      s ^= s << 13; s >>>= 0;
      s ^= s >> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }

  // ───────────────────────────── görseller ─────────────────────────────
  const images = {};
  let pending = [];
  function image(src) {
    let im = images[src];
    if (!im) {
      im = new Image();
      im.src = src;
      images[src] = im;
    }
    if (!(im.complete && im.naturalWidth)) pending.push(im);
    return im;
  }
  const spriteImage = (name) => image(`${ASSETS}/sprites/${name}.png`);

  /**
   * Penguen kalıbı: 1620 px'lik karede penguenin kutusu 360–1260 px (900 px).
   * anchor 'feet': (x, y) ayakların altı; 'center': kutunun ortası.
   */
  function drawSprite(c, name, x, y, size, o = {}) {
    const im = spriteImage(name);
    if (!im.complete || !im.naturalWidth) return;
    const k = size / 900;
    c.save();
    c.translate(x, y);
    if (o.rot) c.rotate(o.rot);
    c.scale((o.sx ?? 1) * (o.flip ? -1 : 1), o.sy ?? 1);
    if (o.alpha !== undefined) c.globalAlpha *= o.alpha;
    const ay = o.anchor === 'center' ? 810 : 1260;
    c.drawImage(im, -810 * k, -ay * k, 1620 * k, 1620 * k);
    c.restore();
  }

  // ───────────────────────────── ortak süsler ─────────────────────────────
  function skyIcy(c) {
    const g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#8FE3F5');
    g.addColorStop(0.55, '#4FA8FF');
    g.addColorStop(1, '#5B7BFF');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  }

  function skyNight(c, t) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0D1830');
    g.addColorStop(1, '#22386A');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    // Yıldızlar
    const r = rng(7);
    for (let i = 0; i < 140; i++) {
      const x = r() * W;
      const y = r() * H;
      const s = 1 + r() * 2.6;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * (1 + r() * 2) + i));
      c.fillStyle = `rgba(255,255,255,${0.25 + 0.6 * tw * r()})`;
      c.beginPath();
      c.arc(x, y, s, 0, Math.PI * 2);
      c.fill();
    }
    // Kutup ışıkları: yavaşça dalgalanan iki şerit
    aurora(c, t, '#7DE3C0', 330, 0.22, 0);
    aurora(c, t, '#B9A5FA', 470, 0.16, 2);
  }

  function aurora(c, t, color, y0, alpha, phase) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let band = 0; band < 3; band++) {
      c.beginPath();
      for (let x = -40; x <= W + 40; x += 20) {
        const y = y0 + band * 34 + Math.sin(x / 170 + t * 0.9 + phase + band) * 60 + Math.sin(x / 61 + t * 1.7) * 12;
        if (x === -40) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.strokeStyle = color;
      c.globalAlpha = alpha * (1 - band * 0.28);
      c.lineWidth = 70 - band * 18;
      c.filter = 'blur(26px)';
      c.stroke();
    }
    c.restore();
  }

  function snow(c, t, alpha = 0.9, count = 70, seed = 3) {
    const r = rng(seed);
    c.save();
    for (let i = 0; i < count; i++) {
      const x0 = r() * W;
      const y0 = r() * H;
      const speed = 70 + r() * 150;
      const size = 3 + r() * 7;
      const drift = 20 + r() * 40;
      const y = ((y0 + t * speed) % (H + 40)) - 20;
      const x = x0 + Math.sin(t * 1.3 + i) * drift;
      c.globalAlpha = alpha * (0.5 + 0.5 * r());
      c.fillStyle = '#FFFFFF';
      c.beginPath();
      c.arc(x, y, size, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  function lightRings(c, x, y, r) {
    c.save();
    c.fillStyle = '#FFFFFF';
    c.globalAlpha = 0.12;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 0.12;
    c.beginPath(); c.arc(x, y, r * 0.7, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  /** Buz kalıbı altyazı: üstünde kar, altında buz sarkıtları. p: giriş (0–1), q: çıkış (1→0). */
  function iceCaption(c, text, cx, cy, p, q = 1, o = {}) {
    if (p <= 0 || q <= 0) return;
    const fs = o.size ?? 74;
    c.save();
    c.font = `900 ${fs}px Nunito`;
    const lines = text.split('\n');
    const lh = fs * 1.16;
    const tw = Math.max(...lines.map((l) => c.measureText(l).width));
    const padX = 56;
    const padY = 36;
    const w = tw + padX * 2;
    const h = lines.length * lh + padY * 2;
    const scale = easeOutBack(p) * lerp(0.6, 1, q);
    c.translate(cx, cy);
    c.rotate(o.tilt ?? -0.025);
    c.scale(scale, scale);
    c.globalAlpha = clamp(p * 3) * q;

    // Gölge
    c.fillStyle = 'rgba(16,30,64,0.28)';
    c.beginPath(); c.roundRect(-w / 2 + 6, -h / 2 + 16, w, h, 36); c.fill();

    // Buz sarkıtları
    const r = rng(text.length * 31 + 5);
    const ice = c.createLinearGradient(0, h / 2, 0, h / 2 + 70);
    ice.addColorStop(0, '#BFE3FA');
    ice.addColorStop(1, 'rgba(191,227,250,0.65)');
    c.fillStyle = ice;
    for (let x = -w / 2 + 46; x < w / 2 - 40; x += 40 + r() * 34) {
      const len = 18 + r() * 52;
      const half = 11 + r() * 8;
      c.beginPath();
      c.moveTo(x - half, h / 2 - 6);
      c.quadraticCurveTo(x - 2, h / 2 + len * 0.6, x, h / 2 + len);
      c.quadraticCurveTo(x + 2, h / 2 + len * 0.6, x + half, h / 2 - 6);
      c.fill();
    }

    // Kalıp
    const g = c.createLinearGradient(0, -h / 2, 0, h / 2);
    g.addColorStop(0, '#F6FCFF');
    g.addColorStop(1, '#BDE2FA');
    c.fillStyle = g;
    c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 36); c.fill();
    c.lineWidth = 5;
    c.strokeStyle = '#8CC4EE';
    c.stroke();
    // Parlama
    c.strokeStyle = 'rgba(255,255,255,0.95)';
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-w / 2 + 26, h / 2 - 34);
    c.lineTo(-w / 2 + 26, -h / 2 + 40);
    c.stroke();
    c.beginPath();
    c.moveTo(w / 2 - 24, -h / 2 + 46);
    c.lineTo(w / 2 - 24, -h / 2 + 62);
    c.stroke();

    // Kar kapağı
    const bumps = [];
    for (let x = -w / 2 + 12; x <= w / 2 - 12; x += 30 + r() * 16) bumps.push([x, 16 + r() * 16]);
    c.fillStyle = '#D3E9F9';
    for (const [x, rad] of bumps) { c.beginPath(); c.arc(x, -h / 2 + 7, rad, 0, Math.PI * 2); c.fill(); }
    c.beginPath(); c.roundRect(-w / 2 + 2, -h / 2 - 2, w - 4, 20, 10); c.fill();
    c.fillStyle = '#FFFFFF';
    for (const [x, rad] of bumps) { c.beginPath(); c.arc(x, -h / 2 + 2, rad, 0, Math.PI * 2); c.fill(); }
    c.beginPath(); c.roundRect(-w / 2 + 2, -h / 2 - 6, w - 4, 18, 9); c.fill();

    // Metin
    c.fillStyle = '#1B2A4A';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    lines.forEach((line, i) => c.fillText(line, 0, -h / 2 + padY + lh * (i + 0.5) + 5));
    c.restore();
  }

  /** Çizgi roman yazısı (BONK!): sarı, kalın kontur, arkasında patlama yıldızı. */
  function comicBurst(c, text, x, y, p, alpha) {
    if (p <= 0 || alpha <= 0) return;
    c.save();
    c.translate(x, y);
    c.rotate(-0.16);
    const s = easeOutBack(p);
    c.scale(s, s);
    c.globalAlpha = alpha;
    // Patlama
    c.beginPath();
    const spikes = 14;
    for (let i = 0; i <= spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const rad = i % 2 ? 190 : 270 + (i % 4 === 0 ? 30 : 0);
      c.lineTo(Math.cos(a) * rad * 1.05, Math.sin(a) * rad * 0.72);
    }
    c.closePath();
    c.fillStyle = '#FFFFFF';
    c.fill();
    c.lineWidth = 10;
    c.strokeStyle = '#1B2A4A';
    c.stroke();
    c.font = '900 150px Nunito';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = 26;
    c.strokeStyle = '#1B2A4A';
    c.strokeText(text, 0, 8);
    c.fillStyle = '#FF8A3D';
    c.fillText(text, 0, 8);
    c.fillStyle = '#FFC93C';
    c.save();
    c.beginPath(); c.rect(-400, -200, 800, 190); c.clip();
    c.fillText(text, 0, 8);
    c.restore();
    c.restore();
  }

  // ───────────────────────────── 4: kapanış ─────────────────────────────
  const WORDMARK = ['#2E86F5', '#FF8A3D', '#FF5470', '#FFB800', '#22C58B', '#8B6CF6'];
  /**
   * Kapanış kartı: dans eden penguenler, harf harf düşen ad, slogan ve mağaza çağrısı.
   * dancers: [{ sprite: dans karelerinin ön eki, x, y, size }]; TX.stores boşsa ikinci satır çizilmez.
   */
  function drawEndCard(c, t, { e0, TX, dancers }) {
    skyIcy(c);
    lightRings(c, 540, 700, 640);
    aurora(c, t, '#7DE3C0', 210, 0.35, 0);

    // Kar tepeleri
    c.fillStyle = '#D6ECFB';
    c.beginPath(); c.ellipse(160, 1760, 700, 300, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.ellipse(940, 1800, 760, 320, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#F2F8FD';
    c.beginPath(); c.ellipse(540, 1880, 900, 280, 0, 0, Math.PI * 2); c.fill();

    // Dans eden penguenler aşağıdan fırlar.
    dancers.forEach((d, i) => {
      const p = seg(t, e0 + 0.1 + i * 0.07, e0 + 0.5 + i * 0.07);
      if (p <= 0) return;
      const rise = (1 - easeOutBack(p)) * 420;
      c.fillStyle = 'rgba(16,30,64,0.16)';
      c.beginPath(); c.ellipse(d.x, d.y, d.size * 0.3, d.size * 0.07, 0, 0, Math.PI * 2); c.fill();
      const frame = Math.floor(t * 25 + i * 5) % 26;
      drawSprite(c, `${d.sprite}-dance-${pad(frame)}`, d.x, d.y + rise, d.size);
    });

    // Ad: harfler tek tek düşer.
    c.save();
    c.font = '900 200px Nunito';
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    const word = 'Pengolo';
    const widths = [...word].map((ch) => c.measureText(ch).width);
    const total = widths.reduce((s, w) => s + w, 0);
    let x = 540 - total / 2;
    [...word].forEach((ch, i) => {
      const p = seg(t, e0 + 0.25 + i * 0.07, e0 + 0.6 + i * 0.07);
      const w = widths[i];
      if (p > 0) {
        const y = 720 - (1 - easeOutBack(p)) * 520;
        const wob = Math.sin((t - e0) * 4 + i) * 0.04;
        c.save();
        c.translate(x + w / 2, y);
        c.rotate(wob);
        c.globalAlpha = clamp(p * 3);
        c.lineJoin = 'round';
        c.lineWidth = 30;
        c.strokeStyle = 'rgba(16,30,64,0.25)';
        c.strokeText(ch, -w / 2 + 4, 12);
        c.lineWidth = 24;
        c.strokeStyle = '#FFFFFF';
        c.strokeText(ch, -w / 2, 0);
        c.fillStyle = WORDMARK[i % WORDMARK.length];
        c.fillText(ch, -w / 2, 0);
        c.restore();
      }
      x += w;
    });
    c.restore();

    // Slogan
    const tp = seg(t, e0 + 0.85, e0 + 1.15);
    if (tp > 0) {
      c.save();
      c.globalAlpha = tp;
      c.translate(540, 860 + (1 - easeOut(tp)) * 30);
      // Uzun slogan ekrana sığana kadar küçülür.
      let ts = 66;
      c.font = `800 ${ts}px Nunito`;
      while (c.measureText(TX.tagline).width > 980 && ts > 40) c.font = `800 ${--ts}px Nunito`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = 'rgba(16,30,64,0.3)';
      c.fillText(TX.tagline, 3, 5);
      c.fillStyle = '#FFFFFF';
      c.fillText(TX.tagline, 0, 0);
      c.restore();
    }

    // Çağrı: beyaz hap
    const cp = seg(t, e0 + 1.1, e0 + 1.45);
    if (cp > 0) {
      c.save();
      c.translate(540, 1040);
      const pulse = 1 + 0.03 * Math.sin((t - e0) * 6);
      const s = easeOutBack(cp) * pulse;
      c.scale(s, s);
      let fs = 60;
      c.font = `900 ${fs}px Nunito`;
      while (c.measureText(TX.cta).width > 860 && fs > 40) c.font = `900 ${--fs}px Nunito`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const w = c.measureText(TX.cta).width + 120;
      c.fillStyle = 'rgba(16,30,64,0.25)';
      c.beginPath(); c.roundRect(-w / 2, -62 + 12, w, 124, 62); c.fill();
      c.fillStyle = '#FFFFFF';
      c.beginPath(); c.roundRect(-w / 2, -62, w, 124, 62); c.fill();
      c.fillStyle = '#2E86F5';
      c.fillText(TX.cta, 0, 4);
      c.restore();

      c.save();
      c.globalAlpha = cp;
      c.font = '800 48px Nunito';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#FFFFFF';
      if (TX.stores) c.fillText(TX.stores, 540, 1180);
      c.restore();
    }

    snow(c, t, 0.8, 60, 21);
    const white = 1 - seg(t, e0, e0 + 0.2);
    if (white > 0) {
      c.fillStyle = `rgba(255,255,255,${white})`;
      c.fillRect(0, 0, W, H);
    }
  }


  // ───────────────────────────── marka şeridi ─────────────────────────────
  /** Bütün videolarda her karede görünen şerit: ikon + "Pengolo" + App Store ve Google Play rozetleri.
   *  Reels/TikTok güvenli alanının altında (y ≈ BRAND_Y), ekranın tam ortasında. */
  const BRAND_Y = 1478;
  const BRAND_H = 96;
  function brandBar(c, lang = 'en', alpha = 1) {
    if (alpha <= 0) return;
    const L = lang === 'tr' ? 'tr' : 'en';
    const icon = image('../../assets/icon.png');
    const apple = image(`../../docs/1.3/assets/appstore-badge-${L}.svg`);
    const play = image(`../../docs/1.3/assets/googleplay-badge-${L}.png`);
    if (!(apple.complete && apple.naturalWidth && play.complete && play.naturalWidth)) return;
    c.save();
    c.globalAlpha = alpha;
    // Ölçüler: ikon, ad, iki rozet; hepsi şeridin içinde ortalanır.
    const is = 62;
    const bh = 54;
    c.font = '900 50px Nunito';
    const letters = [...'Pengolo'].map((ch) => [ch, c.measureText(ch).width]);
    const nameW = letters.reduce((sum, [, w]) => sum + w, 0);
    const appleW = (apple.naturalWidth / apple.naturalHeight) * bh;
    // Google'ın PNG rozetinde kenar boşluğu var: kırpılarak çizilir.
    const pad = play.naturalHeight * 0.075;
    const sw = play.naturalWidth - pad * 2;
    const sh = play.naturalHeight - pad * 2;
    const playW = (sw / sh) * bh;
    const gapSmall = 10;
    const gapBig = 22;
    const content = is + gapSmall + nameW + gapBig + appleW + gapSmall + playW;
    const padX = 18;
    // Ekranın tam ortasında; 140 px kenar payı sağdaki Reels/TikTok düğmelerinden uzak tutar.
    const barW = Math.min(content + padX * 2, W - 280);
    const x0 = (W - barW) / 2;
    const y0 = BRAND_Y - BRAND_H / 2;
    c.fillStyle = 'rgba(16,30,64,0.18)';
    c.beginPath(); c.roundRect(x0 + 4, y0 + 8, barW, BRAND_H, BRAND_H / 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.94)';
    c.beginPath(); c.roundRect(x0, y0, barW, BRAND_H, BRAND_H / 2); c.fill();

    let x = (W - content) / 2;
    if (icon.complete && icon.naturalWidth) {
      c.save();
      c.beginPath(); c.roundRect(x, BRAND_Y - is / 2, is, is, 15); c.clip();
      c.drawImage(icon, x, BRAND_Y - is / 2, is, is);
      c.restore();
    }
    x += is + gapSmall;
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.lineJoin = 'round';
    letters.forEach(([ch, w], i) => {
      c.lineWidth = 10; c.strokeStyle = '#FFFFFF'; c.strokeText(ch, x, BRAND_Y + 3);
      c.fillStyle = WORDMARK[i % WORDMARK.length]; c.fillText(ch, x, BRAND_Y + 3);
      x += w;
    });
    x += gapBig;
    c.drawImage(apple, x, BRAND_Y - bh / 2, appleW, bh);
    x += appleW + gapSmall;
    c.drawImage(play, pad, pad, sw, sh, x, BRAND_Y - bh / 2, playW, bh);
    c.restore();
  }

  async function settle() {
    const waiting = pending.filter((im) => !(im.complete && im.naturalWidth));
    pending = [];
    await Promise.all(waiting.map((im) => im.decode().catch(() => undefined)));
    return waiting.length;
  }

  /** Kareyi çizer; yüklenmemiş görsel kaldıysa bekleyip yeniden çizer. */
  function makeRender(draw) {
    return async function render(t) {
      for (let pass = 0; pass < 4; pass++) {
        pending = [];
        draw(t);
        if ((await settle()) === 0) return true;
      }
      draw(t);
      return true;
    };
  }

  async function loadFonts() {
    await document.fonts.load('900 80px Nunito');
    await document.fonts.load('800 80px Nunito');
  }

  window.KIT = {
    W, H, FPS, ASSETS,
    clamp, lerp, seg, easeInOut, easeOut, easeIn, easeOutBack, pad, rng,
    image, spriteImage, drawSprite,
    skyIcy, skyNight, aurora, snow, lightRings, iceCaption, comicBurst,
    drawEndCard, makeRender, loadFonts, brandBar, BRAND_Y, BRAND_H,
  };
})();
