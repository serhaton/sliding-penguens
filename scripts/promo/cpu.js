/**
 * Beşinci Pengolo tanıtım videosu ("Bilgisayara karşı"): her kareyi 1080×1920 tuvale çizen sahne.
 *
 * Sahneler: Pip ringde ısınır, üç kart (Kolay, Orta, Zor) → uykucu rakip tek hamlede yenilir ve
 * suya düşer → ukala rakip kıl payı yenilir → şimşekler içinde güneş gözlüklü final boss →
 * telefonda Zor seviyeye karşı gerçek oyun → Pip kazanır, boss'un gözlüğü düşer → kapanış.
 * Zamanlar timeline-cpu.js'te.
 */
(function () {
  const { T, CLIPS, TEXT } = window.PROMO;
  // Kısa sürüm (timeline-cpu-hook.js): sahne sırası ve ilk karede hazır görüntü (giriş animasyonu yok).
  const ORDER = window.PROMO.ORDER || ['intro', 'easy', 'medium', 'boss', 'play', 'win'];
  const HOOK = !!window.PROMO.HOOK;
  const params = new URLSearchParams(location.search);
  const LANG = params.get('lang') || 'en';
  const TX = TEXT[LANG];
  const {
    W, H, FPS, ASSETS, clamp, lerp, seg, easeOut, easeIn, easeInOut, easeOutBack, pad, rng,
    image, drawSprite, skyIcy, skyNight, snow, lightRings, iceCaption, comicBurst,
  } = window.KIT;

  const cv = document.getElementById('c');
  const ctx = cv.getContext('2d');
  const COLORS = ['#2E86F5', '#FF8A3D', '#FF5470', '#FFB800', '#22C58B', '#8B6CF6'];
  const TAU = Math.PI * 2;
  const INK = '#1B2A4A';

  function whiteOut(c, a, color = '255,255,255') {
    if (a <= 0) return;
    c.fillStyle = `rgba(${color},${clamp(a)})`;
    c.fillRect(0, 0, W, H);
  }

  function confettiBurst(c, t, t0, x, y, count, seed, power = 1) {
    const dt = t - t0;
    if (dt <= 0 || dt > 1.8) return;
    const r = rng(seed);
    c.save();
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (r() - 0.5) * 2.6;
      const v = (900 + r() * 900) * power;
      const px = x + Math.cos(a) * v * dt;
      const py = y + Math.sin(a) * v * dt + 1500 * dt * dt;
      const w = Math.abs(Math.cos(dt * 9 + i));
      c.globalAlpha = 1 - seg(dt, 1.3, 1.8);
      c.fillStyle = COLORS[i % 6];
      c.translate(px, py);
      c.rotate(r() * 6 + dt * (6 + r() * 10));
      c.fillRect(-11, -6 * w - 1, 22, 12 * w + 2);
      c.setTransform(1, 0, 0, 1, 0, 0);
    }
    c.restore();
  }

  function drop(c, x, y, s, alpha = 1, angle = 0) {
    if (alpha <= 0) return;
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

  /** Ter: başın iki yanından süzülen damlalar. */
  function sweat(c, t, x, headY, size, seed = 0) {
    for (let i = 0; i < 2; i++) {
      const d = (t * 1.6 + i * 0.5 + seed) % 1;
      const sd = i ? 1 : -1;
      drop(c, x + sd * size * 0.42, headY + d * size * 0.3, size * 0.035, 1 - d);
    }
  }

  /** Yerde gölge. */
  function shadow(c, x, y, w, a = 0.18) {
    c.fillStyle = `rgba(16,30,64,${a})`;
    c.beginPath(); c.ellipse(x, y, w, w * 0.18, 0, 0, TAU); c.fill();
  }

  /** Buz zemin: ufuk çizgisinden aşağı. */
  function iceFloor(c, y, tint = '#EAF5FD') {
    const g = c.createLinearGradient(0, y, 0, H);
    g.addColorStop(0, '#CFE6F8');
    g.addColorStop(1, tint);
    c.fillStyle = g;
    c.fillRect(0, y, W, H - y);
    c.strokeStyle = 'rgba(120,170,215,0.35)';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(90, y + 260); c.lineTo(230, y + 220); c.lineTo(300, y + 280);
    c.moveTo(690, y + 420); c.lineTo(810, y + 360); c.lineTo(960, y + 390);
    c.stroke();
  }

  /** Düşünce balonu: (x, y) balonun ortası, kuyruğu (tx, ty) yönüne iner. */
  function thought(c, x, y, w, h, tx, ty, p, inner) {
    if (p <= 0) return;
    c.save();
    c.globalAlpha = clamp(p * 1.5);
    for (let i = 0; i < 3; i++) {
      const k = 0.25 + i * 0.25;
      c.fillStyle = '#FFFFFF';
      c.beginPath(); c.arc(lerp(tx, x, k * 0.8), lerp(ty, y + h * 0.45, k), 12 + i * 8, 0, TAU); c.fill();
    }
    const s = easeOutBack(clamp(p));
    c.translate(x, y);
    c.scale(s, s);
    c.shadowColor = 'rgba(16,30,64,0.2)';
    c.shadowBlur = 30;
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      c.ellipse(Math.cos(a) * w * 0.36, Math.sin(a) * h * 0.3, w * 0.2, h * 0.24, 0, 0, TAU);
    }
    c.ellipse(0, 0, w * 0.4, h * 0.36, 0, 0, TAU);
    c.fill();
    c.shadowBlur = 0;
    inner(c);
    c.restore();
  }

  function label(c, text, x, y, size, fill = INK, o = {}) {
    c.save();
    c.font = `900 ${size}px Nunito`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    if (o.stroke) {
      c.lineWidth = o.lw ?? size * 0.22;
      c.strokeStyle = o.stroke;
      c.strokeText(text, x, y);
    }
    c.fillStyle = fill;
    c.fillText(text, x, y);
    c.restore();
  }

  function gear(c, x, y, r, teeth, angle, color) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a0 = (i / (teeth * 2)) * TAU;
      const a1 = ((i + 1) / (teeth * 2)) * TAU;
      const rr = i % 2 ? r : r * 1.22;
      c.arc(0, 0, rr, a0, a1);
    }
    c.closePath();
    c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.arc(0, 0, r * 0.38, 0, TAU); c.fill();
    c.restore();
  }

  /** Boks eldiveni: kırmızı, beyaz bilekli. */
  function glove(c, x, y, r, angle) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.fillStyle = '#E63946';
    c.beginPath(); c.ellipse(0, 0, r, r * 0.86, 0, 0, TAU); c.fill();
    c.fillStyle = '#C42833';
    c.beginPath(); c.ellipse(-r * 0.35, -r * 0.2, r * 0.42, r * 0.34, -0.4, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.45)';
    c.beginPath(); c.ellipse(r * 0.25, -r * 0.4, r * 0.3, r * 0.16, 0.3, 0, TAU); c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.roundRect(-r * 0.55, r * 0.62, r * 1.1, r * 0.5, r * 0.12); c.fill();
    c.restore();
  }

  /** Güneş gözlüğü (düşerken çizilir): w genişlik, crack 0–1 çatlak. */
  function shades(c, x, y, w, angle, crack) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    const lw = w * 0.42;
    const lh = w * 0.3;
    c.fillStyle = '#11131C';
    for (const sd of [-1, 1]) {
      c.beginPath(); c.roundRect(sd * w * 0.27 - lw / 2, -lh / 2, lw, lh, lh * 0.4); c.fill();
    }
    c.fillRect(-w * 0.08, -lh * 0.32, w * 0.16, lh * 0.16);
    c.fillStyle = 'rgba(255,255,255,0.35)';
    for (const sd of [-1, 1]) {
      c.beginPath(); c.ellipse(sd * w * 0.27 - lw * 0.18, -lh * 0.14, lw * 0.14, lh * 0.1, -0.4, 0, TAU); c.fill();
    }
    if (crack > 0) {
      c.strokeStyle = 'rgba(255,255,255,0.9)';
      c.lineWidth = w * 0.018;
      c.lineCap = 'round';
      const k = crack;
      const cx = w * 0.27;
      c.beginPath();
      c.moveTo(cx, 0);
      c.lineTo(cx + lw * 0.3 * k, -lh * 0.4 * k);
      c.moveTo(cx, 0);
      c.lineTo(cx - lw * 0.35 * k, lh * 0.1 * k);
      c.moveTo(cx, 0);
      c.lineTo(cx + lw * 0.1 * k, lh * 0.45 * k);
      c.moveTo(cx, 0);
      c.lineTo(cx - lw * 0.2 * k, -lh * 0.42 * k);
      c.stroke();
    }
    c.restore();
  }

  function lightning(c, x, y, len, seed, alpha) {
    if (alpha <= 0) return;
    const r = rng(seed);
    c.save();
    c.globalAlpha = alpha;
    c.strokeStyle = '#FFF6B0';
    c.shadowColor = '#FFE66D';
    c.shadowBlur = 40;
    c.lineWidth = 14;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(x, y);
    let px = x;
    let py = y;
    for (let i = 0; i < 6; i++) {
      px += (r() - 0.5) * 160;
      py += len / 6;
      c.lineTo(px, py);
    }
    c.stroke();
    c.restore();
  }

  // ───────────────────────────── 1: ring ─────────────────────────────
  function ringBackdrop(c, t) {
    skyNight(c, t);
    // Spot ışığı
    const g = c.createRadialGradient(540, 1500, 50, 540, 1500, 900);
    g.addColorStop(0, 'rgba(255,250,220,0.55)');
    g.addColorStop(1, 'rgba(255,250,220,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    iceFloor(c, 1420);
    // İpler
    const ropes = ['#FF5470', '#FFFFFF', '#2E86F5'];
    ropes.forEach((col, i) => {
      const y = 1300 + i * 70;
      c.strokeStyle = 'rgba(16,30,64,0.25)';
      c.lineWidth = 16;
      c.beginPath(); c.moveTo(0, y + 8); c.quadraticCurveTo(540, y + 38, W, y + 8); c.stroke();
      c.strokeStyle = col;
      c.lineWidth = 14;
      c.beginPath(); c.moveTo(0, y); c.quadraticCurveTo(540, y + 30, W, y); c.stroke();
    });
    // Köşe direkleri
    for (const x of [40, 1040]) {
      c.fillStyle = '#E9EEF6';
      c.beginPath(); c.roundRect(x - 26, 1240, 52, 420, 18); c.fill();
      c.fillStyle = '#FF5470';
      c.beginPath(); c.roundRect(x - 34, 1220, 68, 60, 20); c.fill();
    }
  }

  const CARD_ICONS = ['😴', '🤓', '😎'];
  const CARD_COLORS = ['#22C58B', '#FFB800', '#FF5470'];

  function card(c, i, x, y, p, chosen, t) {
    if (p <= 0) return;
    const w = 270;
    const h = 330;
    const s = easeOutBack(p) * (1 + chosen * 0.18);
    c.save();
    c.translate(x, y - chosen * 40);
    c.rotate((i - 1) * 0.06 * (1 - chosen) + Math.sin(t * 3 + i) * 0.015);
    c.scale(s, s);
    if (chosen > 0) {
      c.save();
      c.globalAlpha = chosen * 0.6;
      c.fillStyle = '#FFF6B0';
      c.shadowColor = '#FFE66D';
      c.shadowBlur = 80;
      c.beginPath(); c.roundRect(-w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 46); c.fill();
      c.restore();
    }
    c.fillStyle = 'rgba(16,30,64,0.3)';
    c.beginPath(); c.roundRect(-w / 2 + 10, -h / 2 + 16, w, h, 38); c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 38); c.fill();
    c.fillStyle = CARD_COLORS[i];
    c.beginPath(); c.roundRect(-w / 2 + 16, -h / 2 + 16, w - 32, h - 120, 28); c.fill();
    c.font = '120px "Apple Color Emoji", "Noto Color Emoji", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(CARD_ICONS[i], 0, -h / 2 + 16 + (h - 120) / 2 + 6);
    let fs = 54;
    c.font = `900 ${fs}px Nunito`;
    while (c.measureText(TX.cards[i]).width > w - 30 && fs > 30) c.font = `900 ${--fs}px Nunito`;
    c.fillStyle = INK;
    c.fillText(TX.cards[i], 0, h / 2 - 54);
    c.restore();
  }

  function drawIntro(c, t) {
    ringBackdrop(c, t);
    const chosen = easeOutBack(seg(t, T.pick, T.pick + 0.3));
    [210, 540, 870].forEach((x, i) => {
      card(c, i, x, 1000, seg(t, 0.55 + i * 0.12, 0.9 + i * 0.12), i === 0 ? chosen : 0, t);
    });
    // Seçilmeyenler solar.
    if (chosen > 0) {
      c.save();
      c.globalAlpha = 0.35 * clamp(chosen);
      c.fillStyle = '#0B1530';
      for (const x of [540, 870]) {
        c.beginPath(); c.roundRect(x - 140, 1000 - 170, 280, 340, 40); c.fill();
      }
      c.restore();
    }

    // Pip zıplayarak ısınır; eldivenler sırayla yumruk atar.
    const size = 560;
    const x = 540;
    const hop = Math.abs(Math.sin(t * 7.5)) * 34;
    const feet = 1860 - hop;
    shadow(c, x, 1866, 170);
    drawSprite(c, `pip-${t > T.pick ? 'excited' : 'proud'}-down`, x, feet, size);
    const jab = (k) => Math.max(0, Math.sin(t * 7.5 + k * Math.PI));
    glove(c, x - 230 - jab(0) * 40, feet - size * 0.38 - jab(0) * 70, 74, -0.3);
    glove(c, x + 230 + jab(1) * 40, feet - size * 0.38 - jab(1) * 70, 74, 0.3);

    snow(c, t, 0.5, 30, 12);
    iceCaption(c, TX.intro, 540, 400, seg(t, 0.2, 0.55), 1, { size: 76 });
    whiteOut(c, seg(t, T.intro[1] - 0.12, T.intro[1]));
  }

  // ───────────────────────────── 2: kolay ─────────────────────────────
  function waterHole(c, x, y, w) {
    c.fillStyle = '#9CCBEE';
    c.beginPath(); c.ellipse(x, y, w * 1.08, w * 0.3, 0, 0, TAU); c.fill();
    const g = c.createLinearGradient(0, y - w * 0.28, 0, y + w * 0.28);
    g.addColorStop(0, '#1E5FA8');
    g.addColorStop(1, '#2E86F5');
    c.fillStyle = g;
    c.beginPath(); c.ellipse(x, y, w, w * 0.26, 0, 0, TAU); c.fill();
  }

  function drawEasy(c, t) {
    skyNight(c, t);
    // Ay
    c.fillStyle = '#FFF3C4';
    c.beginPath(); c.arc(860, 640, 90, 0, TAU); c.fill();
    c.fillStyle = 'rgba(16,24,60,0.9)';
    c.beginPath(); c.arc(895, 615, 80, 0, TAU); c.fill();
    iceFloor(c, 1320, '#DCEAF7');
    const hole = { x: 930, y: 1700, w: 190 };
    waterHole(c, hole.x, hole.y, hole.w);

    // Pip
    const won = t > T.easyWin;
    const pHop = won ? Math.abs(Math.sin((t - T.easyWin) * 9)) * 70 : 0;
    shadow(c, 280, 1612, 150);
    drawSprite(c, `pip-${won ? 'excited' : 'proud'}-right`, 280, 1610 - pHop, 500);

    // Uykucu rakip: nefes alır, kazanınca şaşırır, sonra sendeleyip suya kayar.
    const fall = seg(t, T.splash - 0.4, T.splash);
    const size = 520;
    let x = 740;
    let y = 1610;
    let rot = 0;
    let alpha = 1;
    let mood = 'sleepy';
    if (t > T.easyWin && t < T.easyWin + 0.5) mood = 'surprised';
    else if (t >= T.easyWin + 0.5) mood = 'oops';
    if (fall > 0) {
      x = lerp(740, hole.x, easeIn(fall));
      y = lerp(1610, hole.y + 40, easeIn(fall));
      rot = fall * 1.1;
    }
    const sink = seg(t, T.splash, T.splash + 0.25);
    if (t < T.splash + 0.25) {
      const breath = mood === 'sleepy' ? Math.sin(t * 3) * 0.02 : 0;
      if (fall <= 0) shadow(c, x, 1612, 150);
      c.save();
      if (fall > 0) {
        // Suyun altını gizle: deliğin üst yarısından aşağısı kesilir.
        c.beginPath();
        c.rect(0, 0, W, hole.y + 10 + (1 - sink) * 400);
        c.clip();
      }
      drawSprite(c, `zzz-${mood}-left`, x, y + sink * 300, size, { rot, sx: 1 + breath, sy: 1 - breath, alpha });
      c.restore();
    }
    // Su sıçraması
    const sp = t - T.splash;
    if (sp > 0 && sp < 0.9) {
      const r = rng(5);
      for (let i = 0; i < 16; i++) {
        const a = -Math.PI / 2 + (r() - 0.5) * 2.2;
        const v = 600 + r() * 700;
        const px = hole.x + Math.cos(a) * v * sp;
        const py = hole.y + Math.sin(a) * v * sp + 1800 * sp * sp;
        drop(c, px, py, 16 + r() * 10, 1 - sp / 0.9, a + Math.PI / 2);
      }
      c.strokeStyle = `rgba(255,255,255,${1 - sp / 0.9})`;
      c.lineWidth = 8;
      c.beginPath(); c.ellipse(hole.x, hole.y, hole.w * (0.3 + sp), hole.w * 0.08 * (1 + sp * 2), 0, 0, TAU); c.stroke();
    }

    // Düşünce balonu: "Düşünüyor…" yerine horultu.
    const bp = seg(t, T.easy[0] + 0.2, T.easy[0] + 0.5) * (1 - seg(t, T.easyWin, T.easyWin + 0.15));
    thought(c, 760, 900, 400, 260, 740, 1610 - size * 0.95, bp, (q) => {
      label(q, TX.thinking, 0, -58, 40, '#8A97B0');
      const z = (t * 1.5) % 1;
      label(q, 'Z', -70, 30 - z * 20, 64, '#2E86F5');
      label(q, 'z', 0, 15 - z * 30, 54, '#2E86F5');
      label(q, 'z', 60, 0 - z * 40, 44, '#2E86F5');
    });

    const wp = seg(t, T.easyWin, T.easyWin + 0.18);
    if (wp > 0 && t < T.easyWin + 0.8) {
      c.save();
      c.translate(300, 1000);
      c.scale(0.55, 0.55);
      comicBurst(c, TX.win1, 0, 0, wp, 1 - seg(t, T.easyWin + 0.6, T.easyWin + 0.8));
      c.restore();
    }

    snow(c, t, 0.4, 25, 44);
    iceCaption(c, TX.easy, 540, 400, seg(t, T.easy[0] + 0.25, T.easy[0] + 0.55), 1, { size: 76 });
    whiteOut(c, 1 - seg(t, T.easy[0], T.easy[0] + 0.12));
    whiteOut(c, seg(t, T.easy[1] - 0.12, T.easy[1]));
  }

  // ───────────────────────────── 3: orta ─────────────────────────────
  function chalkboard(c) {
    c.fillStyle = '#8A5A2B';
    c.beginPath(); c.roundRect(70, 640, 940, 560, 26); c.fill();
    c.fillStyle = '#2F5D50';
    c.beginPath(); c.roundRect(96, 666, 888, 508, 16); c.fill();
    c.save();
    c.globalAlpha = 0.75;
    c.font = '800 60px Nunito';
    c.fillStyle = '#F2F6F0';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText('E = mc²', 150, 760);
    c.fillText('2 + 2 = 4', 420, 880);
    c.fillText('π ≈ 3,14', 160, 1000);
    c.fillText('∑ ↑↓←→', 440, 1100);
    c.restore();
    c.fillStyle = '#C9A06A';
    c.fillRect(110, 1180, 860, 20);
  }

  function drawMedium(c, t) {
    skyIcy(c);
    chalkboard(c);
    iceFloor(c, 1300);
    const won = t > T.mediumWin;
    const tense = t > T.medium[0] + 1.0 && !won;

    shadow(c, 280, 1652, 150);
    const pHop = won ? Math.abs(Math.sin((t - T.mediumWin) * 9)) * 60 : 0;
    drawSprite(c, `pip-${won ? 'excited' : tense ? 'surprised' : 'proud'}-right`, 280, 1650 - pHop, 500);
    if (tense) sweat(c, t, 280, 1650 - 500 * 0.8, 500);

    const size = 520;
    shadow(c, 790, 1652, 150);
    const tilt = won ? Math.sin((t - T.mediumWin) * 30) * 0.04 * (1 - seg(t, T.mediumWin, T.mediumWin + 0.6)) : 0;
    drawSprite(c, `nerd-${won ? 'surprised' : 'proud'}-left`, 790, 1650, size, { rot: tilt });

    // Düşünce balonu: dönen dişliler.
    const bp = seg(t, T.medium[0] + 0.25, T.medium[0] + 0.55) * (1 - seg(t, T.mediumWin, T.mediumWin + 0.15));
    const spin = (t - T.medium[0]) * (2 + (t - T.medium[0]) * 1.5);
    thought(c, 770, 500, 420, 280, 790, 1650 - size * 0.95, bp, (q) => {
      label(q, TX.thinking, 0, -78, 40, '#8A97B0');
      gear(q, -60, 30, 54, 9, spin, '#8B6CF6');
      gear(q, 50, 2, 38, 7, -spin * 1.4 + 0.2, '#FFB800');
      gear(q, 66, 82, 26, 6, spin * 2, '#22C58B');
    });

    const wp = seg(t, T.mediumWin, T.mediumWin + 0.18);
    if (wp > 0) {
      c.save();
      c.translate(300, 1020);
      c.scale(0.55, 0.55);
      comicBurst(c, TX.win1, 0, 0, wp, 1);
      c.restore();
    }

    iceCaption(c, TX.medium, 330, 270, seg(t, T.medium[0] + 0.25, T.medium[0] + 0.55), 1, { size: 72, tilt: -0.02 });
    whiteOut(c, 1 - seg(t, T.medium[0], T.medium[0] + 0.12));
    whiteOut(c, seg(t, T.medium[1] - 0.1, T.medium[1]), '10,14,30');
  }

  // ───────────────────────────── 4: final boss ─────────────────────────────
  function stormSky(c, t) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0A0D1C');
    g.addColorStop(0.6, '#1D1638');
    g.addColorStop(1, '#3A1E3E');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    // Bulutlar
    c.fillStyle = 'rgba(60,55,95,0.8)';
    const r = rng(31);
    for (let i = 0; i < 9; i++) {
      const x = ((r() * 1400 + t * (30 + r() * 30)) % 1500) - 200;
      const y = 120 + r() * 380;
      c.beginPath(); c.ellipse(x, y, 230 + r() * 120, 70 + r() * 30, 0, 0, TAU); c.fill();
    }
    // Zemin: koyu buz, kırmızı yansıma
    const f = c.createLinearGradient(0, 1380, 0, H);
    f.addColorStop(0, '#3B2C55');
    f.addColorStop(1, '#1C1530');
    c.fillStyle = f;
    c.fillRect(0, 1380, W, H - 1380);
    const glow = c.createRadialGradient(760, 1720, 40, 760, 1720, 520);
    glow.addColorStop(0, 'rgba(255,84,112,0.45)');
    glow.addColorStop(1, 'rgba(255,84,112,0)');
    c.fillStyle = glow;
    c.fillRect(0, 1200, W, H - 1200);
  }

  function flashAt(t, at) {
    const d = t - at;
    if (d < 0 || d > 0.5) return 0;
    return d < 0.06 ? 1 : d < 0.12 ? 0.2 : d < 0.18 ? 0.8 : Math.max(0, 0.6 - d) * 1.2;
  }

  function drawBoss(c, t) {
    stormSky(c, t);
    const fl = Math.max(flashAt(t, T.thunder), flashAt(t, T.calc - 0.05) * 0.6);
    lightning(c, 250, 0, 900, 3, fl);
    lightning(c, 860, 0, 700, 8, flashAt(t, T.thunder + 0.1));

    // Boss ağır adımlarla gelir.
    const walk = seg(t, T.boss[0] + 0.25, T.boss[0] + 0.95);
    const size = 760;
    const x = lerp(1400, 700, easeOut(walk));
    const step = walk < 1 ? Math.abs(Math.sin(walk * Math.PI * 3)) * 30 : 0;
    const feet = 1800 - step;
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.beginPath(); c.ellipse(x, 1806, 220, 40, 0, 0, TAU); c.fill();
    drawSprite(c, 'boss-proud-left', x, feet, size);
    // Gözlükte parıltı
    const glint = seg(t, T.calc - 0.3, T.calc) * (1 - seg(t, T.calc + 0.2, T.calc + 0.5));
    if (glint > 0) {
      c.save();
      c.translate(x - size * 0.2, feet - size * 0.62);
      c.rotate(t * 4);
      c.globalAlpha = glint;
      c.fillStyle = '#FFFFFF';
      c.shadowColor = '#FFFFFF';
      c.shadowBlur = 30;
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        const rr = i % 2 ? 14 : 70;
        c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      c.closePath();
      c.fill();
      c.restore();
    }

    // Pip köşede titrer.
    const shake = Math.sin(t * 60) * 6;
    drawSprite(c, 'pip-surprised-right', 190 + shake, 1880, 400);
    sweat(c, t, 190, 1880 - 400 * 0.8, 400, 0.3);

    // "HESAPLANDI." balonu
    const cp = seg(t, T.calc, T.calc + 0.15);
    if (cp > 0) {
      c.save();
      const s = easeOutBack(cp);
      c.translate(560, 820);
      c.scale(s, s);
      c.rotate(-0.04);
      c.fillStyle = '#0E1020';
      c.strokeStyle = '#FF5470';
      c.lineWidth = 10;
      c.beginPath(); c.roundRect(-330, -80, 660, 160, 30); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(120, 80); c.lineTo(190, 160); c.lineTo(200, 80); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#0E1020';
      c.fillRect(110, 70, 100, 14);
      let fs = 88;
      c.font = `900 ${fs}px Nunito`;
      while (c.measureText(TX.calc).width > 600 && fs > 40) c.font = `900 ${--fs}px Nunito`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#FF5470';
      c.shadowColor = '#FF5470';
      c.shadowBlur = 24;
      c.fillText(TX.calc, 0, 4);
      c.restore();
    }

    iceCaption(c, TX.hard, 540, 380, seg(t, T.boss[0] + 0.5, T.boss[0] + 0.8), 1, { size: 76 });
    whiteOut(c, fl * 0.55);
    whiteOut(c, 1 - seg(t, T.boss[0], T.boss[0] + 0.15), '10,14,30');
    whiteOut(c, seg(t, T.boss[1] - 0.12, T.boss[1]));
  }

  // ───────────────────────────── 5: telefonda gerçek oyun ─────────────────────────────
  function clipImage(clip, t) {
    const frame = Math.max(1, Math.floor((t - clip.start + clip.from) * FPS) + 1);
    return image(`${ASSETS}/clips/${LANG}/${clip.name}/${pad(frame, 4)}.jpg`);
  }

  function phone(c, clip, t, cx, cy, w) {
    const im = clipImage(clip, Math.min(t, clip.end - 0.01));
    const ratio = im.naturalWidth ? im.naturalHeight / im.naturalWidth : 1.78;
    const h = w * ratio;
    const p = HOOK ? 1 : easeOutBack(seg(t, clip.start, clip.start + 0.45));
    const s = lerp(1.4, 1, p);
    const bez = 24;
    c.save();
    c.translate(cx, cy);
    c.rotate((1 - p) * 0.15 - 0.015);
    c.scale(s, s);
    c.fillStyle = 'rgba(10,8,30,0.45)';
    c.beginPath(); c.roundRect(-w / 2 - bez + 22, -h / 2 - bez + 34, w + bez * 2, h + bez * 2, 76); c.fill();
    c.fillStyle = INK;
    c.beginPath(); c.roundRect(-w / 2 - bez, -h / 2 - bez, w + bez * 2, h + bez * 2, 76); c.fill();
    c.save();
    c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 54); c.clip();
    c.fillStyle = '#E4F1FB';
    c.fillRect(-w / 2, -h / 2, w, h);
    if (im.complete && im.naturalWidth) c.drawImage(im, -w / 2, -h / 2, w, h);
    c.restore();
    c.restore();
  }

  function drawPlay(c, t) {
    stormSky(c, t + 3);
    const clip = CLIPS.find((k) => k.name === 'cpu');
    phone(c, clip, t, 540, 1010, 620);

    // Boss sağ üstten bakar, Pip sol alttan terler.
    const peek = HOOK ? 1 : easeOutBack(seg(t, T.play[0] + 0.3, T.play[0] + 0.7));
    drawSprite(c, 'boss-proud-left', 900 + (1 - peek) * 500, 470, 460);
    const bob = Math.sin(t * 8) * 8;
    drawSprite(c, 'pip-surprised-right', 190 - (1 - peek) * 500, 1990 + bob, 520);
    sweat(c, t, 190, 1990 - 520 * 0.8, 520, 0.6);

    // Kısa sürümde yazı ilk karede tam görünür; sahne beyazdan açılmaz.
    const cap = HOOK ? 1 : seg(t, T.play[0] + 0.35, T.play[0] + 0.65);
    iceCaption(c, TX.play, HOOK ? 370 : 380, 250, cap, 1, { size: HOOK ? 72 : 68, tilt: -0.02 });
    if (!HOOK) whiteOut(c, 1 - seg(t, T.play[0], T.play[0] + 0.12));
    whiteOut(c, seg(t, T.play[1] - 0.12, T.play[1]));
  }

  // ───────────────────────────── 6: zafer ─────────────────────────────
  function drawWin(c, t) {
    const w0 = T.win[0];
    skyIcy(c);
    lightRings(c, 540, 900, 560);
    iceFloor(c, 1360);

    // Arkada alkışlayanlar: uykucu (uyanmış, ıslak) ve ukala.
    const clap = (k) => Math.abs(Math.sin(t * 10 + k)) * 26;
    drawSprite(c, 'zzz-happy-left', 150, 1430 - clap(0), 330, { flip: true });
    drop(c, 150 + 40, 1430 - 330 * 0.9 + ((t * 1.4) % 1) * 200, 12, 1 - ((t * 1.4) % 1));
    drawSprite(c, 'nerd-happy-left', 950, 1430 - clap(1), 330);

    // Pip sevinir.
    const hop = Math.abs(Math.sin((t - w0) * 8)) * 90;
    shadow(c, 320, 1792, 170);
    drawSprite(c, 'pip-excited-right', 320, 1790 - hop, 560);

    // Boss: gözlüğü çatlar ve düşer, yüzü asılır.
    const size = 560;
    const bx = 780;
    const by = 1790;
    const crack = seg(t, w0 + 0.25, w0 + 0.4);
    const fall = seg(t, w0 + 0.65, w0 + 1.15);
    shadow(c, bx, 1792, 170);
    if (fall <= 0) {
      drawSprite(c, `boss-${crack > 0 ? 'surprised' : 'proud'}-left`, bx, by, size);
      if (crack > 0) shades(c, bx - size * 0.05, by - size * 0.63, size * 0.62, 0, crack);
    } else {
      const sob = Math.sin((t - w0) * 22) * 0.025;
      drawSprite(c, 'boss-bare-sad-left', bx, by, size, { sx: 1 - sob, sy: 1 + sob });
      shades(c, bx - size * 0.05 - fall * 60, lerp(by - size * 0.63, by + 10, easeIn(fall)), size * 0.62,
        -fall * 0.6, 1);
    }

    confettiBurst(c, t, w0 + 0.1, 320, 1200, 60, 41, 1.0);
    confettiBurst(c, t, w0 + 0.3, 760, 1250, 40, 17, 0.9);

    const bp = seg(t, w0, w0 + 0.18);
    c.save();
    c.translate(540, 930);
    c.scale(0.8, 0.8);
    comicBurst(c, TX.winBurst, 0, 0, bp, 1);
    c.restore();

    iceCaption(c, TX.win, 540, 360, seg(t, w0 + 0.4, w0 + 0.7), 1, { size: 64 });
    whiteOut(c, 1 - seg(t, w0, w0 + 0.12));
  }

  // ───────────────────────────── 7: kapanış ─────────────────────────────
  const DANCERS = [
    { sprite: 'zzz', x: 150, y: 1585, size: 230 },
    { sprite: 'pip', x: 340, y: 1560, size: 290 },
    { sprite: 'boss', x: 740, y: 1560, size: 290 },
    { sprite: 'nerd', x: 930, y: 1585, size: 230 },
  ];

  function draw(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    const scenes = { intro: drawIntro, easy: drawEasy, medium: drawMedium, boss: drawBoss, play: drawPlay, win: drawWin };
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
