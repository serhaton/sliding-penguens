/**
 * İkinci Pengolo tanıtım videosu ("Gardırop"): her kareyi 1080×1920 tuvale çizen sahne.
 *
 * Sahneler: aynı giyinen klon ordusu, POF ile kostümlü Piti → podyumda beş kombin →
 * bütün kadro dans → telefonda gerçek Penguenim ekranı → kısa oynanış → kapanış kartı.
 * Zamanlar ve metinler timeline-style.js'te.
 */
(function () {
  const { T, CLIPS, TEXT, LOOKS, FLASHES } = window.PROMO;
  // Kısa sürüm (timeline-style-hook.js): sahne sırası ve ilk karede hazır görüntü (giriş animasyonu yok).
  const ORDER = window.PROMO.ORDER || ['hook', 'runway', 'cast', 'wardrobe', 'play'];
  const HOOK = !!window.PROMO.HOOK;
  const params = new URLSearchParams(location.search);
  const LANG = params.get('lang') || 'en';
  // stores: apple (yalnız App Store, varsayılan) | soon (Google Play yakında) | both (iki mağaza)
  const STORES = params.get('stores') || 'apple';
  const L = TEXT[LANG];
  const TX = {
    ...L,
    ...(STORES === 'both' ? { cta: L.ctaBoth, stores: L.storesBoth } : {}),
    ...(STORES === 'soon' ? { cta: L.ctaSoon, stores: L.storesSoon } : {}),
  };
  const {
    W, H, FPS, ASSETS, clamp, lerp, seg, easeOut, easeIn, easeOutBack, pad, rng,
    image, drawSprite, skyIcy, snow, lightRings, iceCaption, comicBurst,
  } = window.KIT;

  const cv = document.getElementById('c');
  const ctx = cv.getContext('2d');
  const COLORS = ['#2E86F5', '#FF8A3D', '#FF5470', '#FFB800', '#22C58B', '#8B6CF6', '#FFFFFF'];

  function whiteOut(c, a) {
    if (a <= 0) return;
    c.fillStyle = `rgba(255,255,255,${clamp(a)})`;
    c.fillRect(0, 0, W, H);
  }

  /** Kostüm değişim bulutu: dışa açılan beyaz toplar ve parıltılar. p: 0–1. */
  function poof(c, x, y, p, size, seed = 1) {
    if (p <= 0 || p >= 1) return;
    const r = rng(seed);
    c.save();
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r() * 0.4;
      const d = easeOut(p) * size * (0.45 + r() * 0.4);
      const rad = size * (0.16 + r() * 0.12) * (1 - p * 0.55);
      c.globalAlpha = (1 - easeIn(p)) * 0.96;
      c.fillStyle = i % 3 ? '#FFFFFF' : '#E3F2FD';
      c.beginPath();
      c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, rad, 0, Math.PI * 2);
      c.fill();
    }
    // Ortadaki yoğun bulut, ilk yarıda penguenin üstünü örter.
    const core = 1 - seg(p, 0.15, 0.6);
    if (core > 0) {
      c.globalAlpha = core;
      c.fillStyle = '#FFFFFF';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        c.beginPath();
        c.arc(x + Math.cos(a) * size * 0.18, y + Math.sin(a) * size * 0.16, size * 0.24, 0, Math.PI * 2);
        c.fill();
      }
    }
    // Parıltılar
    for (let i = 0; i < 7; i++) {
      const a = r() * Math.PI * 2;
      const d = easeOut(p) * size * (0.7 + r() * 0.5);
      sparkle(c, x + Math.cos(a) * d, y + Math.sin(a) * d, size * 0.07 * (1 - p), COLORS[i % 6], 1 - p);
    }
    c.restore();
  }

  function sparkle(c, x, y, s, color, alpha) {
    if (s <= 0 || alpha <= 0) return;
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rad = i % 2 ? s * 0.32 : s;
      c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    c.closePath();
    c.fill();
    c.restore();
  }

  /** Konfeti: t0 anında (x, y) noktasından fırlar, yerçekimiyle düşer. */
  function confettiBurst(c, t, t0, x, y, count, seed, power = 1) {
    const dt = t - t0;
    if (dt <= 0 || dt > 1.6) return;
    const r = rng(seed);
    c.save();
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (r() - 0.5) * 2.6;
      const v = (900 + r() * 900) * power;
      const px = x + Math.cos(a) * v * dt;
      const py = y + Math.sin(a) * v * dt + 1500 * dt * dt;
      const rot = r() * 6 + dt * (6 + r() * 10);
      c.globalAlpha = 1 - seg(dt, 1.1, 1.6);
      c.fillStyle = COLORS[i % 6];
      c.translate(px, py);
      c.rotate(rot);
      c.fillRect(-11, -6 * Math.abs(Math.cos(dt * 9 + i)) - 1, 22, 12 * Math.abs(Math.cos(dt * 9 + i)) + 2);
      c.setTransform(1, 0, 0, 1, 0, 0);
    }
    c.restore();
  }

  /** Yukarıdan sürekli yağan konfeti. */
  function confettiRain(c, t, t0, count, seed) {
    const dt = t - t0;
    if (dt <= 0) return;
    const r = rng(seed);
    c.save();
    for (let i = 0; i < count; i++) {
      const x0 = r() * W;
      const delay = r() * 0.6;
      const speed = 500 + r() * 500;
      const y = -40 + (dt - delay) * speed;
      if (y < -40) continue;
      const x = x0 + Math.sin(dt * 3 + i) * 40;
      c.fillStyle = COLORS[i % 6];
      c.translate(x, y);
      c.rotate(i + dt * (3 + r() * 4));
      const w = Math.abs(Math.cos(dt * 7 + i));
      c.fillRect(-12, -7 * w - 1, 24, 14 * w + 2);
      c.setTransform(1, 0, 0, 1, 0, 0);
    }
    c.restore();
  }

  // ───────────────────────────── 1: klon ordusu ─────────────────────────────
  // Arkadan öne sıralar; en öndeki ortadaki penguen Piti'dir.
  const ROWS = [
    { y: 860, size: 190, xs: [90, 270, 450, 630, 810, 990] },
    { y: 1060, size: 235, xs: [160, 380, 700, 920] },
    { y: 1300, size: 290, xs: [80, 330, 750, 1000] },
    { y: 1560, size: 350, xs: [130, 950] },
  ];
  const HERO = { x: 540, y: 1700, size: 560 };

  function drawHook(c, t) {
    skyIcy(c);
    lightRings(c, 540, 1300, 760);
    // Kar zemini
    c.fillStyle = '#E8F4FC';
    c.beginPath(); c.ellipse(540, 2000, 1100, 1260, 0, Math.PI, Math.PI * 2); c.fill();

    const after = t >= T.poof + 0.12;
    const zoom = lerp(1, 1.07, easeOut(seg(t, 0, T.hook[1])));
    const shake = Math.max(0, 1 - (t - T.poof) / 0.3) * (t > T.poof ? 1 : 0);
    c.save();
    c.translate(540 + Math.sin(t * 90) * 10 * shake, 1300 + Math.cos(t * 77) * 8 * shake);
    c.scale(zoom, zoom);
    c.translate(-540, -1300);

    ROWS.forEach((row, ri) => {
      row.xs.forEach((x, i) => {
        // Her biri hafifçe, kendi temposunda iç çeker.
        const sy = 1 + 0.025 * Math.sin(t * 2.4 + ri * 1.3 + i * 0.9);
        let name = 'plain-sleepy-down';
        if (after) {
          // Kendi zamanında dönüp Piti'ye bakar.
          const turn = T.poof + 0.12 + (Math.abs(x - 540) / 540) * 0.18 + ri * 0.03;
          if (t >= turn) name = `plain-surprised-${x < 540 ? 'right' : 'left'}`;
        }
        const hop = after ? Math.max(0, Math.sin(clamp((t - T.poof - 0.15) / 0.3) * Math.PI)) * row.size * 0.12 : 0;
        drawSprite(c, name, x, row.y - hop, row.size, { sy });
      });
    });

    // Piti: önce aynı sıkıcı frak, POF'tan sonra yıldız kombin.
    if (t < T.poof + 0.08) {
      const sy = 1 + 0.025 * Math.sin(t * 2.4);
      // POF'tan hemen önce titrer.
      const jit = seg(t, T.poof - 0.35, T.poof) * Math.sin(t * 70) * 0.05;
      drawSprite(c, 'plain-sleepy-down', HERO.x, HERO.y, HERO.size, { sy, rot: jit });
    } else {
      const p = seg(t, T.poof + 0.08, T.poof + 0.45);
      const s = lerp(0.75, 1, easeOutBack(p));
      drawSprite(c, 'look-star-proud', HERO.x, HERO.y, HERO.size, { sx: s, sy: s });
      // Parıltı yağmuru
      const r = rng(9);
      for (let i = 0; i < 9; i++) {
        const ph = (t * 1.3 + r()) % 1;
        sparkle(c, HERO.x + (r() - 0.5) * 520, HERO.y - 120 - r() * 480, 26 * Math.sin(ph * Math.PI), COLORS[i % 6], 0.95);
      }
    }
    poof(c, HERO.x, HERO.y - HERO.size * 0.5, seg(t, T.poof, T.poof + 0.55), HERO.size * 0.95, 4);
    c.restore();

    // POF! yazısı
    const bp = seg(t, T.poof + 0.02, T.poof + 0.22);
    const ba = 1 - seg(t, T.poof + 0.6, T.poof + 0.8);
    if (bp > 0 && ba > 0) {
      c.save();
      c.translate(790, 1010);
      c.scale(0.62, 0.62);
      comicBurst(c, TX.poof, 0, 0, bp, ba);
      c.restore();
    }

    iceCaption(c, TX.hook, 540, 330, seg(t, 0.05, 0.35), 1 - seg(t, T.poof - 0.1, T.poof), { size: 64 });
    iceCaption(c, TX.hook2, 540, 330, seg(t, T.poof + 0.2, T.poof + 0.5), 1, { size: 84 });

    whiteOut(c, seg(t, T.hook[1] - 0.12, T.hook[1]));
  }

  // ───────────────────────────── 2: podyum ─────────────────────────────
  function drawStage(c, t) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#24124A');
    g.addColorStop(0.6, '#4A2390');
    g.addColorStop(1, '#2B1458');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    // Perde kıvrımları
    c.save();
    for (let x = 0; x < W; x += 90) {
      const fold = c.createLinearGradient(x, 0, x + 90, 0);
      fold.addColorStop(0, 'rgba(0,0,0,0.22)');
      fold.addColorStop(0.5, 'rgba(255,255,255,0.05)');
      fold.addColorStop(1, 'rgba(0,0,0,0.22)');
      c.fillStyle = fold;
      c.fillRect(x, 0, 90, 1200);
    }
    c.restore();

    // Arka duvarda yanıp sönen ampuller
    for (let i = 0; i < 13; i++) {
      const x = 60 + i * 80;
      const on = (Math.floor(t * 6) + i) % 3 !== 0;
      c.fillStyle = on ? '#FFE08A' : '#7A5A2A';
      c.globalAlpha = on ? 1 : 0.7;
      c.beginPath(); c.arc(x, 1150, 9, 0, Math.PI * 2); c.fill();
      if (on) {
        c.globalAlpha = 0.25;
        c.beginPath(); c.arc(x, 1150, 22, 0, Math.PI * 2); c.fill();
      }
      c.globalAlpha = 1;
    }

    // Podyum zemini
    c.beginPath();
    c.moveTo(380, 1170); c.lineTo(700, 1170); c.lineTo(1260, H); c.lineTo(-180, H); c.closePath();
    const fl = c.createLinearGradient(0, 1170, 0, H);
    fl.addColorStop(0, '#6E48C2');
    fl.addColorStop(1, '#341B6E');
    c.fillStyle = fl;
    c.fill();
    c.save();
    c.clip();
    // Parlak orta şerit
    const sh = c.createLinearGradient(380, 0, 700, 0);
    sh.addColorStop(0, 'rgba(255,255,255,0)');
    sh.addColorStop(0.5, 'rgba(255,255,255,0.18)');
    sh.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = sh;
    c.beginPath(); c.moveTo(500, 1170); c.lineTo(580, 1170); c.lineTo(760, H); c.lineTo(320, H); c.closePath(); c.fill();
    c.restore();
    // Kenar ışıkları
    for (let k = 0; k < 9; k++) {
      const p = k / 8;
      const y = lerp(1190, 1880, p * p);
      const on = (Math.floor(t * 8) + k) % 2 === 0;
      for (const [x0, x1] of [[380, -180], [700, 1260]]) {
        const x = lerp(x0, x1, (y - 1170) / (H - 1170));
        c.fillStyle = on ? '#FFFFFF' : '#C9B6FF';
        c.beginPath(); c.arc(x, y, 6 + p * 8, 0, Math.PI * 2); c.fill();
      }
    }

    // Spot ışıkları
    c.save();
    c.globalCompositeOperation = 'lighter';
    const spots = [[120, 0.5, '#FFD6F5'], [960, -0.5, '#D6F0FF'], [540, 0, '#FFF6D6']];
    spots.forEach(([x0, base, color], i) => {
      const target = { x: 540 + base * 120 + Math.sin(t * 1.6 + i * 2) * 140, y: 1600 };
      const sp = c.createLinearGradient(x0, -40, target.x, target.y);
      sp.addColorStop(0, color);
      sp.addColorStop(1, 'rgba(255,255,255,0)');
      c.globalAlpha = 0.2;
      c.fillStyle = sp;
      c.beginPath();
      c.moveTo(x0 - 30, -40); c.lineTo(x0 + 30, -40);
      c.lineTo(target.x + 260, target.y); c.lineTo(target.x - 260, target.y);
      c.closePath();
      c.fill();
    });
    c.restore();

    // Zemindeki ışık havuzu
    const pool = c.createRadialGradient(540, 1720, 10, 540, 1720, 420);
    pool.addColorStop(0, 'rgba(255,240,220,0.5)');
    pool.addColorStop(1, 'rgba(255,240,220,0)');
    c.fillStyle = pool;
    c.beginPath(); c.ellipse(540, 1720, 420, 120, 0, 0, Math.PI * 2); c.fill();
  }

  /** Foto flaşları: patlayan beyaz yıldız, kısa sürer. */
  function drawFlashes(c, t, from, to) {
    for (const [at, x, y] of FLASHES) {
      if (at < from || at > to) continue;
      const dt = t - at;
      if (dt < 0 || dt > 0.22) continue;
      const a = 1 - dt / 0.22;
      c.save();
      c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(x, y, 0, x, y, 200);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(x - 200, y - 200, 400, 400);
      sparkle(c, x, y, 90 * a, '#FFFFFF', a);
      c.restore();
    }
  }

  /** Alt köşelerde izleyen klonlar (karanlıkta, şaşkın). */
  function drawAudience(c, t) {
    c.save();
    c.filter = 'brightness(0.42) saturate(0.6)';
    const bob = (i) => Math.sin(t * 5 + i) * 6;
    drawSprite(c, 'plain-surprised-right', 70, 2010 + bob(0), 400);
    drawSprite(c, 'plain-surprised-right', 250, 2070 + bob(1), 380);
    drawSprite(c, 'plain-surprised-left', 830, 2070 + bob(2), 380);
    drawSprite(c, 'plain-surprised-left', 1010, 2010 + bob(3), 400);
    c.restore();
  }

  const MOODS = ['proud', 'excited', 'happy', 'excited', 'proud'];
  const STAR = { x: 540, y: 1760, size: 760 };

  function drawRunway(c, t) {
    drawStage(c, t);
    const i = Math.min(LOOKS.length - 1, Math.floor((t - T.runway[0]) / 1.2));
    const s = T.lookStarts[i];
    const look = LOOKS[i];
    const lt = t - s;

    // Dönerek girer, poz verir, dönerek çıkar (dönüş: yatay ölçek).
    const spinIn = seg(lt, 0, 0.22);
    const spinOut = seg(lt, 1.02, 1.2);
    let sx = 1;
    let name = `look-${look}-${MOODS[i]}`;
    if (spinIn < 1) {
      sx = Math.cos((1 - spinIn) * Math.PI * 1.5);
      name = 'plain-sleepy-down';
      if (spinIn > 0.33) name = `look-${look}-${MOODS[i]}`;
    } else if (spinOut > 0) {
      sx = Math.cos(spinOut * Math.PI * 0.5);
    }
    const pose = easeOutBack(seg(lt, 0.18, 0.4));
    const sy = lerp(0.92, 1, pose) + 0.02 * Math.sin(lt * 8);
    drawSprite(c, name, STAR.x, STAR.y, STAR.size, { sx: Math.sign(sx || 1) * Math.max(0.04, Math.abs(sx)), sy });

    poof(c, STAR.x, STAR.y - STAR.size * 0.5, seg(lt, 0.0, 0.42), STAR.size * 0.8, 11 + i);
    confettiBurst(c, t, s + 0.12, STAR.x, STAR.y - STAR.size * 0.7, 40, 100 + i, 0.8);

    drawFlashes(c, t, T.runway[0], T.runway[1]);
    drawAudience(c, t);

    iceCaption(c, TX.looks[i], 540, 330, seg(lt, 0.1, 0.32), 1 - seg(lt, 1.08, 1.2), { size: 80, tilt: i % 2 ? 0.03 : -0.03 });

    whiteOut(c, 1 - seg(t, T.runway[0], T.runway[0] + 0.15));
  }

  // ───────────────────────────── 3: bütün kadro ─────────────────────────────
  const CAST = [
    { look: 'viking', x: 170, y: 1430, size: 330 },
    { look: 'wizard', x: 540, y: 1400, size: 330 },
    { look: 'punk', x: 910, y: 1430, size: 330 },
    { look: 'party', x: 230, y: 1800, size: 400 },
    { look: 'royal', x: 850, y: 1800, size: 400 },
    { look: 'star', x: 540, y: 1860, size: 470 },
  ];

  function drawCast(c, t) {
    drawStage(c, t);
    const e0 = T.cast[0];
    CAST.forEach((d, i) => {
      const p = seg(t, e0 + i * 0.06, e0 + 0.35 + i * 0.06);
      if (p <= 0) return;
      const rise = (1 - easeOutBack(p)) * 500;
      const frame = Math.floor(t * 25 + i * 4) % 26;
      drawSprite(c, `look-${d.look}-dance-${pad(frame)}`, d.x, d.y + rise, d.size);
    });
    confettiRain(c, t, e0, 90, 31);
    confettiBurst(c, t, e0 + 0.05, 140, 1900, 30, 41, 1.1);
    confettiBurst(c, t, e0 + 0.05, 940, 1900, 30, 42, 1.1);
    iceCaption(c, TX.cast, 540, 360, seg(t, e0 + 0.1, e0 + 0.4), 1, { size: 72 });
    whiteOut(c, seg(t, T.cast[1] - 0.12, T.cast[1]));
  }

  // ───────────────────────────── 4: gardırop (gerçek ekran) ─────────────────────────────
  function clipImage(clip, t) {
    const frame = Math.max(1, Math.floor((t - clip.start + clip.from) * FPS) + 1);
    return image(`${ASSETS}/clips/${LANG}/${clip.name}/${pad(frame, 4)}.jpg`);
  }

  // Gardırop kaydının üst yarısı (penguen ve dolap), büyük bir ekran kartında.
  const CARD = { w: 900, y: 560 };

  function drawWardrobe(c, t) {
    const clip = CLIPS.find((k) => k.name === 'wardrobe');
    skyIcy(c);
    lightRings(c, 540, 1180, 720);
    snow(c, t, 0.6, 40, 13);

    const im = clipImage(clip, Math.min(t, clip.end - 0.01));
    const ratio = im.naturalWidth ? im.naturalHeight / im.naturalWidth : 1.1;
    const sw = CARD.w;
    const sh = sw * ratio;
    const p = HOOK ? 1 : easeOutBack(seg(t, T.wardrobe[0], T.wardrobe[0] + 0.45));
    const y = CARD.y + (1 - p) * 1300;
    const rot = (1 - p) * 0.12 + Math.sin(t * 1.5) * 0.006;
    const bez = 18;
    // Her yeni kostümde kart hafifçe zıplar.
    const since = ((t - T.wardrobe[0]) % 0.7) / 0.7;
    const bump = t - T.wardrobe[0] > 0.6 ? 1 + 0.025 * Math.sin(clamp(since * 3) * Math.PI) : 1;
    c.save();
    c.translate(540, y + sh / 2);
    c.rotate(rot);
    c.scale(bump, bump);
    // Gölge ve gövde
    c.fillStyle = 'rgba(16,30,64,0.3)';
    c.beginPath(); c.roundRect(-sw / 2 - bez + 14, -sh / 2 - bez + 26, sw + bez * 2, sh + bez * 2, 70); c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.roundRect(-sw / 2 - bez, -sh / 2 - bez, sw + bez * 2, sh + bez * 2, 70); c.fill();
    c.strokeStyle = '#BDE2FA';
    c.lineWidth = 6;
    c.stroke();
    // Ekran
    c.save();
    c.beginPath(); c.roundRect(-sw / 2, -sh / 2, sw, sh, 54); c.clip();
    c.fillStyle = '#E4F1FB';
    c.fillRect(-sw / 2, -sh / 2, sw, sh);
    if (im.complete && im.naturalWidth) c.drawImage(im, -sw / 2, -sh / 2, sw, sh);
    // Cam yansıması
    const gl = c.createLinearGradient(-sw / 2, -sh / 2, sw / 2, sh / 2);
    gl.addColorStop(0, 'rgba(255,255,255,0.14)');
    gl.addColorStop(0.4, 'rgba(255,255,255,0)');
    c.fillStyle = gl;
    c.fillRect(-sw / 2, -sh / 2, sw, sh);
    c.restore();
    c.restore();

    // Telefonun yanından bakan kostümlü penguenler
    const peek = HOOK ? 1 : easeOutBack(seg(t, T.wardrobe[0] + 0.5, T.wardrobe[0] + 0.85));
    if (peek > 0) {
      const frame = Math.floor(t * 25) % 26;
      drawSprite(c, `look-party-dance-${pad(frame)}`, 110 - (1 - peek) * 300, 1900, 330, { rot: -0.08 });
      drawSprite(c, 'look-royal-proud', 980 + (1 - peek) * 300, 1900, 330, { rot: 0.06, flip: true });
    }

    // Kısa sürümde yazı ilk karede tam görünür; sahne beyazdan açılmaz.
    const cap = HOOK ? 1 : seg(t, T.wardrobe[0] + 0.25, T.wardrobe[0] + 0.55);
    iceCaption(c, TX.wardrobe, 540, 270, cap, 1, { size: HOOK ? 80 : 72 });
    if (!HOOK) whiteOut(c, 1 - seg(t, T.wardrobe[0], T.wardrobe[0] + 0.15));
  }

  // ───────────────────────────── 5: oynanış ─────────────────────────────
  function drawPlay(c, t) {
    const clip = CLIPS.find((k) => k.name === 'play');
    c.fillStyle = '#E4F1FB';
    c.fillRect(0, 0, W, H);
    const im = clipImage(clip, Math.min(t, clip.end - 0.01));
    if (im.complete && im.naturalWidth) {
      const k = W / im.naturalWidth;
      const h = im.naturalHeight * k;
      // Yeni klip sağdan iter.
      const push = easeOut(seg(t, T.play[0], T.play[0] + 0.22));
      c.drawImage(im, (1 - push) * W, (H - h) / 2, W, h);
    }
    const v = c.createLinearGradient(0, 0, 0, 560);
    v.addColorStop(0, 'rgba(16,30,64,0.32)');
    v.addColorStop(1, 'rgba(16,30,64,0)');
    c.fillStyle = v;
    c.fillRect(0, 0, W, 560);
    iceCaption(c, TX.play, 540, 330, seg(t, T.play[0] + 0.15, T.play[0] + 0.45), 1 - seg(t, T.play[1] - 0.1, T.play[1]));
  }

  // ───────────────────────────── 6: kapanış ─────────────────────────────
  const DANCERS = [
    { sprite: 'look-party', x: 150, y: 1585, size: 230 },
    { sprite: 'look-viking', x: 330, y: 1545, size: 250 },
    { sprite: 'look-wizard', x: 750, y: 1545, size: 250 },
    { sprite: 'look-royal', x: 930, y: 1585, size: 230 },
    { sprite: 'look-star', x: 540, y: 1600, size: 330 },
  ];

  // ───────────────────────────── kare ─────────────────────────────
  function draw(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    const scenes = {
      hook: (c, k) => { drawHook(c, k); snow(c, k, 0.6, 40, 5); },
      runway: drawRunway, cast: drawCast, wardrobe: drawWardrobe, play: drawPlay,
    };
    const name = ORDER.find((k) => t < T[k][1]);
    if (name) scenes[name](ctx, t);
    else window.KIT.drawEndCard(ctx, t, { e0: T.end[0], TX, dancers: DANCERS });
  }

  window.render = window.KIT.makeRender(draw);
  window.loadPromo = async function loadPromo() {
    await window.KIT.loadFonts();
    return true;
  };
})();
