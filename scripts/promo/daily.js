/**
 * Üçüncü Pengolo tanıtım videosu ("Sabah rutini"): her kareyi 1080×1920 tuvale çizen sahne.
 *
 * Sahneler: çalar saatle fırlayan Piti → telefonda gerçek günlük bulmaca → şov sahnesinde
 * dev şans çarkı (taç!) → bir daha çevirmek ister: "yarın gel" → günler hızla geçer, seri
 * 7'ye çıkar → kapanış kartı (App Store ve Google Play). Zamanlar timeline-daily.js'te.
 */
(function () {
  const { T, CLIPS, TEXT } = window.PROMO;
  // Kısa sürüm (timeline-daily-hook.js): sahne sırası ve ilk karede hazır görüntü (giriş animasyonu yok).
  const ORDER = window.PROMO.ORDER || ['wake', 'puzzle', 'wheel', 'again', 'streak'];
  const HOOK = !!window.PROMO.HOOK;
  const params = new URLSearchParams(location.search);
  const LANG = params.get('lang') || 'en';
  // stores: both (App Store ve Google Play, varsayılan) | apple (yalnız App Store)
  const STORES = params.get('stores') || 'both';
  const L = TEXT[LANG];
  const TX = { ...L, ...(STORES === 'apple' ? { cta: L.ctaApple, stores: L.storesApple } : {}) };
  const {
    W, H, FPS, ASSETS, clamp, lerp, seg, easeOut, easeIn, easeInOut, easeOutBack, pad, rng,
    image, drawSprite, skyIcy, snow, lightRings, iceCaption, comicBurst,
  } = window.KIT;

  const cv = document.getElementById('c');
  const ctx = cv.getContext('2d');
  const COLORS = ['#2E86F5', '#FF8A3D', '#FF5470', '#FFB800', '#22C58B', '#8B6CF6'];
  const TAU = Math.PI * 2;

  function whiteOut(c, a) {
    if (a <= 0) return;
    c.fillStyle = `rgba(255,255,255,${clamp(a)})`;
    c.fillRect(0, 0, W, H);
  }

  function sparkle(c, x, y, s, color, alpha) {
    if (s <= 0 || alpha <= 0) return;
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const rad = i % 2 ? s * 0.32 : s;
      c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    c.closePath();
    c.fill();
    c.restore();
  }

  /** Kostüm değişim bulutu (POF). */
  function poof(c, x, y, p, size, seed = 1) {
    if (p <= 0 || p >= 1) return;
    const r = rng(seed);
    c.save();
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + r() * 0.4;
      const d = easeOut(p) * size * (0.45 + r() * 0.4);
      const rad = size * (0.16 + r() * 0.12) * (1 - p * 0.55);
      c.globalAlpha = (1 - easeIn(p)) * 0.96;
      c.fillStyle = i % 3 ? '#FFFFFF' : '#E3F2FD';
      c.beginPath();
      c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, rad, 0, TAU);
      c.fill();
    }
    const core = 1 - seg(p, 0.15, 0.6);
    if (core > 0) {
      c.globalAlpha = core;
      c.fillStyle = '#FFFFFF';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        c.beginPath();
        c.arc(x + Math.cos(a) * size * 0.18, y + Math.sin(a) * size * 0.16, size * 0.24, 0, TAU);
        c.fill();
      }
    }
    c.restore();
  }

  /** Coin: altın daire, içinde parlama. */
  function coin(c, x, y, r, spin = 0) {
    const sx = Math.max(0.15, Math.abs(Math.cos(spin)));
    c.save();
    c.translate(x, y);
    c.scale(sx, 1);
    c.fillStyle = '#E09A00';
    c.beginPath(); c.arc(0, r * 0.08, r, 0, TAU); c.fill();
    c.fillStyle = '#FFC93C';
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    c.strokeStyle = '#FFE58A';
    c.lineWidth = r * 0.14;
    c.beginPath(); c.arc(0, 0, r * 0.66, 0, TAU); c.stroke();
    c.restore();
  }

  function coinBurst(c, t, t0, x, y, count, seed) {
    const dt = t - t0;
    if (dt <= 0 || dt > 1.5) return;
    const r = rng(seed);
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (r() - 0.5) * 2.4;
      const v = 900 + r() * 900;
      const px = x + Math.cos(a) * v * dt;
      const py = y + Math.sin(a) * v * dt + 1700 * dt * dt;
      c.save();
      c.globalAlpha = 1 - seg(dt, 1.1, 1.5);
      coin(c, px, py, 26 + r() * 14, dt * (8 + r() * 8) + i);
      c.restore();
    }
  }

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
      const w = Math.abs(Math.cos(dt * 9 + i));
      c.globalAlpha = 1 - seg(dt, 1.1, 1.6);
      c.fillStyle = COLORS[i % 6];
      c.translate(px, py);
      c.rotate(r() * 6 + dt * (6 + r() * 10));
      c.fillRect(-11, -6 * w - 1, 22, 12 * w + 2);
      c.setTransform(1, 0, 0, 1, 0, 0);
    }
    c.restore();
  }

  /** Ter damlası ya da gözyaşı: mavi damla. */
  function drop(c, x, y, s, alpha = 1, angle = 0) {
    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y);
    c.rotate(angle);
    c.fillStyle = '#7CC8FF';
    c.beginPath();
    c.moveTo(0, -s * 1.4);
    c.quadraticCurveTo(s, -s * 0.2, s, s * 0.35);
    c.arc(0, s * 0.35, s, 0, Math.PI);
    c.quadraticCurveTo(-s, -s * 0.2, 0, -s * 1.4);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.8)';
    c.beginPath(); c.arc(-s * 0.35, s * 0.2, s * 0.25, 0, TAU); c.fill();
    c.restore();
  }

  // Penguen kutusu: size 900 px'lik kalıpta yüz, kutunun üstten ~%38'inde.
  const faceY = (y, size) => y - size * 0.62;

  // ───────────────────────────── 1: çalar saat ─────────────────────────────
  function drawIgloo(c, t) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0F1D3D');
    g.addColorStop(1, '#2A3F78');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    // Kubbe tuğlaları
    c.save();
    c.strokeStyle = 'rgba(160,200,255,0.16)';
    c.lineWidth = 6;
    for (let i = 0; i < 8; i++) {
      c.beginPath();
      c.ellipse(540, 1700, 300 + i * 150, 1100 + i * 60, 0, Math.PI, TAU);
      c.stroke();
    }
    c.restore();
    // Yuvarlak pencere ve ay
    c.save();
    c.beginPath(); c.arc(820, 520, 150, 0, TAU);
    c.fillStyle = '#16264D'; c.fill();
    c.lineWidth = 22; c.strokeStyle = '#4A6AA8'; c.stroke();
    c.clip();
    c.fillStyle = '#FFF3C4';
    c.beginPath(); c.arc(860, 480, 60, 0, TAU); c.fill();
    c.fillStyle = '#16264D';
    c.beginPath(); c.arc(885, 465, 52, 0, TAU); c.fill();
    const r = rng(3);
    c.fillStyle = '#FFFFFF';
    for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(680 + r() * 280, 380 + r() * 280, 2 + r() * 3, 0, TAU); c.fill(); }
    c.restore();
    // Zemin
    c.fillStyle = '#C9DDF2';
    c.fillRect(0, 1640, W, H - 1640);
    c.fillStyle = '#B4CCE8';
    c.fillRect(0, 1640, W, 18);
  }

  function drawBed(c) {
    // Buz yatak, yastık, battaniye
    c.fillStyle = '#9CC6EE';
    c.beginPath(); c.roundRect(170, 1500, 740, 170, 40); c.fill();
    c.fillStyle = '#D8ECFC';
    c.beginPath(); c.roundRect(170, 1470, 740, 70, 34); c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.ellipse(300, 1450, 120, 52, -0.08, 0, TAU); c.fill();
  }

  function drawBlanket(c, lift) {
    c.save();
    c.translate(0, -lift * 30);
    c.fillStyle = '#FF8A3D';
    c.beginPath(); c.roundRect(380, 1400, 520, 150, 50); c.fill();
    c.fillStyle = '#FFB27A';
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(450 + i * 120, 1470, 18, 0, TAU); c.fill(); }
    c.restore();
  }

  function drawClock(c, x, y, ring, t) {
    const shake = ring ? Math.sin(t * 70) * 0.16 : 0;
    const hop = ring ? Math.abs(Math.sin(t * 35)) * 16 : 0;
    c.save();
    c.translate(x, y - hop);
    c.rotate(shake);
    // Ayaklar
    c.strokeStyle = '#1B2A4A'; c.lineWidth = 12; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-50, 70); c.lineTo(-70, 110); c.moveTo(50, 70); c.lineTo(70, 110); c.stroke();
    // Ziller
    c.fillStyle = '#FFC93C';
    for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 62, -78, 40, Math.PI, TAU); c.fill(); }
    c.fillStyle = '#1B2A4A';
    c.fillRect(-6, -112, 12, 30);
    // Gövde
    c.fillStyle = '#FF5470';
    c.beginPath(); c.arc(0, 0, 100, 0, TAU); c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.arc(0, 0, 78, 0, TAU); c.fill();
    c.strokeStyle = '#1B2A4A'; c.lineWidth = 9;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -52); c.moveTo(0, 0); c.lineTo(36, 14); c.stroke();
    c.restore();
    if (ring) {
      // Titreşim çizgileri
      c.save();
      c.strokeStyle = '#FFE08A'; c.lineWidth = 10; c.lineCap = 'round';
      const k = (t * 8) % 1;
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const a = -Math.PI / 2 + s * (0.5 + i * 0.35);
          const r0 = 140 + k * 30;
          c.globalAlpha = 1 - k * 0.6;
          c.beginPath();
          c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
          c.lineTo(x + Math.cos(a) * (r0 + 40), y + Math.sin(a) * (r0 + 40));
          c.stroke();
        }
      }
      c.restore();
    }
  }

  function drawWake(c, t) {
    const shake = t > T.jump ? Math.max(0, 1 - (t - T.jump) / 0.35) : 0;
    c.save();
    c.translate(Math.sin(t * 90) * 14 * shake, Math.cos(t * 77) * 12 * shake);
    drawIgloo(c, t);
    drawBed(c);

    const ring = t >= T.alarm && t < T.jump + 0.9;
    const P = { x: 560, y: 1520, size: 560 };
    if (t < T.jump) {
      const frame = Math.floor(t / 0.08) % 25;
      drawSprite(c, `hero-sleep-${pad(frame)}`, P.x, P.y, P.size);
      drawBlanket(c, 0);
      // Zzz
      if (t < T.alarm + 0.1) {
        c.save();
        c.font = '900 70px Nunito';
        c.fillStyle = '#BFD9FF';
        for (let i = 0; i < 3; i++) {
          const k = (t * 0.9 + i / 3) % 1;
          c.globalAlpha = Math.sin(k * Math.PI);
          c.fillText('Z', 700 + k * 120 + i * 10, 1060 - k * 260);
        }
        c.restore();
      }
    } else {
      // Fırlama: yukarı, sonra yatağın önüne iner.
      const p = seg(t, T.jump, T.jump + 0.7);
      const arc = Math.sin(p * Math.PI) * 620;
      const x = lerp(P.x, 700, p);
      const y = lerp(P.y, 1700, easeInOut(p)) - arc;
      const stretch = p < 1 ? 1 + Math.sin(p * Math.PI) * 0.12 : 1 + Math.max(0, 0.12 - (t - T.jump - 0.7) * 0.6) * Math.sin((t - T.jump) * 30);
      drawBlanket(c, Math.min(1, (t - T.jump) * 4));
      const name = t < T.jump + 1.0 ? 'hero-idle-surprised' : 'hero-idle-excited';
      drawSprite(c, name, x, y, P.size, { sx: 2 - stretch, sy: stretch, rot: Math.sin(p * Math.PI) * -0.2 });
      // Telefon parıltısı: Piti telefona uzanır.
      const ph = seg(t, 1.5, 1.9);
      if (ph > 0) {
        c.save();
        c.globalCompositeOperation = 'lighter';
        const g = c.createRadialGradient(560, 1520, 10, 560, 1520, 360 * ph);
        g.addColorStop(0, 'rgba(150,220,255,0.7)');
        g.addColorStop(1, 'rgba(150,220,255,0)');
        c.fillStyle = g;
        c.fillRect(0, 1100, W, 800);
        c.restore();
        c.save();
        c.translate(540, 1560);
        c.rotate(-0.1);
        c.fillStyle = '#1B2A4A';
        c.beginPath(); c.roundRect(-60, -110 * easeOutBack(ph), 120, 220 * easeOutBack(ph), 22); c.fill();
        c.fillStyle = '#BDE6FF';
        c.beginPath(); c.roundRect(-50, -98 * easeOutBack(ph), 100, 196 * easeOutBack(ph), 16); c.fill();
        c.restore();
      }
    }
    drawClock(c, 210, 1380, ring, t);
    c.restore();

    const bp = seg(t, T.alarm + 0.02, T.alarm + 0.22);
    const ba = 1 - seg(t, T.jump + 0.8, T.jump + 1.0);
    if (bp > 0 && ba > 0) {
      c.save();
      c.translate(560, 760);
      c.scale(0.8, 0.8);
      comicBurst(c, TX.alarm, 0, 0, bp, ba);
      c.restore();
    }
    // Telefona dalış
    whiteOut(c, seg(t, T.wake[1] - 0.2, T.wake[1]));
  }

  // ───────────────────────────── gerçek ekran kartı ─────────────────────────────
  function clipImage(clip, t) {
    const frame = Math.max(1, Math.floor((t - clip.start + clip.from) * FPS) + 1);
    return image(`${ASSETS}/clips/${LANG}/${clip.name}/${pad(frame, 4)}.jpg`);
  }

  /** Oyundan bir kesit, beyaz çerçeveli kartta; alttan zıplayarak girer. */
  function screenCard(c, clip, t, y0, w = 900, tilt = 0) {
    const im = clipImage(clip, Math.min(t, clip.end - 0.01));
    const ratio = im.naturalWidth ? im.naturalHeight / im.naturalWidth : 1;
    const h = w * ratio;
    const p = HOOK && clip.start === 0 ? 1 : easeOutBack(seg(t, clip.start, clip.start + 0.45));
    const y = y0 + (1 - p) * 1300;
    const bez = 18;
    c.save();
    c.translate(540, y + h / 2);
    c.rotate((1 - p) * 0.12 + tilt);
    c.fillStyle = 'rgba(16,30,64,0.3)';
    c.beginPath(); c.roundRect(-w / 2 - bez + 14, -h / 2 - bez + 26, w + bez * 2, h + bez * 2, 70); c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.roundRect(-w / 2 - bez, -h / 2 - bez, w + bez * 2, h + bez * 2, 70); c.fill();
    c.save();
    c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 54); c.clip();
    c.fillStyle = '#E4F1FB';
    c.fillRect(-w / 2, -h / 2, w, h);
    if (im.complete && im.naturalWidth) c.drawImage(im, -w / 2, -h / 2, w, h);
    c.restore();
    c.restore();
    return { top: y, bottom: y + h, h };
  }

  // ───────────────────────────── 2: günlük bulmaca ─────────────────────────────
  function drawPuzzle(c, t) {
    const clip = CLIPS.find((k) => k.name === 'puzzle');
    skyIcy(c);
    lightRings(c, 540, 1100, 760);
    snow(c, t, 0.5, 40, 13);
    const card = screenCard(c, clip, t, 400, 760);

    // Piti köşeden terleyerek izler; çözülünce sevinir.
    const peek = HOOK ? 1 : easeOutBack(seg(t, T.puzzle[0] + 0.35, T.puzzle[0] + 0.7));
    const P = { x: 190 - (1 - peek) * 400, y: 1960, size: 470 };
    if (t < T.solved) {
      drawSprite(c, 'hero-idle-surprised', P.x, P.y, P.size, { rot: 0.08 + Math.sin(t * 9) * 0.02 });
      // Ter damlaları
      for (let i = 0; i < 3; i++) {
        const k = (t * 1.6 + i / 3) % 1;
        const fy = faceY(P.y, P.size);
        drop(c, P.x + 150 + k * 60, fy - 80 + k * k * 200, 18, peek * (1 - k));
      }
    } else {
      const hop = Math.abs(Math.sin((t - T.solved) * 9)) * 50;
      drawSprite(c, 'hero-idle-excited', P.x, P.y - hop, P.size, { rot: 0.05 });
    }
    coinBurst(c, t, T.solved + 0.05, 540, card.top + card.h * 0.5, 22, 7);

    // Kısa sürümde yazı ilk karede tam görünür; sahne beyazdan açılmaz.
    const cap = HOOK ? 1 : seg(t, T.puzzle[0] + 0.2, T.puzzle[0] + 0.5);
    iceCaption(c, TX.puzzle, 540, 250, cap, 1, { size: HOOK ? 72 : 84 });
    if (!HOOK) whiteOut(c, 1 - seg(t, T.puzzle[0], T.puzzle[0] + 0.15));
    whiteOut(c, seg(t, T.puzzle[1] - 0.12, T.puzzle[1]));
  }

  // ───────────────────────────── 3: şans çarkı ─────────────────────────────
  const WHEEL = { x: 540, y: 860, r: 400 };
  // Dilimler (saat yönünde, ilki taç): coin miktarı ya da kostüm.
  const SLICES = ['👑', '50', '🎩', '100', '🕶️', '25', '🎉', '200'];
  const SLICE_COLORS = ['#FFB800', '#2E86F5', '#FF5470', '#22C58B', '#8B6CF6', '#FF8A3D', '#2E86F5', '#FF5470'];

  /** Çarkın açısı: dönüş bitince taç dilimi tam tepede durur. */
  function wheelAngle(t) {
    const turn = T.wheelTurn(t);
    return TAU * (turn - T.spinTurns) - (0.5 / SLICES.length) * TAU;
  }

  function sunburst(c, t, colorA, colorB) {
    c.fillStyle = colorA;
    c.fillRect(0, 0, W, H);
    c.save();
    c.translate(540, 860);
    c.rotate(t * 0.25);
    c.fillStyle = colorB;
    for (let i = 0; i < 16; i++) {
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 2400, (i / 16) * TAU, ((i + 0.5) / 16) * TAU);
      c.closePath();
      c.fill();
    }
    c.restore();
    const v = c.createRadialGradient(540, 860, 300, 540, 960, 1400);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(60,10,40,0.45)');
    c.fillStyle = v;
    c.fillRect(0, 0, W, H);
  }

  function drawWheelShape(c, t, winGlow) {
    const n = SLICES.length;
    const a0 = wheelAngle(t);
    const { x, y, r } = WHEEL;
    // Ayak
    c.fillStyle = '#7A3E10';
    c.beginPath(); c.moveTo(x - 60, y); c.lineTo(x + 60, y); c.lineTo(x + 150, y + r + 230); c.lineTo(x - 150, y + r + 230); c.closePath(); c.fill();
    // Dış halka
    c.fillStyle = '#1B2A4A';
    c.beginPath(); c.arc(x, y, r + 34, 0, TAU); c.fill();
    // Dilimler
    for (let i = 0; i < n; i++) {
      const s = a0 + (i / n) * TAU - Math.PI / 2;
      const e = s + TAU / n;
      c.fillStyle = SLICE_COLORS[i];
      c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, s, e); c.closePath(); c.fill();
      if (i === 0 && winGlow > 0) {
        c.fillStyle = `rgba(255,255,255,${0.55 * winGlow})`;
        c.fill();
      }
      c.save();
      c.translate(x, y);
      c.rotate(s + TAU / n / 2);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const label = SLICES[i];
      if (/^\d+$/.test(label)) {
        c.rotate(Math.PI / 2);
        c.translate(0, -r * 0.62);
        c.font = '900 76px Nunito';
        c.lineWidth = 12; c.lineJoin = 'round';
        c.strokeStyle = 'rgba(16,30,64,0.35)';
        c.strokeText(label, 0, 0);
        c.fillStyle = '#FFFFFF';
        c.fillText(label, 0, 0);
        coin(c, 0, 62, 22);
      } else {
        c.rotate(Math.PI / 2);
        c.translate(0, -r * 0.62);
        c.font = '120px "Apple Color Emoji"';
        c.fillStyle = '#000000'; // renkli emoji, dolgu saydamlığını alır: opak olmalı
        c.fillText(label, 0, 6);
      }
      c.restore();
    }
    // Ampuller
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      const on = (Math.floor(t * 10) + i) % 2 === 0;
      c.fillStyle = on ? '#FFF6C9' : '#C08A2A';
      c.beginPath(); c.arc(x + Math.cos(a) * (r + 17), y + Math.sin(a) * (r + 17), 10, 0, TAU); c.fill();
    }
    // Göbek
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.arc(x, y, 64, 0, TAU); c.fill();
    c.fillStyle = '#FFB800';
    c.beginPath(); c.arc(x, y, 44, 0, TAU); c.fill();
    // Gösterge: her dilim geçişinde sekip geri döner.
    const sliceF = ((-wheelAngle(t) / TAU) * n) % 1;
    const flick = t > T.spin[0] && t < T.spin[1] ? Math.max(0, 0.35 - Math.abs(sliceF - 0.5)) * 0.9 : 0;
    c.save();
    c.translate(x, y - r - 40);
    c.rotate(flick);
    c.fillStyle = '#FF5470';
    c.strokeStyle = '#FFFFFF';
    c.lineWidth = 8;
    c.beginPath(); c.moveTo(-46, -40); c.lineTo(46, -40); c.lineTo(0, 70); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }

  function drawWheel(c, t) {
    sunburst(c, t, '#FF8A3D', '#FFA24F');
    const enter = easeOutBack(seg(t, T.wheel[0], T.wheel[0] + 0.45));
    const winGlow = t > T.spin[1] ? 0.5 + 0.5 * Math.sin((t - T.spin[1]) * 18) : 0;
    c.save();
    c.translate(540, 860);
    c.scale(enter, enter);
    c.translate(-540, -860);
    drawWheelShape(c, t, winGlow);
    c.restore();

    // Piti: kolu çeker, kafası çarkla döner, başı döner, sonra taç!
    const P = { x: 540, y: 1900, size: 560 };
    if (t < T.spin[0] - 0.3) {
      drawSprite(c, 'hero-idle-excited', P.x, P.y, P.size);
    } else if (t < T.spin[0] + 0.05) {
      const f = Math.floor((t - (T.spin[0] - 0.3)) / 0.04) % 20;
      drawSprite(c, `hero-wave-${pad(f)}`, P.x, P.y, P.size);
    } else if (t < T.spin[1] - 0.2) {
      // Gözleriyle çarkı takip eder: bütün gövde döner.
      const ang = wheelAngle(t) - wheelAngle(T.spin[0]);
      const k = 1 - seg(t, T.spin[1] - 0.8, T.spin[1] - 0.2);
      c.save();
      c.translate(P.x, P.y - P.size / 2);
      c.rotate(ang * 0.5 * k);
      drawSprite(c, 'hero-idle-surprised', 0, 0, P.size, { anchor: 'center' });
      c.restore();
    } else if (t < T.win) {
      const f = Math.floor(Math.max(0, t - (T.spin[1] - 0.2)) / 0.04) % 20;
      drawSprite(c, `hero-oops-${pad(f)}`, P.x, P.y, P.size, { rot: Math.sin(t * 12) * 0.1 });
    } else {
      const s = lerp(0.8, 1, easeOutBack(seg(t, T.win + 0.05, T.win + 0.4)));
      const hop = Math.abs(Math.sin((t - T.win) * 7)) * 30;
      drawSprite(c, 'look-royal-excited', P.x, P.y - hop, P.size, { sx: s, sy: s });
    }
    // Başı dönerken yıldızlar
    if (t > T.spin[1] - 0.2 && t < T.win + 0.1) {
      for (let i = 0; i < 4; i++) {
        const a = t * 9 + (i / 4) * TAU;
        sparkle(c, P.x + Math.cos(a) * 160, faceY(P.y, P.size) - 150 + Math.sin(a) * 40, 30, '#FFE08A', 1);
      }
    }
    poof(c, P.x, P.y - P.size * 0.5, seg(t, T.win, T.win + 0.55), P.size * 0.9, 5);
    confettiBurst(c, t, T.win + 0.05, 540, 1400, 50, 21, 1.1);

    iceCaption(c, TX.wheel, 540, 230, seg(t, T.wheel[0] + 0.15, T.wheel[0] + 0.45), 1 - seg(t, T.spin[1], T.spin[1] + 0.15), { size: 84 });
    whiteOut(c, 1 - seg(t, T.wheel[0], T.wheel[0] + 0.15));
    whiteOut(c, seg(t, T.wheel[1] - 0.12, T.wheel[1]));
  }

  // ───────────────────────────── 4: bir daha! → yarın gel ─────────────────────────────
  function drawAgain(c, t) {
    const clip = CLIPS.find((k) => k.name === 'wheel');
    skyIcy(c);
    lightRings(c, 540, 1100, 760);
    const card = screenCard(c, clip, t, 380, 820);

    // Taçlı Piti hırsla üç kez dokunur, sonra ağlamaya başlar.
    const P = { x: 820, y: 1990, size: 560 };
    const taps = [0.3, 0.55, 0.8].map((d) => T.again[0] + d);
    if (t < T.nope) {
      const near = Math.min(...taps.map((at) => Math.abs(t - at)));
      const press = Math.max(0, 1 - near / 0.1);
      drawSprite(c, 'royal-excited', P.x, P.y + press * 30, P.size, { rot: -0.1 - press * 0.08 });
      // Dokunuş halkası kartın altında
      for (const at of taps) {
        const k = seg(t, at, at + 0.35);
        if (k <= 0 || k >= 1) continue;
        c.save();
        c.globalAlpha = 1 - k;
        c.strokeStyle = '#FFFFFF';
        c.lineWidth = 10;
        c.beginPath(); c.arc(540, card.bottom - 120, 40 + k * 90, 0, TAU); c.stroke();
        c.restore();
      }
    } else {
      const sob = Math.sin((t - T.nope) * 22) * 0.03;
      drawSprite(c, 'royal-sad', P.x, P.y, P.size, { sy: 1 + sob, sx: 1 - sob });
      // Gözyaşı fıskiyesi: iki yana yay çizerek
      const fy = faceY(P.y, P.size) + 30;
      for (let i = 0; i < 14; i++) {
        const k = ((t - T.nope) * 1.8 + i / 14) % 1;
        for (const s of [-1, 1]) {
          const x = P.x + s * (70 + k * 230);
          const y = fy - Math.sin(k * Math.PI) * 120 + k * 200;
          drop(c, x, y, 15, 1 - k, s * k * 1.2);
        }
      }
      // Yağmur bulutu
      const cp = easeOutBack(seg(t, T.nope + 0.2, T.nope + 0.5));
      if (cp > 0) {
        const cx = P.x - 20;
        const cy = faceY(P.y, P.size) - 260;
        c.save();
        c.translate(cx, cy);
        c.scale(cp, cp);
        c.fillStyle = '#8E9BB8';
        for (const [dx, dy, r] of [[-80, 10, 60], [0, -20, 80], [80, 10, 60], [0, 30, 60]]) {
          c.beginPath(); c.arc(dx, dy, r, 0, TAU); c.fill();
        }
        c.restore();
        for (let i = 0; i < 8; i++) {
          const k = (t * 2.5 + i / 8) % 1;
          drop(c, cx - 100 + (i % 4) * 66, cy + 60 + k * 220, 10, cp * (1 - k));
        }
      }
    }

    iceCaption(c, TX.again, 540, 230, seg(t, T.nope - 0.05, T.nope + 0.25), 1, { size: 84, tilt: 0.03 });
    whiteOut(c, 1 - seg(t, T.again[0], T.again[0] + 0.15));
  }

  // ───────────────────────────── 5: seri ─────────────────────────────
  function drawStreak(c, t) {
    const s0 = T.streak[0] + 0.2;
    const u = Math.max(0, (t - s0) / T.dayLength);
    const days = Math.min(T.days, Math.floor(u));
    const f = days >= T.days ? 0.25 : u % 1;
    // Gece ↔ gündüz: f=0 sabah
    const day = 0.5 + 0.5 * Math.cos((f - 0.25) * TAU);
    const top = mix('#0D1830', '#6FD0F2', day);
    const bottom = mix('#22386A', '#4F8CFF', day);
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    // Güneş ve ay yay çizer
    const ang = Math.PI + f * TAU;
    const sx = 540 + Math.cos(ang) * 620;
    const sy = 1300 + Math.sin(ang) * 760;
    c.fillStyle = '#FFD84D';
    c.beginPath(); c.arc(sx, sy, 90, 0, TAU); c.fill();
    const mx = 540 - Math.cos(ang) * 620;
    const my = 1300 - Math.sin(ang) * 760;
    c.fillStyle = '#FFF3C4';
    c.beginPath(); c.arc(mx, my, 70, 0, TAU); c.fill();
    // Kar tepeleri
    c.fillStyle = mix('#5D7BB0', '#FFFFFF', day);
    c.beginPath(); c.ellipse(540, 1980, 1000, 420, 0, 0, TAU); c.fill();

    // Piti: tahtında uyuklayarak bekler, her sabah fırlar.
    const P = { x: 540, y: 1780, size: 520 };
    const morning = days < T.days && f < 0.16 && u >= 1;
    const done = days >= T.days;
    const hop = morning ? Math.sin((f / 0.16) * Math.PI) * 120 : 0;
    const name = done ? 'royal-excited' : morning ? 'royal-surprised' : 'royal-sleepy';
    drawSprite(c, name, P.x, P.y - hop, P.size);

    // Seri sayacı: alev ve sayı
    const n = Math.max(1, Math.min(7, days + 1));
    const pop = u >= 1 ? 1 + 0.25 * Math.max(0, 1 - (f * T.dayLength) / 0.2) : 1;
    const enter = easeOutBack(seg(t, T.streak[0], T.streak[0] + 0.35));
    c.save();
    c.translate(540, 640);
    c.scale(enter * pop * (done ? 1 + 0.04 * Math.sin(t * 10) : 1), enter * pop);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '300px "Apple Color Emoji"';
    c.fillText('🔥', 0, -40);
    c.font = '900 230px Nunito';
    c.lineJoin = 'round';
    c.lineWidth = 34;
    c.strokeStyle = '#1B2A4A';
    c.strokeText(String(n), 0, 80);
    c.fillStyle = '#FFFFFF';
    c.fillText(String(n), 0, 80);
    c.font = '900 86px Nunito';
    c.lineWidth = 18;
    c.strokeText(TX.streak, 0, 250);
    c.fillStyle = '#FFC93C';
    c.fillText(TX.streak, 0, 250);
    c.restore();
    if (done) confettiBurst(c, t, s0 + T.days * T.dayLength, 540, 900, 50, 61, 0.9);

    whiteOut(c, 1 - seg(t, T.streak[0], T.streak[0] + 0.15));
  }

  function mix(a, b, p) {
    const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
    const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
    return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], p))).join(',')})`;
  }

  // ───────────────────────────── 6: kapanış ─────────────────────────────
  const DANCERS = [
    { sprite: 'look-party', x: 150, y: 1585, size: 230 },
    { sprite: 'look-wizard', x: 330, y: 1545, size: 250 },
    { sprite: 'look-star', x: 750, y: 1545, size: 250 },
    { sprite: 'hero', x: 930, y: 1585, size: 230 },
    { sprite: 'look-royal', x: 540, y: 1600, size: 330 },
  ];

  // ───────────────────────────── kare ─────────────────────────────
  function draw(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    const scenes = { wake: drawWake, puzzle: drawPuzzle, wheel: drawWheel, again: drawAgain, streak: drawStreak };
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
