/**
 * Çöl macerası videolarının sahnesi: her kareyi 1080×1920 tuvale çizer (render(t)).
 *
 * Katmanlar: gün batımı gökyüzü, güneş ışınları, piramitler ve kum tepeleri → oyundan
 * kayıt (kamera ile sert yakınlaşma/uzaklaşma, hızlı geçişte zoom bulanıklığı, vuruşta
 * sarsıntı) → kum taşı altyazı ve çizgi roman yazıları → savrulan kum, ısı ışıltısı.
 * Kapanış: piramitlerin önünde çöl kıyafetli altı penguen dans eder, kum üstünde bir yılan
 * süzülür. Zamanlar, kamera ve metinler timeline-desert.js'te.
 */
(function () {
  const P = window.PROMO;
  const { T, CLIPS, TEXT } = P;
  const params = new URLSearchParams(location.search);
  const LANG = params.get('lang') || 'en';
  // stores: apple (yalnız App Store, varsayılan) | both (App Store + Google Play)
  const STORES = params.get('stores') || 'apple';
  const L = TEXT[LANG];
  const TX = STORES === 'both' ? { ...L, cta: L.ctaBoth, stores: L.storesBoth } : L;
  const {
    W, H, FPS, ASSETS, clamp, lerp, seg, easeInOut, easeOut, easeIn, easeOutBack, pad, rng,
    image, drawSprite, comicBurst, makeRender, loadFonts,
  } = window.KIT;

  const cv = document.getElementById('c');
  const ctx = cv.getContext('2d');

  // Klip karesi (make-video.py DESERT_CROP → 1080×1404) ve ekrandaki yeri.
  const FW = 1080;
  const FH = 1404;
  const FY = 1060;
  /** Üst yazı tabletinin ortası: Reels/TikTok arayüzünün altında, tahtanın boş üst şeridinde. */
  const CAPTION_Y = 440;

  // ───────────────────────────── arka plan ─────────────────────────────
  function sky(c, t, dusk = 0) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, mix('#FF9C5B', '#5B2A6E', dusk));
    g.addColorStop(0.45, mix('#FFC27A', '#E2685A', dusk));
    g.addColorStop(0.8, mix('#FFE3A8', '#FFB36B', dusk));
    g.addColorStop(1, '#F6D08C');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  }

  function mix(a, b, p) {
    const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
    const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
    return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], clamp(p)))).join(',')})`;
  }

  /** Güneş ve yavaşça dönen altın ışınlar (mistik hava). */
  function sun(c, t, x, y, r, power = 1) {
    c.save();
    c.translate(x, y);
    c.rotate(t * 0.12);
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 14; i++) {
      c.rotate((Math.PI * 2) / 14);
      c.fillStyle = `rgba(255,214,140,${0.05 * power})`;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(-r * 0.35, -r * 5);
      c.lineTo(r * 0.35, -r * 5);
      c.fill();
    }
    c.restore();
    const glow = c.createRadialGradient(x, y, r * 0.6, x, y, r * 2.6);
    glow.addColorStop(0, `rgba(255,236,170,${0.6 * power})`);
    glow.addColorStop(1, 'rgba(255,236,170,0)');
    c.fillStyle = glow;
    c.beginPath(); c.arc(x, y, r * 2.6, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#FFF2C4';
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  }

  /** Tek piramit: aydınlık sol yüz, gölgeli sağ yüz, taş sıraları. (x, y): taban ortası. */
  function pyramid(c, x, y, half, height, glowT = -1) {
    const apexX = x + half * 0.08;
    const apexY = y - height;
    const split = x + half * 0.28;
    c.save();
    c.fillStyle = '#F4C47E';
    c.beginPath(); c.moveTo(apexX, apexY); c.lineTo(x - half, y); c.lineTo(split, y); c.closePath(); c.fill();
    c.fillStyle = '#C98547';
    c.beginPath(); c.moveTo(apexX, apexY); c.lineTo(split, y); c.lineTo(x + half, y); c.closePath(); c.fill();
    // Taş sıraları
    c.strokeStyle = 'rgba(120,70,30,0.18)';
    c.lineWidth = Math.max(1, half / 160);
    const rows = 14;
    for (let i = 1; i < rows; i++) {
      const k = i / rows;
      const yy = apexY + height * k;
      c.beginPath();
      c.moveTo(lerp(apexX, x - half, k), yy);
      c.lineTo(lerp(apexX, x + half, k), yy);
      c.stroke();
    }
    // Tepe parıltısı
    if (glowT >= 0) {
      const pulse = 0.55 + 0.45 * Math.sin(glowT * 3);
      const g = c.createRadialGradient(apexX, apexY, 0, apexX, apexY, half * 0.5);
      g.addColorStop(0, `rgba(255,240,180,${0.85 * pulse})`);
      g.addColorStop(1, 'rgba(255,240,180,0)');
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = g;
      c.beginPath(); c.arc(apexX, apexY, half * 0.5, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }

  /**
   * Piramitli manzara. grand: 0 ufukta küçük piramitler, 1 ekranı dolduran dev piramitler.
   */
  function landscape(c, t, grand = 0, dusk = 0, sunPower = 1) {
    sky(c, t, dusk);
    const horizon = lerp(1700, 1480, grand);
    sun(c, t, lerp(760, 300, grand), lerp(1380, 1000, grand), lerp(120, 150, grand), sunPower);
    const k = lerp(0.45, 1.25, easeInOut(grand));
    pyramid(c, 170 - 60 * grand, horizon, 300 * k, 330 * k, grand > 0.3 ? t : -1);
    pyramid(c, 950 + 40 * grand, horizon, 330 * k, 360 * k, grand > 0.3 ? t + 1 : -1);
    pyramid(c, 560, horizon + 10, 480 * k, 560 * k, grand > 0.2 ? t + 2 : -1);
    dunes(c, horizon);
  }

  function dunes(c, horizon) {
    c.fillStyle = '#EFC27F';
    c.beginPath(); c.ellipse(220, horizon + 220, 760, 260, 0, Math.PI, Math.PI * 2); c.lineTo(980, H); c.lineTo(-540, H); c.fill();
    c.fillStyle = '#F7D597';
    c.beginPath(); c.ellipse(900, horizon + 300, 820, 280, 0, Math.PI, Math.PI * 2); c.lineTo(1720, H); c.lineTo(80, H); c.fill();
    c.fillStyle = '#FBE2AE';
    c.beginPath(); c.ellipse(540, horizon + 470, 1000, 300, 0, Math.PI, Math.PI * 2); c.lineTo(1540, H); c.lineTo(-460, H); c.fill();
  }

  /** Rüzgârla yana savrulan kum taneleri. */
  function sand(c, t, amount = 1, seed = 5) {
    const r = rng(seed);
    c.save();
    for (let i = 0; i < 110 * amount; i++) {
      const y0 = r() * H;
      const speed = 160 + r() * 420;
      const x = ((r() * W + t * speed) % (W + 80)) - 40;
      const y = y0 + Math.sin(t * 2 + i) * 18;
      c.globalAlpha = 0.25 + 0.5 * r();
      c.fillStyle = i % 4 ? '#FFF1D2' : '#E8B66E';
      c.beginPath(); c.arc(x, y, 1.5 + r() * 3.5, 0, Math.PI * 2); c.fill();
    }
    // Altın tozlar: yavaşça yükselen ışıltılar
    for (let i = 0; i < 26; i++) {
      const x = r() * W + Math.sin(t + i) * 30;
      const y = H - ((r() * H + t * (40 + r() * 60)) % H);
      c.globalAlpha = 0.35 * (0.5 + 0.5 * Math.sin(t * 3 + i));
      c.fillStyle = '#FFE7A0';
      c.beginPath(); c.arc(x, y, 3 + r() * 3, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }

  function vignette(c, strength = 0.45) {
    const g = c.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.72);
    g.addColorStop(0, 'rgba(60,25,5,0)');
    g.addColorStop(1, `rgba(60,25,5,${strength})`);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  }

  /** Kumdan süzülen yılan (kapanışta): kalın dalgalı gövde, desen, dil. */
  function snake(c, t, x, y, len, phase = 0) {
    c.save();
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const k = i / 40;
      pts.push([x + k * len, y + Math.sin(k * 9 - t * 7 + phase) * 26 * (0.4 + 0.6 * k)]);
    }
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = 'rgba(80,40,10,0.18)';
    c.lineWidth = 44;
    c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py + 14) : c.moveTo(px, py + 14))); c.stroke();
    c.strokeStyle = '#2F8F5B';
    c.lineWidth = 40;
    c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke();
    c.strokeStyle = '#7ED69B';
    c.lineWidth = 12;
    c.setLineDash([16, 22]);
    c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke();
    c.setLineDash([]);
    // Baş (sol uçta), gözler, dil
    const [hx, hy] = pts[0];
    c.fillStyle = '#2F8F5B';
    c.beginPath(); c.ellipse(hx - 14, hy, 38, 28, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.arc(hx - 24, hy - 12, 10, 0, Math.PI * 2); c.arc(hx - 4, hy - 14, 10, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1B2A4A';
    c.beginPath(); c.arc(hx - 27, hy - 11, 5, 0, Math.PI * 2); c.arc(hx - 7, hy - 13, 5, 0, Math.PI * 2); c.fill();
    if (Math.sin(t * 9) > 0) {
      c.strokeStyle = '#E8455A';
      c.lineWidth = 5;
      c.beginPath(); c.moveTo(hx - 50, hy + 4); c.lineTo(hx - 74, hy + 4); c.lineTo(hx - 84, hy - 4);
      c.moveTo(hx - 74, hy + 4); c.lineTo(hx - 84, hy + 12); c.stroke();
    }
    c.restore();
  }

  // ───────────────────────────── kamera ─────────────────────────────
  const CAM = P.camera || [[0, 1, 0.5, 0.5]];
  /** Klibin o anki hareket merkezi (make-video.py track_action → clips/<dil>/track.js). */
  function tracked(t) {
    const clip = clipAt(t);
    const list = (window.TRACK || {})[clip.name];
    if (!list || !list.length) return [0.5, 0.5];
    const i = clamp(Math.floor((t - clip.start) * FPS), 0, list.length - 1);
    return list[i];
  }
  function cameraAt(t) {
    let i = 0;
    while (i < CAM.length - 1 && t >= CAM[i + 1][0]) i++;
    const a = CAM[i];
    const b = CAM[Math.min(i + 1, CAM.length - 1)];
    const p = b[0] > a[0] ? easeInOut(seg(t, a[0], b[0])) : 0;
    // Ölçek logaritmik geçer: yakınlaşma hızı her ölçekte aynı görünür.
    const s = Math.exp(lerp(Math.log(a[1]), Math.log(b[1]), p));
    const [tu, tv] = tracked(t);
    const ua = a[2] ?? tu;
    const va = a[3] ?? tv;
    const ub = b[2] ?? tu;
    const vb = b[3] ?? tv;
    return { s, u: lerp(ua, ub, p), v: lerp(va, vb, p) };
  }
  /** Vuruş: kısa büyüme ve sarsıntı. */
  function punch(t) {
    let k = 0;
    for (const p0 of P.punches || []) {
      const d = t - p0;
      if (d >= 0 && d < 0.4) k = Math.max(k, Math.exp(-d * 10) * (1 - d / 0.4));
    }
    return k;
  }

  function clipAt(t) {
    return CLIPS.find((clip) => t >= clip.start && t < clip.end) || CLIPS[CLIPS.length - 1];
  }

  function clipImage(clip, t) {
    const frame = Math.max(1, Math.floor((Math.min(t, clip.end - 0.001) - clip.start) * FPS) + 1);
    return image(`${ASSETS}/clips/${LANG}/${clip.name}/${pad(frame, 4)}.jpg`);
  }

  /** Klibi kameranın gösterdiği yerde çizer; s<1'de gölgeli bir kart olarak havada durur. */
  function drawBoard(c, t, cam, alpha = 1) {
    const clip = clipAt(t);
    const im = clipImage(clip, t);
    if (!im.complete || !im.naturalWidth) return;
    const { s } = cam;
    let x = W / 2 - cam.u * FW * s;
    let y = FY - cam.v * FH * s;
    // Yakınken kenarlar ekran dışında kalsın (arka plan görünmesin).
    if (FW * s >= W) x = clamp(x, W - FW * s, 0);
    if (FH * s >= H) y = clamp(y, H - FH * s, 0);
    const cardness = 1 - seg(s, 0.95, 1.4);
    c.save();
    c.globalAlpha = alpha;
    if (cardness > 0) {
      c.fillStyle = `rgba(90,45,10,${0.35 * cardness})`;
      c.beginPath(); c.roundRect(x + 10 * s, y + 30 * s, FW * s, FH * s, 60 * s); c.fill();
    }
    c.beginPath(); c.roundRect(x, y, FW * s, FH * s, 60 * s * cardness); c.clip();
    c.drawImage(im, x, y, FW * s, FH * s);
    c.restore();
    if (cardness > 0.05) {
      c.save();
      c.globalAlpha = alpha * cardness;
      c.strokeStyle = '#FFF4D8';
      c.lineWidth = 14 * Math.max(s, 0.4);
      c.beginPath(); c.roundRect(x, y, FW * s, FH * s, 60 * s); c.stroke();
      c.restore();
    }
  }

  /** Hızlı yakınlaşmada iz bırakan hayalet kopyalar (zoom bulanıklığı). */
  function drawBoardWithBlur(c, t, shake) {
    const cam = cameraAt(t);
    const before = cameraAt(t - 1 / FPS).s;
    const after = cameraAt(t + 1 / FPS).s;
    const speed = Math.abs(Math.log(after) - Math.log(before));
    const pk = punch(t);
    const s = cam.s * (1 + 0.09 * pk);
    c.save();
    c.translate(shake.x, shake.y);
    if (speed > 0.04) {
      const n = 4;
      for (let i = n; i >= 1; i--) {
        // Hayalet kopya en fazla %40 küçülür/büyür (çok hızlı geçişte ölçek eksiye düşmesin).
        const k = 1 + (after > before ? -1 : 1) * Math.min(i * speed * 0.9, 0.4);
        drawBoard(c, t, { ...cam, s: s * k }, 0.16);
      }
    }
    drawBoard(c, t, { ...cam, s });
    c.restore();
    return speed;
  }

  // ───────────────────────────── yazılar ─────────────────────────────
  /** Kum taşı tablet altyazı: üstte hiyeroglif şeridi, kenarda altın çerçeve. */
  function stoneCaption(c, text, cx, cy, p, q = 1, o = {}) {
    if (p <= 0 || q <= 0) return;
    let fs = o.size ?? 76;
    c.save();
    c.font = `900 ${fs}px Nunito`;
    const lines = text.split('\n');
    while (Math.max(...lines.map((l) => c.measureText(l).width)) > 900 && fs > 44) c.font = `900 ${--fs}px Nunito`;
    const lh = fs * 1.16;
    const tw = Math.max(...lines.map((l) => c.measureText(l).width));
    const w = tw + 120;
    const h = lines.length * lh + 96;
    const scale = easeOutBack(p) * lerp(0.6, 1, q);
    c.translate(cx, cy);
    c.rotate(o.tilt ?? -0.02);
    c.scale(scale, scale);
    c.globalAlpha = clamp(p * 3) * q;
    c.fillStyle = 'rgba(70,30,5,0.35)';
    c.beginPath(); c.roundRect(-w / 2 + 8, -h / 2 + 18, w, h, 30); c.fill();
    const g = c.createLinearGradient(0, -h / 2, 0, h / 2);
    g.addColorStop(0, '#FCEBC4');
    g.addColorStop(1, '#EBC583');
    c.fillStyle = g;
    c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 30); c.fill();
    c.lineWidth = 8;
    c.strokeStyle = '#C8902F';
    c.stroke();
    c.lineWidth = 3;
    c.strokeStyle = 'rgba(255,248,225,0.9)';
    c.beginPath(); c.roundRect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24, 22); c.stroke();
    // Hiyeroglif şeridi: üçgen, göz, dalga, nokta dizisi
    c.fillStyle = '#B9822E';
    c.strokeStyle = '#B9822E';
    c.lineWidth = 3;
    const band = -h / 2 + 26;
    for (let x = -w / 2 + 50, i = 0; x < w / 2 - 40; x += 46, i++) {
      c.beginPath();
      if (i % 4 === 0) { c.moveTo(x - 9, band + 8); c.lineTo(x, band - 8); c.lineTo(x + 9, band + 8); c.closePath(); c.fill(); }
      else if (i % 4 === 1) { c.ellipse(x, band, 11, 6, 0, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(x, band, 3, 0, Math.PI * 2); c.fill(); }
      else if (i % 4 === 2) { c.moveTo(x - 11, band); c.quadraticCurveTo(x - 5, band - 9, x, band); c.quadraticCurveTo(x + 5, band + 9, x + 11, band); c.stroke(); }
      else { c.arc(x, band, 3.5, 0, Math.PI * 2); c.fill(); }
    }
    c.fillStyle = '#4A2A10';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    lines.forEach((line, i) => c.fillText(line, 0, -h / 2 + 58 + lh * (i + 0.5)));
    c.restore();
  }

  function drawCaptions(c, t) {
    for (const [a, b, text] of P.captions || []) {
      if (t < a || t >= b) continue;
      // İlk karedeki soru baştan tam görünür (hook kuralı).
      const p = a <= 0 ? 1 : seg(t, a, a + 0.3);
      const q = 1 - seg(t, b - 0.12, b);
      const bob = Math.sin(t * 2.2) * 6;
      // Instagram/TikTok üstteki sekmeleri (~ilk 280 px) yazının üstüne koyar; yazı onun altında durur.
      stoneCaption(c, text[LANG], 540, CAPTION_Y + bob, p, q);
    }
    for (const [a, tr, en] of P.bursts || []) {
      const p = seg(t, a, a + 0.22);
      const alpha = 1 - seg(t, a + 0.7, a + 0.9);
      if (p > 0 && alpha > 0) comicBurst(c, LANG === 'tr' ? tr : en, 540, 1380, p, alpha);
    }
  }

  // ───────────────────────────── oynanış ─────────────────────────────
  function drawPlay(c, t) {
    // Konvoy videosu: açılışta her şey buz renginde; glitch anında kuma döner.
    const icy = T.glitch && t < T.glitch[0] + 0.12;
    if (icy) c.filter = 'hue-rotate(165deg) saturate(0.75) brightness(1.12)';
    drawPlayScene(c, t);
    c.filter = 'none';
    if (T.glitch) glitch(c, t);
  }

  /** Görüntü bozulması: kayan şeritler, renk kayması, çatlak ve parazit. */
  function glitch(c, t) {
    const [a, b] = T.glitch;
    const d = t - a;
    // Glitch'ten hemen önce küçük titreşimler (bir şeyler ters gidiyor hissi)
    const pre = t > a - 0.35 && t < a ? 0.35 : 0;
    const k = d >= 0 && d < 0.55 ? 1 - d / 0.55 : pre;
    if (k <= 0) return;
    const r = rng(Math.floor(t * 60) * 7 + 1);
    const snap = document.createElement('canvas');
    snap.width = W; snap.height = H;
    snap.getContext('2d').drawImage(c.canvas, 0, 0);
    // Kayan yatay şeritler
    for (let i = 0; i < Math.round(10 * k); i++) {
      const y = r() * H;
      const h = 20 + r() * 140;
      const dx = (r() - 0.5) * 260 * k;
      c.drawImage(snap, 0, y, W, h, dx, y, W, h);
    }
    // Renk kayması: camgöbeği ve kırmızı hayaletler
    c.save();
    c.globalAlpha = 0.22 * k;
    c.filter = 'hue-rotate(180deg) saturate(2)';
    c.drawImage(snap, 18 * k, 0);
    c.filter = 'hue-rotate(-40deg)';
    c.drawImage(snap, -18 * k, 0);
    c.restore();
    c.filter = 'none';
    if (d < 0) return;
    // Çatlak: ekranın ortasından dallanan beyaz çizgiler
    c.save();
    c.strokeStyle = `rgba(255,255,255,${0.9 * k})`;
    c.lineWidth = 7;
    c.lineCap = 'round';
    const cr = rng(77);
    for (let j = 0; j < 7; j++) {
      let x = 540, y = 1100;
      const ang = (j / 7) * Math.PI * 2 + cr();
      c.beginPath(); c.moveTo(x, y);
      for (let s2 = 0; s2 < 6; s2++) {
        const len = 70 + cr() * 110;
        x += Math.cos(ang + (cr() - 0.5) * 0.9) * len;
        y += Math.sin(ang + (cr() - 0.5) * 0.9) * len;
        c.lineTo(x, y);
      }
      c.stroke();
    }
    c.restore();
    // Parazit
    c.save();
    for (let i = 0; i < 260 * k; i++) {
      c.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.45)';
      c.fillRect(r() * W, r() * H, 4 + r() * 10, 2 + r() * 4);
    }
    c.restore();
    // İlk an: beyaz patlama
    const f = 1 - seg(d, 0, 0.08);
    if (f > 0) { c.fillStyle = `rgba(255,250,235,${0.6 * f})`; c.fillRect(0, 0, W, H); }
  }

  function drawPlayScene(c, t) {
    // Yolculuk videosunda tahta uzaklaşınca arkada dev piramitler belirir.
    const reveal = T.reveal ? seg(t, T.reveal[0], T.reveal[0] + 0.7) * (1 - seg(t, T.reveal[1] - 0.2, T.reveal[1] + 0.3)) : 0;
    landscape(c, t, reveal, 0, 1 - 0.7 * reveal);
    sand(c, t, 0.6, 9);
    const pk = punch(t);
    const r = rng(Math.floor(t * 60) + 3);
    const shake = { x: (r() - 0.5) * 34 * pk, y: (r() - 0.5) * 34 * pk };
    const speed = drawBoardWithBlur(c, t, shake);
    // Hızlı geçişte kum renginde parlama
    if (speed > 0.08) {
      c.fillStyle = `rgba(255,236,190,${clamp((speed - 0.08) * 2.2, 0, 0.35)})`;
      c.fillRect(0, 0, W, H);
    }
    if (reveal > 0.3) {
      c.save();
      c.globalAlpha = clamp((reveal - 0.3) * 2);
      sand(c, t * 1.6, 1.2, 17);
      c.restore();
    }
    vignette(c, 0.35 + 0.25 * pk);
    // Klip geçişi (yolculuk): kum rengi kısa parlama
    for (const clip of CLIPS.slice(1)) {
      const f = 1 - seg(t, clip.start, clip.start + 0.25);
      if (t >= clip.start - 0.08 && f > 0) {
        c.fillStyle = `rgba(255,232,180,${t < clip.start ? 0.6 : f * 0.6})`;
        c.fillRect(0, 0, W, H);
      }
    }
  }

  // ───────────────────────────── kombinler (style) ─────────────────────────────
  function drawLooks(c, t) {
    const [a] = T.looks;
    const i = clamp(Math.floor((t - a) / P.step), 0, P.looks.length - 1);
    const local = t - a - i * P.step;
    landscape(c, t, 0.55, 0, 0.35);
    // Spot ışığı
    c.save();
    c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(540, 1250, 40, 540, 1250, 620);
    g.addColorStop(0, 'rgba(255,240,200,0.55)');
    g.addColorStop(1, 'rgba(255,240,200,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    c.restore();
    sand(c, t, 0.8, 21);
    const zoom = 1 + 0.06 * Math.exp(-local * 9);
    const pk = punch(t);
    const r = rng(Math.floor(t * 60) + 9);
    c.save();
    c.translate(540 + (r() - 0.5) * 20 * pk, 1560 + (r() - 0.5) * 20 * pk);
    c.scale(zoom, zoom);
    c.fillStyle = 'rgba(90,45,10,0.25)';
    c.beginPath(); c.ellipse(0, 0, 250, 50, 0, 0, Math.PI * 2); c.fill();
    const frame = Math.floor(t * 25) % 26;
    drawSprite(c, `d-${P.looks[i]}-dance-${pad(frame)}`, 0, 0, 760);
    c.restore();
    // Değişim bulutu
    puff(c, 540, 1180, clamp(local / 0.3), i + 1);
    // Numara rozeti
    const bp = easeOutBack(seg(local, 0.03, 0.2));
    c.save();
    c.translate(850, 760);
    c.scale(bp, bp);
    c.fillStyle = 'rgba(70,30,5,0.3)';
    c.beginPath(); c.arc(6, 12, 96, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#FF8A3D';
    c.beginPath(); c.arc(0, 0, 96, 0, Math.PI * 2); c.fill();
    c.lineWidth = 10;
    c.strokeStyle = '#FFF4D8';
    c.stroke();
    c.fillStyle = '#FFFFFF';
    c.font = '900 120px Nunito';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(i + 1), 0, 8);
    c.restore();
    // Alt yazı: numaranı yaz
    c.save();
    c.font = '900 60px Nunito';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = 16;
    c.strokeStyle = 'rgba(90,40,5,0.85)';
    c.strokeText(P.lookCaption[LANG], 540, 640);
    c.fillStyle = '#FFFFFF';
    c.fillText(P.lookCaption[LANG], 540, 640);
    c.restore();
    vignette(c, 0.35);
  }

  function puff(c, x, y, p, seed) {
    if (p <= 0 || p >= 1) return;
    const r = rng(seed * 13);
    c.save();
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + r() * 0.4;
      const d = easeOut(p) * 360 * (0.5 + r() * 0.5);
      c.globalAlpha = (1 - easeIn(p)) * 0.9;
      c.fillStyle = i % 3 ? '#FFF1D2' : '#F2C988';
      c.beginPath();
      c.arc(x + Math.cos(ang) * d, y + Math.sin(ang) * d * 0.8, 60 * (1 - p * 0.5), 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  // ───────────────────────────── konvoy ─────────────────────────────
  const HZ = 760; // ufuk
  const VX = 540; // kaçış noktası

  /** Dikey yılan: baş aşağıda (kameraya bakar), gövde yukarı kıvrılır; başta yanıp sönen fener. */
  function escortSnake(c, t, x, y, sc, phase, lightColor) {
    c.save();
    c.translate(x, y);
    c.scale(sc, sc);
    const pts = [];
    for (let i = 0; i <= 30; i++) {
      const k = i / 30;
      pts.push([Math.sin(k * 8 - t * 9 + phase) * 30 * (0.3 + 0.7 * k), -k * 330]);
    }
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.fillStyle = 'rgba(90,45,10,0.22)';
    c.beginPath(); c.ellipse(0, 18, 80, 22, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#2F8F5B';
    c.lineWidth = 58;
    c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke();
    c.strokeStyle = '#7ED69B';
    c.lineWidth = 16;
    c.setLineDash([20, 26]);
    c.lineDashOffset = -t * 160;
    c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke();
    c.setLineDash([]);
    // Baş
    c.fillStyle = '#2F8F5B';
    c.beginPath(); c.ellipse(0, 0, 56, 46, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.arc(-20, -12, 15, 0, Math.PI * 2); c.arc(20, -12, 15, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1B2A4A';
    c.beginPath(); c.arc(-18, -9, 8, 0, Math.PI * 2); c.arc(18, -9, 8, 0, Math.PI * 2); c.fill();
    if (Math.sin(t * 11 + phase) > 0.2) {
      c.strokeStyle = '#E8455A';
      c.lineWidth = 7;
      c.beginPath(); c.moveTo(0, 40); c.lineTo(0, 74); c.lineTo(-10, 88); c.moveTo(0, 74); c.lineTo(10, 88); c.stroke();
    }
    // Fener: başın üstünde, sırayla yanıp söner
    const on = Math.sin(t * 14 + phase * 3) > 0;
    c.fillStyle = '#8A5A1E';
    c.fillRect(-10, -66, 20, 22);
    c.fillStyle = on ? lightColor : '#6B5A40';
    c.beginPath(); c.arc(0, -78, 24, 0, Math.PI * 2); c.fill();
    if (on) {
      c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(0, -78, 0, 0, -78, 280);
      g.addColorStop(0, lightColor);
      g.addColorStop(0.25, lightColor.replace(',1)', ',0.45)'));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 0.85;
      c.fillStyle = g;
      c.beginPath(); c.arc(0, -78, 280, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }

  /** Yol kenarında geçen kaktüs (perspektifle büyüyerek kameraya yaklaşır). */
  function cactus(c, x, y, sc) {
    c.save();
    c.translate(x, y);
    c.scale(sc, sc);
    c.fillStyle = 'rgba(90,45,10,0.2)';
    c.beginPath(); c.ellipse(0, 0, 70, 16, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#3FA463';
    c.beginPath(); c.roundRect(-28, -230, 56, 230, 28); c.fill();
    c.beginPath(); c.roundRect(-86, -170, 30, 90, 15); c.fill();
    c.beginPath(); c.roundRect(-86, -100, 70, 28, 14); c.fill();
    c.beginPath(); c.roundRect(56, -200, 30, 100, 15); c.fill();
    c.beginPath(); c.roundRect(16, -122, 70, 28, 14); c.fill();
    c.fillStyle = '#FF6F91';
    c.beginPath(); c.arc(0, -236, 14, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  function drawConvoy(c, t) {
    const [a, b] = T.convoy;
    const d = t - a;
    // Tek kamera hareketi: konvoy boyunca yavaşça yaklaşır, sonunda Firavun kameraya dalar.
    const rush = easeIn(seg(t, b - 0.55, b));
    const z = lerp(1, 1.18, seg(d, 0, b - a - 0.55)) * (1 + rush * 2.2);
    const r = rng(Math.floor(t * 60) + 11);
    const shake = 6 + 26 * rush;
    c.save();
    c.translate((r() - 0.5) * shake, (r() - 0.5) * shake);
    c.translate(540, 1250);
    c.scale(z, z);
    c.translate(-540, -1250);

    // Gökyüzü, güneş, ufukta piramitler
    sky(c, t, 0.1);
    sun(c, t, 760, HZ - 120, 110, 0.6);
    pyramid(c, 200, HZ, 210, 240, t);
    pyramid(c, 900, HZ, 230, 260, t + 1);
    pyramid(c, 560, HZ + 6, 320, 380, t + 2);
    // Zemin ve yol
    const gg = c.createLinearGradient(0, HZ, 0, H);
    gg.addColorStop(0, '#EFC27F');
    gg.addColorStop(1, '#FBE2AE');
    c.fillStyle = gg;
    c.fillRect(-200, HZ, W + 400, H - HZ + 200);
    c.fillStyle = 'rgba(255,245,220,0.55)';
    c.beginPath(); c.moveTo(VX - 40, HZ); c.lineTo(VX + 40, HZ); c.lineTo(W + 260, H + 100); c.lineTo(-260, H + 100); c.fill();
    // Kayan kum dalgaları (hız hissi)
    const speed = 1.6;
    for (let i = 0; i < 14; i++) {
      const zz = ((i / 14 + d * speed * 0.22) % 1);
      const y = HZ + (H - HZ) * zz * zz;
      const half = 40 + (W * 0.9) * zz * zz;
      c.strokeStyle = `rgba(200,140,70,${0.35 * zz})`;
      c.lineWidth = 2 + 10 * zz;
      c.beginPath();
      c.moveTo(VX - half, y);
      c.quadraticCurveTo(VX, y + 16 * zz, VX + half, y);
      c.stroke();
    }
    // Yol kenarından geçen kaktüsler
    for (let i = 0; i < 6; i++) {
      const zz = ((i / 6 + d * 0.32) % 1);
      const side = i % 2 ? 1 : -1;
      const y = HZ + (H - HZ) * zz * zz;
      const x = VX + side * (90 + 900 * zz * zz);
      cactus(c, x, y, 0.15 + 1.3 * zz * zz);
    }

    // Konvoy: arkada iki yılan, ortada Firavun, önde iki yılan
    const bob = (ph) => Math.sin(t * 8 + ph) * 8;
    escortSnake(c, t, 290, 1120 + bob(1), 0.75, 0, 'rgba(60,200,255,1)');
    escortSnake(c, t, 790, 1120 + bob(2), 0.75, 1.6, 'rgba(255,190,40,1)');
    // Firavunun arkasında kalkan kum tozu
    c.save();
    for (let i = 0; i < 22; i++) {
      const q = ((i / 22 + d * 1.4) % 1);
      const rr = rng(i * 13 + 5);
      c.globalAlpha = 0.5 * (1 - q);
      c.fillStyle = i % 3 ? '#FFF1D2' : '#EBC583';
      c.beginPath();
      c.arc(540 + (rr() - 0.5) * 220 * (0.4 + q), 1160 - q * 240, 22 + q * 60, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    c.fillStyle = 'rgba(90,45,10,0.25)';
    c.beginPath(); c.ellipse(540, 1400, 170, 36, 0, 0, Math.PI * 2); c.fill();
    const frame = Math.floor(t * 20) % 15;
    drawSprite(c, `d-pharaoh-slide-down-${pad(frame)}`, 540, 1410 + bob(0.5), 580);
    escortSnake(c, t, 190, 1600 + bob(3), 1.15, 3.1, 'rgba(255,190,40,1)');
    escortSnake(c, t, 890, 1600 + bob(4), 1.15, 4.4, 'rgba(60,200,255,1)');
    c.restore();

    sand(c, t * 2.2, 1.1, 41);
    // Kenarlarda hız çizgileri
    c.save();
    const sr = rng(Math.floor(t * 30) + 2);
    c.strokeStyle = 'rgba(255,248,230,0.55)';
    for (let i = 0; i < 16; i++) {
      const side = i % 2 ? 1 : -1;
      const y = 300 + sr() * 1500;
      const x = 540 + side * (420 + sr() * 120);
      c.lineWidth = 3 + sr() * 5;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + side * (80 + sr() * 160), y + 60 + sr() * 120); c.stroke();
    }
    c.restore();
    vignette(c, 0.4);
    // Giriş: kum rengi parlama; çıkış: Firavun ekranı doldururken beyaz parlama
    const fin = 1 - seg(d, 0, 0.25);
    if (fin > 0) { c.fillStyle = `rgba(255,236,190,${fin})`; c.fillRect(0, 0, W, H); }
    const fout = seg(t, b - 0.15, b);
    if (fout > 0) { c.fillStyle = `rgba(255,248,230,${0.8 * fout})`; c.fillRect(0, 0, W, H); }
  }

  // ───────────────────────────── kapanış ─────────────────────────────
  const WORDMARK = ['#2E86F5', '#FF8A3D', '#FF5470', '#FFB800', '#22C58B', '#8B6CF6'];
  const DANCERS = [
    { look: 'sheikh', x: 210, y: 1600, size: 250 },
    { look: 'sunny', x: 540, y: 1580, size: 250 },
    { look: 'fez', x: 870, y: 1600, size: 250 },
    { look: 'safari', x: 130, y: 1800, size: 290 },
    { look: 'pharaoh', x: 540, y: 1830, size: 330 },
    { look: 'nomad', x: 950, y: 1800, size: 290 },
  ];

  function drawEnd(c, t) {
    const e0 = T.end[0];
    const d = t - e0;
    // Kamera: piramitlere hafifçe yakın başlar, yavaşça geri çekilir (sert zoom yok).
    const pull = easeOut(seg(d, 0, 1.6));
    const z = lerp(1.08, 1, pull);
    c.save();
    c.translate(540, 1300);
    c.scale(z, z);
    c.translate(-540, -1300);
    landscape(c, t, 0.85, 0.2, 0.22);
    c.restore();
    sand(c, t, 0.9, 31);

    // Yılan, ön kum tepesinde sağdan sola süzülür.
    snake(c, t, 1150 - d * 420, 1900, 300);

    DANCERS.forEach((dn, i) => {
      const p = seg(d, 0.15 + i * 0.06, 0.55 + i * 0.06);
      if (p <= 0) return;
      const rise = (1 - easeOutBack(p)) * 460;
      c.fillStyle = 'rgba(90,45,10,0.2)';
      c.beginPath(); c.ellipse(dn.x, dn.y, dn.size * 0.3, dn.size * 0.07, 0, 0, Math.PI * 2); c.fill();
      const frame = Math.floor(t * 25 + i * 5) % 26;
      drawSprite(c, `d-${dn.look}-dance-${pad(frame)}`, dn.x, dn.y + rise, dn.size);
    });

    // Ad: harfler tek tek düşer.
    c.save();
    c.font = '900 200px Nunito';
    c.textBaseline = 'alphabetic';
    const word = 'Pengolo';
    const widths = [...word].map((ch) => c.measureText(ch).width);
    let x = 540 - widths.reduce((s, w) => s + w, 0) / 2;
    [...word].forEach((ch, i) => {
      const p = seg(d, 0.25 + i * 0.06, 0.6 + i * 0.06);
      const w = widths[i];
      if (p > 0) {
        const y = 470 - (1 - easeOutBack(p)) * 500;
        c.save();
        c.translate(x + w / 2, y);
        c.rotate(Math.sin(d * 4 + i) * 0.04);
        c.globalAlpha = clamp(p * 3);
        c.lineJoin = 'round';
        c.lineWidth = 30;
        c.strokeStyle = 'rgba(80,30,5,0.3)';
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
    const tp = seg(d, 0.8, 1.1);
    if (tp > 0) {
      c.save();
      c.globalAlpha = tp;
      c.translate(540, 600 + (1 - easeOut(tp)) * 30);
      // Slogan bir ya da iki satır olabilir (\n ile).
      const lines = TX.tagline.split('\n');
      let ts = lines.length > 1 ? 64 : 70;
      const widest = () => Math.max(...lines.map((l) => c.measureText(l).width));
      c.font = `900 ${ts}px Nunito`;
      while (widest() > 980 && ts > 40) c.font = `900 ${--ts}px Nunito`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      c.lineWidth = 14;
      lines.forEach((l, i) => {
        const y = (i - (lines.length - 1) / 2) * ts * 1.12 - (lines.length - 1) * 12;
        c.strokeStyle = 'rgba(110,45,10,0.75)';
        c.strokeText(l, 0, y);
        c.fillStyle = '#FFFFFF';
        c.fillText(l, 0, y);
      });
      c.restore();
    }

    // Çağrı: beyaz hap, altında (varsa) mağazalar
    const cp = seg(d, 1.05, 1.4);
    if (cp > 0) {
      c.save();
      c.translate(540, 750);
      const s = easeOutBack(cp) * (1 + 0.03 * Math.sin(d * 6));
      c.scale(s, s);
      let fs = 58;
      c.font = `900 ${fs}px Nunito`;
      while (c.measureText(TX.cta).width > 860 && fs > 40) c.font = `900 ${--fs}px Nunito`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const w = c.measureText(TX.cta).width + 120;
      c.fillStyle = 'rgba(90,40,5,0.3)';
      c.beginPath(); c.roundRect(-w / 2, -60 + 12, w, 120, 60); c.fill();
      c.fillStyle = '#FFFFFF';
      c.beginPath(); c.roundRect(-w / 2, -60, w, 120, 60); c.fill();
      c.fillStyle = '#E8742C';
      c.fillText(TX.cta, 0, 4);
      c.restore();
      if (TX.stores) {
        c.save();
        c.globalAlpha = cp;
        c.font = '900 50px Nunito';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.lineJoin = 'round';
        c.lineWidth = 12;
        c.strokeStyle = 'rgba(110,45,10,0.7)';
        c.strokeText(TX.stores, 540, 875);
        c.fillStyle = '#FFFFFF';
        c.fillText(TX.stores, 540, 875);
        c.restore();
      }
    }
    vignette(c, 0.3);
    const flash = 1 - seg(d, 0, 0.25);
    if (flash > 0) {
      c.fillStyle = `rgba(255,236,190,${flash})`;
      c.fillRect(0, 0, W, H);
    }
  }

  // ───────────────────────────── kare ─────────────────────────────
  function draw(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (t >= T.end[0]) drawEnd(ctx, t);
    else if (T.convoy && t >= T.convoy[0]) {
      drawConvoy(ctx, t);
      drawCaptions(ctx, t);
    } else if (T.looks && t >= T.looks[0]) {
      drawLooks(ctx, t);
      drawCaptions(ctx, t);
    } else {
      drawPlay(ctx, t);
      drawCaptions(ctx, t);
    }
  }

  window.render = makeRender(draw);
  window.loadPromo = async () => {
    await loadFonts();
    await new Promise((done) => {
      const el = document.createElement('script');
      el.src = `${ASSETS}/clips/${LANG}/track.js`;
      el.onload = done;
      el.onerror = done;
      document.head.appendChild(el);
    });
    return true;
  };
})();
