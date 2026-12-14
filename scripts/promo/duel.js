/**
 * Dördüncü Pengolo tanıtım videosu ("Buzul düellosu"): her kareyi 1080×1920 tuvale çizen sahne.
 *
 * Sahneler: gün batımında karşı karşıya iki kovboy penguen, aralarından kartopu yuvarlanır →
 * göz göze, saat tıkırdar, "DRAW!" → masada tek telefon, gerçek yüz yüze düello →
 * skor tabelası 3–1, kaybeden rövanş ister → kapanış kartı. Zamanlar timeline-duel.js'te.
 */
(function () {
  const { T, CLIPS, TEXT } = window.PROMO;
  const params = new URLSearchParams(location.search);
  const LANG = params.get('lang') || 'en';
  const TX = TEXT[LANG];
  // Kısa sürüm (timeline-duel-hook.js): sahne sırası ve ilk karede hazır görüntü (giriş animasyonu yok).
  const ORDER = window.PROMO.ORDER || ['standoff', 'stare', 'play', 'score'];
  const HOOK = !!window.PROMO.HOOK;
  const {
    W, H, FPS, ASSETS, clamp, lerp, seg, easeOut, easeIn, easeInOut, easeOutBack, pad, rng,
    image, drawSprite, snow, iceCaption, comicBurst,
  } = window.KIT;

  const cv = document.getElementById('c');
  const ctx = cv.getContext('2d');
  const COLORS = ['#2E86F5', '#FF8A3D', '#FF5470', '#FFB800', '#22C58B', '#8B6CF6'];
  const TAU = Math.PI * 2;
  const TEAM = ['#2E86F5', '#FF8A3D'];
  /** Şapkalar: Pip'inki kahverengi (iyi adam), Tango'nunki siyah (kötü adam). */
  const HAT = [
    { body: '#A0612B', dark: '#7A4519', band: '#2E86F5' },
    { body: '#2B2B36', dark: '#16161E', band: '#FF8A3D' },
  ];

  function whiteOut(c, a) {
    if (a <= 0) return;
    c.fillStyle = `rgba(255,255,255,${clamp(a)})`;
    c.fillRect(0, 0, W, H);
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

  /**
   * Kovboy şapkası: (x, y) kenarın ortası, w kenar genişliği. Kenar iki yana kalkık,
   * tepesi ortadan çökük.
   */
  function cowboyHat(c, x, y, w, who, tilt = 0) {
    const { body, dark, band } = HAT[who];
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    const h = w * 0.42;
    // Taç
    c.fillStyle = body;
    c.beginPath();
    c.moveTo(-w * 0.27, 0);
    c.quadraticCurveTo(-w * 0.31, -h * 0.9, -w * 0.18, -h);
    c.quadraticCurveTo(0, -h * 0.72, w * 0.18, -h);
    c.quadraticCurveTo(w * 0.31, -h * 0.9, w * 0.27, 0);
    c.closePath();
    c.fill();
    // Tepe çukuru gölgesi
    c.strokeStyle = dark;
    c.lineWidth = w * 0.025;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, -h * 0.78);
    c.lineTo(0, -h * 0.45);
    c.stroke();
    // Bant
    c.fillStyle = band;
    c.beginPath();
    c.moveTo(-w * 0.28, -h * 0.08);
    c.lineTo(w * 0.28, -h * 0.08);
    c.lineTo(w * 0.29, -h * 0.26);
    c.lineTo(-w * 0.29, -h * 0.26);
    c.closePath();
    c.fill();
    // Kenar: iki yana kalkık
    c.fillStyle = dark;
    c.beginPath();
    c.moveTo(-w * 0.5, -h * 0.32);
    c.quadraticCurveTo(-w * 0.42, h * 0.16, 0, h * 0.12);
    c.quadraticCurveTo(w * 0.42, h * 0.16, w * 0.5, -h * 0.32);
    c.quadraticCurveTo(w * 0.36, -h * 0.02, 0, -h * 0.04);
    c.quadraticCurveTo(-w * 0.36, -h * 0.02, -w * 0.5, -h * 0.32);
    c.closePath();
    c.fill();
    c.fillStyle = body;
    c.beginPath();
    c.moveTo(-w * 0.47, -h * 0.28);
    c.quadraticCurveTo(-w * 0.4, h * 0.06, 0, h * 0.03);
    c.quadraticCurveTo(w * 0.4, h * 0.06, w * 0.47, -h * 0.28);
    c.quadraticCurveTo(w * 0.34, -h * 0.06, 0, -h * 0.08);
    c.quadraticCurveTo(-w * 0.34, -h * 0.06, -w * 0.47, -h * 0.28);
    c.closePath();
    c.fill();
    c.restore();
  }

  /**
   * Şapkalı penguen. who: 0 Pip, 1 Tango. dir: down | right | left.
   * Şapka başın üstüne oturur (kalıpta baş, kutunun üstünden ~%8 aşağıda başlar).
   */
  function cowboy(c, who, mood, dir, x, y, size, o = {}) {
    const name = `${who ? 'tango' : 'pip'}-${mood}-${dir}`;
    c.save();
    c.translate(x, y);
    if (o.rot) c.rotate(o.rot);
    c.scale(o.sx ?? 1, o.sy ?? 1);
    drawSprite(c, name, 0, 0, size, { alpha: o.alpha });
    const shift = dir === 'right' ? 0.035 : dir === 'left' ? -0.035 : 0;
    if (!o.noHat) cowboyHat(c, size * shift, -size * 0.83, size * 0.8, who, (o.hatTilt ?? 0) - shift * 2);
    c.restore();
  }

  // ───────────────────────────── 1: karşılaşma ─────────────────────────────
  function sunset(c, t) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#3B2A6B');
    g.addColorStop(0.35, '#C8508A');
    g.addColorStop(0.62, '#FF8A3D');
    g.addColorStop(0.78, '#FFC56B');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    // Güneş: ufkun üstünde, yavaşça batar.
    c.save();
    c.globalAlpha = 0.95;
    c.fillStyle = '#FFE3A1';
    c.beginPath(); c.arc(540, 1240 + t * 12, 260, 0, TAU); c.fill();
    c.globalAlpha = 0.25;
    c.beginPath(); c.arc(540, 1240 + t * 12, 340, 0, TAU); c.fill();
    c.restore();
    // Uzakta buz tepeleri (mesa gibi)
    c.fillStyle = '#7A5AA8';
    c.beginPath();
    c.moveTo(0, 1330);
    c.lineTo(80, 1250); c.lineTo(250, 1250); c.lineTo(300, 1330);
    c.lineTo(760, 1330); c.lineTo(810, 1220); c.lineTo(1000, 1220); c.lineTo(1080, 1300);
    c.lineTo(1080, 1400); c.lineTo(0, 1400);
    c.closePath();
    c.fill();
    // Zemin: gün batımı ışığında buz
    const ground = c.createLinearGradient(0, 1330, 0, H);
    ground.addColorStop(0, '#F7C8D8');
    ground.addColorStop(1, '#E9F2FF');
    c.fillStyle = ground;
    c.fillRect(0, 1330, W, H - 1330);
    // Buz çatlakları
    c.strokeStyle = 'rgba(160,140,200,0.35)';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(120, 1700); c.lineTo(260, 1660); c.lineTo(330, 1720);
    c.moveTo(700, 1820); c.lineTo(820, 1760); c.lineTo(980, 1790);
    c.stroke();
  }

  function windLines(c, t, alpha) {
    c.save();
    c.strokeStyle = '#FFFFFF';
    c.lineCap = 'round';
    c.lineWidth = 6;
    const r = rng(9);
    for (let i = 0; i < 7; i++) {
      const y = 950 + r() * 700;
      const speed = 700 + r() * 500;
      const x = ((r() * W + t * speed) % (W + 600)) - 300;
      c.globalAlpha = alpha * (0.3 + 0.4 * r());
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 90, y - 18, x + 180 + r() * 80, y);
      c.stroke();
    }
    c.restore();
  }

  function snowball(c, x, y, rad, spin) {
    c.save();
    c.translate(x, y);
    c.fillStyle = 'rgba(80,60,120,0.18)';
    c.beginPath(); c.ellipse(0, rad * 0.95, rad * 0.9, rad * 0.2, 0, 0, TAU); c.fill();
    c.rotate(spin);
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.arc(0, 0, rad, 0, TAU); c.fill();
    c.fillStyle = '#DCEBFA';
    for (const [dx, dy, r] of [[0.35, 0.2, 0.28], [-0.4, -0.25, 0.22], [0.05, -0.5, 0.18], [-0.2, 0.45, 0.16]]) {
      c.beginPath(); c.arc(dx * rad, dy * rad, r * rad, 0, TAU); c.fill();
    }
    c.restore();
  }

  function drawStandoff(c, t) {
    // Kamera yavaşça yaklaşır.
    const zoom = 1 + 0.06 * seg(t, T.standoff[0], T.standoff[1]);
    c.save();
    c.translate(540, 1500);
    c.scale(zoom, zoom);
    c.translate(-540, -1500);
    sunset(c, t);
    windLines(c, t, 1);

    // Uzun gölgeler
    c.fillStyle = 'rgba(80,50,110,0.22)';
    c.beginPath(); c.ellipse(260, 1560, 200, 30, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(820, 1560, 200, 30, 0, 0, TAU); c.fill();

    // Kartopu: soldan sağa, sekerek
    const rp = seg(t, T.roll[0], T.roll[1]);
    if (rp > 0 && rp < 1) {
      const x = lerp(-120, W + 120, rp);
      const bounce = Math.abs(Math.sin(rp * Math.PI * 5)) * 70;
      snowball(c, x, 1590 - bounce, 62, rp * 18);
      // Arkasında kar tozu
      for (let i = 1; i < 5; i++) {
        c.fillStyle = `rgba(255,255,255,${0.35 - i * 0.07})`;
        c.beginPath(); c.arc(x - i * 60, 1630 - i * 4, 26 - i * 4, 0, TAU); c.fill();
      }
    }

    // İki kovboy: kanatlar beklemede, hafifçe sallanır.
    const sway = Math.sin(t * 2.2) * 0.02;
    cowboy(c, 0, 'proud', 'right', 255, 1600, 620, { rot: sway });
    cowboy(c, 1, 'proud', 'left', 825, 1600, 620, { rot: -sway, hatTilt: 0.06 });
    c.restore();

    snow(c, t, 0.35, 25, 31);
    iceCaption(c, TX.standoff, 540, 420, seg(t, 0.45, 0.8), 1, { size: 76 });
    whiteOut(c, seg(t, T.standoff[1] - 0.12, T.standoff[1]));
  }

  // ───────────────────────────── 2: göz göze ─────────────────────────────
  /** Yakın çekim şeridi: penguenin yüzü kadraja dolar. */
  function closeUp(c, who, top, h, t) {
    c.save();
    c.beginPath(); c.rect(0, top, W, h); c.clip();
    const g = c.createLinearGradient(0, top, 0, top + h);
    g.addColorStop(0, who ? '#C8508A' : '#FF8A3D');
    g.addColorStop(1, who ? '#3B2A6B' : '#FFC56B');
    c.fillStyle = g;
    c.fillRect(0, top, W, h);
    // Hız çizgileri
    c.save();
    c.globalAlpha = 0.18;
    c.strokeStyle = '#FFFFFF';
    c.lineWidth = 10;
    const r = rng(who ? 4 : 8);
    for (let i = 0; i < 14; i++) {
      const y = top + r() * h;
      c.beginPath(); c.moveTo(0, y); c.lineTo(W, y + (r() - 0.5) * 40); c.stroke();
    }
    c.restore();
    // Yavaş yaklaşma; yüz şeridin ortasında
    const k = seg(t, T.stare[0], T.draw);
    const size = 1000 + k * 120;
    const x = who ? 600 : 480;
    // Şapkanın tepesi şeridin üstünden ~40 px aşağıda kalır.
    const y = top + 40 + size * 1.17;
    const dir = who ? 'left' : 'right';
    cowboy(c, who, 'proud', dir, x, y, size, { hatTilt: who ? 0.05 : -0.03 });
    // Ter damlası
    const d = (t * 1.3 + who * 0.4) % 1;
    drop(c, x + (who ? -230 : 230), top + h * 0.35 + d * 160, 22, 1 - d);
    c.restore();
  }

  function drawStare(c, t) {
    const shake = t > T.draw ? Math.max(0, 1 - (t - T.draw) / 0.3) : 0;
    c.save();
    c.translate(Math.sin(t * 90) * 18 * shake, Math.cos(t * 70) * 14 * shake);
    // Şeritler çapraz kayarak girer.
    const a = easeOut(seg(t, T.stare[0], T.stare[0] + 0.3));
    c.save();
    c.translate((1 - a) * W, 0);
    closeUp(c, 1, 0, 960, t);
    c.restore();
    c.save();
    c.translate(-(1 - a) * W, 0);
    closeUp(c, 0, 960, 960, t);
    c.restore();
    // Ayırıcı
    c.fillStyle = '#1B2A4A';
    c.fillRect(0, 950, W, 20);
    c.restore();

    // Saat: tıkır tıkır
    const cp = easeOutBack(seg(t, T.stare[0] + 0.2, T.stare[0] + 0.45));
    if (cp > 0 && t < T.draw) {
      c.save();
      c.translate(540, 960);
      c.scale(cp, cp);
      c.fillStyle = '#FFFFFF';
      c.beginPath(); c.arc(0, 0, 110, 0, TAU); c.fill();
      c.lineWidth = 14; c.strokeStyle = '#1B2A4A'; c.stroke();
      c.lineCap = 'round';
      c.lineWidth = 12;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -70); c.stroke();
      const tick = Math.floor((t - T.stare[0]) * 2);
      const ang = -Math.PI / 2 + ((tick - 4) / 12) * TAU;
      c.lineWidth = 8;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(ang) * 85, Math.sin(ang) * 85); c.stroke();
      c.fillStyle = '#FF5470';
      c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.fill();
      c.restore();
    }

    const bp = seg(t, T.draw, T.draw + 0.18);
    if (bp > 0) comicBurst(c, TX.draw, 540, 960, bp, 1);
    whiteOut(c, 1 - seg(t, T.stare[0], T.stare[0] + 0.12));
    whiteOut(c, seg(t, T.stare[1] - 0.12, T.stare[1]));
  }

  // ───────────────────────────── 3: tek telefon ─────────────────────────────
  function table(c) {
    c.fillStyle = '#B9733A';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) {
      const x = i * 135;
      c.fillStyle = i % 2 ? '#B06A33' : '#C07C40';
      c.fillRect(x, 0, 135, H);
      c.fillStyle = 'rgba(70,35,10,0.35)';
      c.fillRect(x, 0, 5, H);
      const r = rng(i + 2);
      c.strokeStyle = 'rgba(90,45,15,0.25)';
      c.lineWidth = 3;
      for (let k = 0; k < 5; k++) {
        const y = r() * H;
        c.beginPath();
        c.moveTo(x + 15, y);
        c.bezierCurveTo(x + 50, y + 40, x + 90, y - 40, x + 125, y + 10);
        c.stroke();
      }
    }
    const v = c.createRadialGradient(540, 960, 400, 540, 960, 1300);
    v.addColorStop(0, 'rgba(255,220,150,0.15)');
    v.addColorStop(1, 'rgba(40,15,0,0.55)');
    c.fillStyle = v;
    c.fillRect(0, 0, W, H);
  }

  function clipImage(clip, t) {
    const frame = Math.max(1, Math.floor((t - clip.start + clip.from) * FPS) + 1);
    return image(`${ASSETS}/clips/${LANG}/${clip.name}/${pad(frame, 4)}.jpg`);
  }

  /** Telefon: koyu çerçeve, içinde oyun kaydı; masaya düşerek gelir. */
  function phone(c, clip, t, cx, cy, w) {
    const im = clipImage(clip, Math.min(t, clip.end - 0.01));
    const ratio = im.naturalWidth ? im.naturalHeight / im.naturalWidth : 1.78;
    const h = w * ratio;
    const p = HOOK ? 1 : easeOutBack(seg(t, clip.start, clip.start + 0.45));
    const s = lerp(1.5, 1, p);
    const bez = 26;
    c.save();
    c.translate(cx, cy);
    c.rotate((1 - p) * -0.2 + 0.02);
    c.scale(s, s);
    c.fillStyle = 'rgba(30,12,0,0.45)';
    c.beginPath(); c.roundRect(-w / 2 - bez + 24, -h / 2 - bez + 36, w + bez * 2, h + bez * 2, 80); c.fill();
    c.fillStyle = '#1B2A4A';
    c.beginPath(); c.roundRect(-w / 2 - bez, -h / 2 - bez, w + bez * 2, h + bez * 2, 80); c.fill();
    c.save();
    c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 56); c.clip();
    c.fillStyle = '#E4F1FB';
    c.fillRect(-w / 2, -h / 2, w, h);
    if (im.complete && im.naturalWidth) c.drawImage(im, -w / 2, -h / 2, w, h);
    c.restore();
    c.restore();
    return { top: cy - h / 2, bottom: cy + h / 2, h };
  }

  function drawPlay(c, t) {
    const clip = CLIPS.find((k) => k.name === 'duel');
    table(c);
    phone(c, clip, t, 540, 1000, 640);

    // Tango karşıdan (ters), Pip bu taraftan bakar; hamlelerde heyecanlanırlar.
    const peek = HOOK ? 1 : easeOutBack(seg(t, T.play[0] + 0.3, T.play[0] + 0.7));
    const bob = Math.sin(t * 7) * 10;
    const tangoMood = Math.floor((t - T.play[0]) / 1.3) % 2 ? 'surprised' : 'proud';
    const pipMood = Math.floor((t - T.play[0]) / 1.3) % 2 ? 'proud' : 'surprised';
    c.save();
    c.translate(170, -60 - (1 - peek) * 500 + bob);
    c.rotate(Math.PI);
    cowboy(c, 1, tangoMood, 'down', 0, 0, 470, { hatTilt: 0.08 });
    c.restore();
    cowboy(c, 0, pipMood, 'down', 930, 1990 + (1 - peek) * 500 - bob, 470, { hatTilt: -0.05 });

    // Telefonun üstteki boş kısmına (tahtanın üstü) oturur; tepe Tango'ya kalır.
    // Kısa sürümde meydan okuyan yazı ilk karede tam görünür; ikinci yazı ve beyazdan açılış yok.
    const cap = HOOK ? 1 : seg(t, T.play[0] + 0.35, T.play[0] + 0.65);
    // Kısa sürümde yazı telefonun üstündeki boş ahşaba (sağ üst) çıkar; tahtayı örtmez.
    if (HOOK) iceCaption(c, TX.phone, 660, 215, cap, 1, { size: 64, tilt: 0.02 });
    else iceCaption(c, TX.phone, 560, 640, cap, 1, { size: 60 });
    if (TX.block) iceCaption(c, TX.block, 520, 1720, seg(t, T.block, T.block + 0.3), 1, { size: 64, tilt: 0.02 });
    if (!HOOK) whiteOut(c, 1 - seg(t, T.play[0], T.play[0] + 0.12));
    whiteOut(c, seg(t, T.play[1] - 0.12, T.play[1]));
  }

  // ───────────────────────────── 4: skor tabelası ─────────────────────────────
  function scoreAt(t) {
    const s = [0, 0];
    T.points.forEach((at, i) => { if (t >= at) s[T.scorers[i]] += 1; });
    return s;
  }

  function woodSign(c, x, y, w, h) {
    // Direkler
    c.fillStyle = '#6E3B14';
    c.fillRect(x - w * 0.36, y, 34, 900);
    c.fillRect(x + w * 0.36 - 34, y, 34, 900);
    c.fillStyle = 'rgba(40,15,0,0.35)';
    c.beginPath(); c.roundRect(x - w / 2 + 14, y - h / 2 + 22, w, h, 26); c.fill();
    c.fillStyle = '#A8622A';
    c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 26); c.fill();
    for (let i = 1; i < 4; i++) {
      c.fillStyle = 'rgba(70,35,10,0.35)';
      c.fillRect(x - w / 2 + 10, y - h / 2 + (h / 4) * i - 3, w - 20, 6);
    }
    c.lineWidth = 12;
    c.strokeStyle = '#6E3B14';
    c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 26); c.stroke();
    // Çiviler
    c.fillStyle = '#3A2410';
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      c.beginPath(); c.arc(x + dx * (w / 2 - 34), y + dy * (h / 2 - 34), 10, 0, TAU); c.fill();
    }
  }

  function drawScore(c, t) {
    sunset(c, t + 2);
    windLines(c, t, 0.6);
    const enter = easeOutBack(seg(t, T.score[0], T.score[0] + 0.45));
    const sign = { x: 540, y: 820, w: 900, h: 460 };
    c.save();
    c.translate(0, (1 - enter) * -900);
    woodSign(c, sign.x, sign.y, sign.w, sign.h);
    const s = scoreAt(t);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    // İsimler
    c.font = '900 64px Nunito';
    TX.names.forEach((n, i) => {
      const x = sign.x + (i ? 1 : -1) * 220;
      c.lineWidth = 14; c.strokeStyle = '#3A2410'; c.strokeText(n, x, sign.y - 140);
      c.fillStyle = '#FFE3A1'; c.fillText(n, x, sign.y - 140);
    });
    c.font = '900 70px Nunito';
    c.fillStyle = '#FFE3A1';
    c.fillText('vs', sign.x, sign.y - 140);
    // Sayılar: değişince zıplar.
    [0, 1].forEach((i) => {
      const last = T.points.filter((at, k) => T.scorers[k] === i && t >= at).pop();
      const pop = last ? 1 + 0.45 * Math.max(0, 1 - (t - last) / 0.25) : 1;
      const x = sign.x + (i ? 1 : -1) * 220;
      c.save();
      c.translate(x, sign.y + 50);
      c.scale(pop, pop);
      c.font = '900 230px Nunito';
      c.lineWidth = 30; c.strokeStyle = '#1B2A4A'; c.strokeText(String(s[i]), 0, 0);
      c.fillStyle = TEAM[i]; c.fillText(String(s[i]), 0, 0);
      c.restore();
    });
    c.font = '900 160px Nunito';
    c.lineWidth = 24; c.strokeStyle = '#1B2A4A'; c.strokeText('–', sign.x, sign.y + 40);
    c.fillStyle = '#FFFFFF'; c.fillText('–', sign.x, sign.y + 40);
    c.restore();

    // Penguenler: sayı alan zıplar; sonunda Pip sevinir, Tango ağlar.
    const final = T.points[3];
    const hopOf = (i) => {
      let hop = 0;
      T.points.forEach((at, k) => {
        if (T.scorers[k] !== i) return;
        const d = t - at;
        if (d > 0 && d < 0.4) hop = Math.max(hop, Math.sin((d / 0.4) * Math.PI) * 120);
      });
      if (i === 0 && t > final) hop = Math.abs(Math.sin((t - final) * 8)) * 90;
      return hop;
    };
    const pIn = easeOutBack(seg(t, T.score[0] + 0.15, T.score[0] + 0.5));
    const pipMood = t > final ? 'excited' : t > T.points[1] && t < T.points[2] ? 'surprised' : 'proud';
    cowboy(c, 0, pipMood, 'right', 270 - (1 - pIn) * 500, 1760 - hopOf(0), 480, { hatTilt: t > final ? -0.15 : 0 });
    if (t < final) {
      const mood = t > T.points[0] && t < T.points[1] ? 'surprised' : 'proud';
      cowboy(c, 1, mood, 'left', 810 + (1 - pIn) * 500, 1760 - hopOf(1), 480);
    } else {
      // Şapkası düşer, ağlar.
      const sob = Math.sin((t - final) * 22) * 0.03;
      const hp = seg(t, final, final + 0.5);
      cowboy(c, 1, 'sad', 'left', 810, 1760, 480, { noHat: true, sx: 1 - sob, sy: 1 + sob });
      cowboyHat(c, 810 - hp * 70, lerp(1760 - 480 * 0.83, 1790, easeIn(hp)), 384, 1, -hp * 0.35);
      const fy = 1760 - 480 * 0.62;
      for (let i = 0; i < 10; i++) {
        const k = ((t - final) * 1.8 + i / 10) % 1;
        for (const sd of [-1, 1]) {
          drop(c, 810 + sd * (60 + k * 180), fy - Math.sin(k * Math.PI) * 90 + k * 160, 13, 1 - k, sd * k * 1.2);
        }
      }
    }
    confettiBurst(c, t, final + 0.05, 270, 1300, 50, 41, 1.0);

    const rp = seg(t, T.rematch, T.rematch + 0.18);
    if (rp > 0) {
      c.save();
      c.translate(760, 1240);
      c.scale(0.62, 0.62);
      comicBurst(c, TX.rematch, 0, 0, rp, 1);
      c.restore();
    }

    iceCaption(c, TX.score, 540, 260, seg(t, T.score[0] + 0.3, T.score[0] + 0.6), 1, { size: 80 });
    whiteOut(c, 1 - seg(t, T.score[0], T.score[0] + 0.12));
  }

  // ───────────────────────────── 5: kapanış ─────────────────────────────
  const DANCERS = [
    { sprite: 'look-party', x: 150, y: 1585, size: 230 },
    { sprite: 'pip', x: 340, y: 1560, size: 290 },
    { sprite: 'tango', x: 740, y: 1560, size: 290 },
    { sprite: 'look-wizard', x: 930, y: 1585, size: 230 },
  ];

  function draw(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    const scenes = { standoff: drawStandoff, stare: drawStare, play: drawPlay, score: drawScore };
    const name = ORDER.find((k) => t < T[k][1]);
    if (name) scenes[name](ctx, t);
    else window.KIT.drawEndCard(ctx, t, { e0: T.end[0], TX, dancers: DANCERS });
  }

  // Mağaza görselleri (scripts/promo/shots.js) aynı kovboyları kullanır.
  window.DUEL_ART = { cowboy };
  window.render = window.KIT.makeRender(draw);
  window.loadPromo = async function loadPromo() {
    await window.KIT.loadFonts();
    return true;
  };
})();
