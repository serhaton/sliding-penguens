/**
 * Pengolo tanıtım videosu: her kareyi 1080×1920 tuvale çizen sahne.
 *
 *   render(t)  → t saniyesindeki kareyi çizer (görseller yüklenene kadar bekler)
 *
 * Sahneler: çarpma (kanca) → cam dağılır → yerküre turu (Rio, Londra, Tokyo) →
 * Antarktika'ya dönüş → oynanış klipleri → kapanış kartı. Zamanlar timeline.js'te.
 */
(function () {
  const { T, CLIPS, TEXT } = window.PROMO;
  // Kısa sürüm (timeline-world-hook.js): yalnız oynanış ve kapanış, ilk karede hazır görüntü
  // (beyazdan açılma yok, ilk klibin yazısı baştan tam görünür). Yerküre sahnesinin zamanları yok.
  const HOOK = !!window.PROMO.HOOK;
  // Kısa sürüm: oynanış küçültülür (altta marka şeridine yer), arkasında aynı karenin bulanık hâli.
  const HOOK_SCALE = 0.8;
  const HOOK_TOP = 468; // tahtanın üst kenarı (kayıtta y≈405)
  const params = new URLSearchParams(location.search);
  const LANG = params.get('lang') || 'en';
  const ASSETS = params.get('assets');
  // stores=both: Google Play de yayında (kapanış kartı iki mağazayı birden gösterir).
  const BOTH = params.get('stores') === 'both';
  const TX = { ...TEXT[LANG], ...(BOTH ? { cta: TEXT[LANG].ctaBoth, stores: TEXT[LANG].storesBoth } : {}) };
  const {
    W, H, FPS, clamp, lerp, seg, easeInOut, easeOut, easeIn, easeOutBack, pad, rng,
    image, drawSprite, skyIcy, skyNight, snow, lightRings, iceCaption, comicBurst,
  } = window.KIT;

  const cv = document.getElementById('c');
  const ctx = cv.getContext('2d');

  // ───────────────────────────── 1: çarpma ─────────────────────────────
  const IMPACT = { x: 540, y: 950 };
  const CRACK = (() => {
    const r = rng(42);
    const n = 11;
    const rays = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (r() - 0.5) * 0.35;
      const pts = [{ x: IMPACT.x, y: IMPACT.y, d: 0 }];
      let d = 0;
      while (d < 1600) {
        d += 70 + r() * 110;
        const j = (r() - 0.5) * 46;
        pts.push({ x: IMPACT.x + Math.cos(a) * d - Math.sin(a) * j, y: IMPACT.y + Math.sin(a) * d + Math.cos(a) * j, d });
      }
      rays.push({ a, pts, split: 2 + Math.floor(r() * 2) });
    }
    rays.sort((p, q) => p.a - q.a);
    return rays;
  })();

  function drawCracks(c, grow) {
    if (grow <= 0) return;
    const maxD = grow * 1600;
    const strokeRays = (style, width, dx, dy) => {
      c.strokeStyle = style;
      c.lineWidth = width;
      c.lineJoin = 'round';
      c.lineCap = 'round';
      for (const ray of CRACK) {
        c.beginPath();
        c.moveTo(ray.pts[0].x + dx, ray.pts[0].y + dy);
        for (const pt of ray.pts.slice(1)) {
          if (pt.d > maxD) break;
          c.lineTo(pt.x + dx, pt.y + dy);
        }
        c.stroke();
      }
      // Halka çatlakları: komşu ışınları birbirine bağlar.
      if (grow > 0.25) {
        for (let i = 0; i < CRACK.length; i++) {
          const a = CRACK[i];
          const b = CRACK[(i + 1) % CRACK.length];
          const pa = a.pts[a.split];
          const pb = b.pts[b.split];
          c.beginPath();
          c.moveTo(pa.x + dx, pa.y + dy);
          c.lineTo((pa.x + pb.x) / 2 + (pa.y - pb.y) * 0.08 + dx, (pa.y + pb.y) / 2 + dy);
          c.lineTo(pb.x + dx, pb.y + dy);
          c.stroke();
        }
      }
    };
    c.save();
    strokeRays('rgba(20,50,110,0.35)', 7, 3, 4);
    strokeRays('rgba(255,255,255,0.95)', 4.5, 0, 0);
    // Darbe noktasındaki ezik
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.beginPath(); c.arc(IMPACT.x, IMPACT.y, 22 * grow, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  function drawHook(c, t) {
    const imp = T.impact;
    c.save();
    // Sarsıntı
    if (t >= imp) {
      const k = Math.exp(-(t - imp) * 9) * 34;
      c.translate(Math.sin(t * 97) * k, Math.cos(t * 83) * k);
    }
    skyIcy(c);
    lightRings(c, 540, 950, 560);
    // Kar tepeleri
    c.fillStyle = '#D6ECFB';
    c.beginPath(); c.ellipse(220, 1830, 620, 260, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.ellipse(900, 1880, 700, 270, 0, 0, Math.PI * 2); c.fill();

    // Hız çizgileri
    const speedAlpha = t < imp ? 1 : 1 - seg(t, imp, imp + 0.25);
    if (speedAlpha > 0) {
      const r = rng(11);
      c.save();
      c.strokeStyle = '#FFFFFF';
      c.lineCap = 'round';
      for (let i = 0; i < 46; i++) {
        const a = r() * Math.PI * 2;
        const base = r();
        const d0 = (((base + t * 2.6) % 1) * 1300) + 120;
        c.globalAlpha = 0.5 * speedAlpha * (0.4 + 0.6 * r());
        c.lineWidth = 4 + r() * 6;
        c.beginPath();
        c.moveTo(540 + Math.cos(a) * d0, 950 + Math.sin(a) * d0);
        c.lineTo(540 + Math.cos(a) * (d0 + 240), 950 + Math.sin(a) * (d0 + 240));
        c.stroke();
      }
      c.restore();
    }

    if (t < imp) {
      // Kameraya doğru kayan Piti
      const p = easeIn(seg(t, 0, imp));
      const size = lerp(620, 1250, p);
      const frame = Math.floor(t * 25) % 15;
      drawSprite(c, `hero-slide-down-${pad(frame)}`, 540, lerp(900, 1000, p), size, {
        anchor: 'center',
        rot: Math.sin(t * 22) * 0.07,
      });
    } else {
      // Cama yapıştı, sersem; sonra yavaşça aşağı kayar.
      const dt = t - imp;
      const k = Math.exp(-dt * 6);
      const wob = Math.cos(dt * 28);
      const drop = easeIn(seg(t, 1.0, 2.4)) * 900;
      // Camdaki buğu
      c.save();
      const fog = c.createRadialGradient(540, 960, 40, 540, 960, 520);
      fog.addColorStop(0, `rgba(255,255,255,${0.42 * (1 - seg(t, 1.2, 2.2))})`);
      fog.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = fog;
      c.fillRect(0, 0, W, H);
      c.restore();
      // Kayarken camda bıraktığı iz
      if (drop > 0) {
        c.save();
        const smear = c.createLinearGradient(0, 960, 0, 960 + drop);
        smear.addColorStop(0, 'rgba(255,255,255,0.0)');
        smear.addColorStop(1, 'rgba(255,255,255,0.35)');
        c.fillStyle = smear;
        c.beginPath(); c.roundRect(360, 960, 360, drop, 160); c.fill();
        c.restore();
      }
      const frame = Math.floor(dt * 25) % 20;
      drawSprite(c, `hero-oops-${pad(frame)}`, 540, 1060 + drop, 1080, {
        anchor: 'center',
        sx: 1 + 0.3 * k * wob,
        sy: 1 - 0.24 * k * wob,
        rot: 0.05 * Math.sin(dt * 3) + drop / 9000,
      });
    }

    drawCracks(c, seg(t, imp, imp + 0.12));
    comicBurst(c, TX.bonk, 370, 600, seg(t, imp + 0.02, imp + 0.32), 1 - seg(t, 1.5, 1.75));
    iceCaption(c, TX.hook, 600, 330, seg(t, 0.85, 1.2));
    // Çarpma parlaması
    if (t >= imp && t < imp + 0.12) {
      c.fillStyle = `rgba(255,255,255,${0.75 * (1 - seg(t, imp, imp + 0.12))})`;
      c.fillRect(-60, -60, W + 120, H + 120);
    }
    c.restore();
  }

  // Cam dağılırken kanca sahnesi parçalara bölünür.
  const hookCanvas = document.createElement('canvas');
  hookCanvas.width = W;
  hookCanvas.height = H;
  const hookCtx = hookCanvas.getContext('2d');
  const SHARDS = (() => {
    const r = rng(99);
    const shards = [];
    for (let i = 0; i < CRACK.length; i++) {
      const a = CRACK[i];
      const b = CRACK[(i + 1) % CRACK.length];
      const k = a.split;
      const kb = b.split;
      const inner = [IMPACT, ...a.pts.slice(1, k + 1), ...b.pts.slice(1, kb + 1).reverse()];
      const outer = [...a.pts.slice(k), ...b.pts.slice(kb).reverse()];
      for (const poly of [inner, outer]) {
        const cx = poly.reduce((s, p) => s + p.x, 0) / poly.length;
        const cy = poly.reduce((s, p) => s + p.y, 0) / poly.length;
        const dx = cx - IMPACT.x;
        const dy = cy - IMPACT.y;
        const len = Math.hypot(dx, dy) || 1;
        shards.push({
          poly, cx, cy,
          vx: (dx / len) * (700 + r() * 900),
          vy: (dy / len) * (700 + r() * 900) - 300,
          spin: (r() - 0.5) * 5,
          grow: 0.4 + r() * 0.9,
        });
      }
    }
    return shards;
  })();

  function drawShards(c, t) {
    const dt = t - T.shatter;
    drawHook(hookCtx, T.shatter - 0.001);
    for (const s of SHARDS) {
      const alpha = 1 - seg(dt, 0.12, 0.38);
      if (alpha <= 0) continue;
      c.save();
      c.globalAlpha = alpha;
      c.translate(s.cx + s.vx * dt, s.cy + s.vy * dt + 2600 * dt * dt);
      c.rotate(s.spin * dt);
      const g = 1 + s.grow * dt;
      c.scale(g, g);
      c.translate(-s.cx, -s.cy);
      c.beginPath();
      s.poly.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
      c.closePath();
      c.save();
      c.clip();
      c.drawImage(hookCanvas, 0, 0);
      c.restore();
      c.strokeStyle = 'rgba(255,255,255,0.9)';
      c.lineWidth = 4;
      c.stroke();
      c.restore();
    }
  }

  // ───────────────────────────── 2: yerküre ─────────────────────────────
  const D2R = Math.PI / 180;
  function project(lon, lat, cam) {
    const l = (lon - cam.lon) * D2R;
    const p = lat * D2R;
    const p0 = cam.lat * D2R;
    const cp = Math.cos(p);
    const sp = Math.sin(p);
    const cl = Math.cos(l);
    const nx = cp * Math.sin(l);
    const ny = Math.cos(p0) * sp - Math.sin(p0) * cp * cl;
    const z = Math.sin(p0) * sp + Math.cos(p0) * cp * cl;
    return { x: cam.cx + cam.R * nx, y: cam.cy - cam.R * ny, z, nx, ny };
  }

  const CITY = {
    rio: { lon: -45.2, lat: -21.6 },
    london: { lon: -0.13, lat: 51.5 },
    tokyo: { lon: 139.7, lat: 35.7 },
    hero: { lon: 28.98, lat: 41.0 },
  };
  /** Antarktika'daki varış noktaları. */
  const HOME = {
    rio: { lon: -55, lat: -79 },
    london: { lon: 5, lat: -84 },
    hero: { lon: 45, lat: -81 },
    tokyo: { lon: 105, lat: -78 },
  };

  function mid(a, b, R, cy) {
    const dl = ((b.lon - a.lon + 540) % 360) - 180;
    return { lon: a.lon + dl / 2, lat: (a.lat + b.lat) / 2 + 8, R, cy };
  }
  const CLOSE = 3000;
  const KEYS = HOOK ? [] : [
    { t: 0, lon: -10, lat: 18, R: 640, cy: 1010 },
    { t: T.rio[0], lon: -22, lat: 8, R: 700, cy: 1010 },
    { t: T.rio[1], ...CITY.rio, R: CLOSE, cy: 1200 },
    { t: T.rio[2], lon: CITY.rio.lon + 0.15, lat: CITY.rio.lat + 0.1, R: CLOSE * 1.06, cy: 1200 },
    { t: (T.rio[2] + T.london[1]) / 2, ...mid(CITY.rio, CITY.london, 760, 1080) },
    { t: T.london[1], ...CITY.london, R: CLOSE, cy: 1200 },
    { t: T.london[2], lon: CITY.london.lon + 0.15, lat: CITY.london.lat + 0.1, R: CLOSE * 1.06, cy: 1200 },
    { t: (T.london[2] + T.tokyo[1]) / 2, ...mid(CITY.london, CITY.tokyo, 620, 1060) },
    { t: T.tokyo[1], ...CITY.tokyo, R: CLOSE, cy: 1200 },
    { t: T.tokyo[2], lon: CITY.tokyo.lon + 0.15, lat: CITY.tokyo.lat + 0.1, R: CLOSE * 1.06, cy: 1200 },
    { t: T.wide[1], lon: 45, lat: 22, R: 470, cy: 1040 },
    { t: T.home[0] + 0.55, lon: 35, lat: -38, R: 500, cy: 1040 },
    { t: T.dive[0], lon: 30, lat: -66, R: 560, cy: 1040 },
    { t: T.dive[1], lon: 30, lat: -80, R: 7000, cy: 1040, ease: easeIn },
  ];

  function camera(t) {
    let i = 0;
    while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
    const a = KEYS[i];
    const b = KEYS[i + 1];
    const p = (b.ease ?? easeInOut)(seg(t, a.t, b.t));
    const dl = ((b.lon - a.lon + 540) % 360) - 180;
    // Yakınlaşma logaritmik: uzaklaşırken ve yaklaşırken hız eşit görünür.
    const R = Math.exp(lerp(Math.log(a.R), Math.log(b.R), p));
    return { lon: a.lon + dl * p, lat: lerp(a.lat, b.lat, p), R, cy: lerp(a.cy, b.cy, p), cx: 540 };
  }

  function strokePolyline(c, pts) {
    c.beginPath();
    let open = false;
    for (const p of pts) {
      if (p.z < 0) { open = false; continue; }
      if (!open) { c.moveTo(p.x, p.y); open = true; } else c.lineTo(p.x, p.y);
    }
    c.stroke();
  }

  function drawGlobe(c, cam, t) {
    const { cx, cy, R } = cam;
    // Atmosfer parıltısı
    const glow = c.createRadialGradient(cx, cy, R * 0.95, cx, cy, R * 1.18);
    glow.addColorStop(0, 'rgba(160,220,255,0.55)');
    glow.addColorStop(1, 'rgba(160,220,255,0)');
    c.fillStyle = glow;
    c.beginPath(); c.arc(cx, cy, R * 1.18, 0, Math.PI * 2); c.fill();

    c.save();
    c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.clip();
    // Okyanus
    const sea = c.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    sea.addColorStop(0, '#A9D3F3');
    sea.addColorStop(0.55, '#7DB9EA');
    sea.addColorStop(1, '#4F8FD0');
    c.fillStyle = sea;
    c.fillRect(cx - R, cy - R, R * 2, R * 2);

    // Enlem-boylam çizgileri
    c.strokeStyle = 'rgba(255,255,255,0.16)';
    c.lineWidth = Math.max(1.5, R * 0.0025);
    for (let lon = -180; lon < 180; lon += 30) {
      const pts = [];
      for (let lat = -90; lat <= 90; lat += 4) pts.push(project(lon, lat, cam));
      strokePolyline(c, pts);
    }
    for (let lat = -60; lat <= 60; lat += 30) {
      const pts = [];
      for (let lon = -180; lon <= 180; lon += 4) pts.push(project(lon, lat, cam));
      strokePolyline(c, pts);
    }

    // Kara: önce sığ su halkası, sonra kabarık kıta, en son Antarktika.
    const shapes = [];
    for (const poly of window.LAND) {
      const pts = [];
      let visible = false;
      let south = 90;
      for (let i = 0; i < poly.length; i += 2) {
        const p = project(poly[i], poly[i + 1], cam);
        south = Math.min(south, poly[i + 1]);
        if (p.z > 0) visible = true;
        else {
          const len = Math.hypot(p.nx, p.ny) || 1;
          p.x = cx + (R * p.nx) / len;
          p.y = cy - (R * p.ny) / len;
        }
        pts.push(p);
      }
      if (visible) shapes.push({ pts, antarctica: south < -60 });
    }
    const path = (pts) => {
      c.beginPath();
      pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
      c.closePath();
    };
    c.lineJoin = 'round';
    c.fillStyle = '#A9D3F3';
    c.strokeStyle = '#A9D3F3';
    c.lineWidth = R * 0.03;
    for (const s of shapes) { path(s.pts); c.stroke(); }
    for (const s of shapes) {
      path(s.pts);
      c.fillStyle = s.antarctica ? '#FFFFFF' : '#CDEFC4';
      c.strokeStyle = c.fillStyle;
      c.lineWidth = R * 0.012;
      c.fill();
      c.stroke();
    }
    // Antarktika'nın parıltısı: ev orası.
    const homeGlow = seg(t, T.wide[1] - 0.2, T.home[0] + 0.4);
    if (homeGlow > 0) {
      c.save();
      c.globalAlpha = homeGlow * (0.6 + 0.4 * Math.sin(t * 8));
      for (const s of shapes) {
        if (!s.antarctica) continue;
        path(s.pts);
        c.strokeStyle = '#FFE58A';
        c.lineWidth = R * 0.02;
        c.stroke();
        c.fillStyle = '#FFFFFF';
        c.fill();
      }
      c.restore();
    }

    // Gölgelendirme ve parlama
    const shade = c.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.2, cx, cy, R * 1.02);
    shade.addColorStop(0, 'rgba(255,255,255,0.18)');
    shade.addColorStop(0.6, 'rgba(255,255,255,0)');
    shade.addColorStop(1, 'rgba(16,34,80,0.42)');
    c.fillStyle = shade;
    c.fillRect(cx - R, cy - R, R * 2, R * 2);
    c.restore();

    c.strokeStyle = 'rgba(255,255,255,0.7)';
    c.lineWidth = Math.max(3, R * 0.006);
    c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.stroke();
  }

  /** Yerküredeki penguenin boyu: yakın çekimde büyük, uzakta küçük. */
  const penguinSize = (R) => clamp(R * 0.115, 120, 360);

  const APPEAR = HOOK ? {} : {
    rio: T.rio[1] - 0.12,
    london: T.london[1] - 0.12,
    tokyo: T.tokyo[1] - 0.12,
    hero: T.wide[0] + 0.15,
  };
  const ORDER = ['rio', 'london', 'hero', 'tokyo'];

  function slerp(a, b, p) {
    const v = (o) => [Math.cos(o.lat * D2R) * Math.cos(o.lon * D2R), Math.cos(o.lat * D2R) * Math.sin(o.lon * D2R), Math.sin(o.lat * D2R)];
    const va = v(a);
    const vb = v(b);
    const dot = clamp(va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2], -1, 1);
    const om = Math.acos(dot);
    const s = Math.sin(om) || 1;
    const ka = Math.sin((1 - p) * om) / s;
    const kb = Math.sin(p * om) / s;
    const x = ka * va[0] + kb * vb[0];
    const y = ka * va[1] + kb * vb[1];
    const z = ka * va[2] + kb * vb[2];
    return { lon: Math.atan2(y, x) / D2R, lat: Math.asin(clamp(z, -1, 1)) / D2R };
  }

  function homeProgress(name, t) {
    const i = ORDER.indexOf(name);
    return easeInOut(seg(t, T.home[0] + 0.15 + i * 0.12, T.home[1] - 0.2 + i * 0.04));
  }

  function drawProps(c, name, x, y, S, t, p) {
    if (p <= 0) return;
    c.save();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.globalAlpha = clamp(p * 2);
    const em = (glyph, ex, ey, size, rot = 0) => {
      c.save();
      c.translate(ex, ey);
      c.rotate(rot);
      c.font = `${size * easeOutBack(p)}px "Apple Color Emoji"`;
      c.fillText(glyph, 0, 0);
      c.restore();
    };
    const k = easeOutBack(p);
    if (name === 'rio') {
      // Kavurucu güneş: dönen ışınlar ve sıcak hale.
      const sx = x + S * 0.8;
      const sy = y - S * 1.4;
      const sr = S * 0.26 * k;
      const halo = c.createRadialGradient(sx, sy, sr * 0.5, sx, sy, sr * 2.6);
      halo.addColorStop(0, 'rgba(255,201,60,0.55)');
      halo.addColorStop(1, 'rgba(255,201,60,0)');
      c.fillStyle = halo;
      c.beginPath(); c.arc(sx, sy, sr * 2.6, 0, Math.PI * 2); c.fill();
      c.save();
      c.translate(sx, sy);
      c.rotate(t * 0.8);
      c.fillStyle = '#FF8A3D';
      for (let i = 0; i < 10; i++) {
        c.rotate((Math.PI * 2) / 10);
        c.beginPath();
        c.moveTo(-sr * 0.22, -sr * 1.15);
        c.lineTo(0, -sr * 1.75);
        c.lineTo(sr * 0.22, -sr * 1.15);
        c.fill();
      }
      c.restore();
      c.fillStyle = '#FFC93C';
      c.beginPath(); c.arc(sx, sy, sr, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#FF8A3D';
      c.lineWidth = sr * 0.12;
      c.stroke();
      const drip = (t * 1.6) % 1;
      c.save();
      c.globalAlpha *= 1 - drip;
      em('💦', x - S * 0.52, y - S * 0.98 + drip * S * 0.3, S * 0.3);
      c.restore();
    } else if (name === 'london') {
      // Yağmur bulutu
      const bx = x - S * 0.08;
      const by = y - S * 1.45;
      const u = S * 0.2 * k;
      c.fillStyle = '#8EA3BE';
      for (const [dx, dy, r] of [[-1.3, 0.35, 0.75], [-0.4, -0.15, 1.05], [0.7, 0.1, 0.9], [1.5, 0.45, 0.65]]) {
        c.beginPath(); c.arc(bx + dx * u, by + dy * u + u * 0.12, r * u, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = '#C9D6E6';
      for (const [dx, dy, r] of [[-1.3, 0.35, 0.75], [-0.4, -0.15, 1.05], [0.7, 0.1, 0.9], [1.5, 0.45, 0.65]]) {
        c.beginPath(); c.arc(bx + dx * u, by + dy * u, r * u, 0, Math.PI * 2); c.fill();
      }
      c.strokeStyle = 'rgba(90,150,230,0.9)';
      c.lineWidth = S * 0.018;
      c.lineCap = 'round';
      const r = rng(5);
      for (let i = 0; i < 9; i++) {
        const rx = x - S * 0.38 + r() * S * 0.56;
        const ry = y - S * 1.2 + ((r() + t * 2.2) % 1) * S * 0.5;
        c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx - S * 0.03, ry + S * 0.09); c.stroke();
      }
      em('☕', x + S * 0.66, y - S * 0.16, S * 0.4);
    } else if (name === 'tokyo') {
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.9 + i / 3) % 1;
        c.save();
        c.globalAlpha *= Math.sin(k * Math.PI);
        em(i % 2 ? '🎵' : '🎶', x + (i - 1) * S * 0.6 + Math.sin(k * 6) * S * 0.08, y - S * 0.9 - k * S * 0.7, S * 0.38);
        c.restore();
      }
    }
    c.restore();
  }

  function drawWorld(c, t) {
    skyNight(c, t);
    const cam = camera(t);
    drawGlobe(c, cam, t);
    const S = penguinSize(cam.R);
    const diving = seg(t, T.dive[0], T.dive[0] + 0.25);

    // Eve dönüş izleri
    if (t > T.home[0]) {
      c.save();
      c.setLineDash([S * 0.16, S * 0.14]);
      c.lineCap = 'round';
      c.strokeStyle = 'rgba(255,255,255,0.9)';
      c.lineWidth = Math.max(4, S * 0.06);
      c.globalAlpha = 1 - diving;
      for (const name of ORDER) {
        const p = homeProgress(name, t);
        if (p <= 0) continue;
        const pts = [];
        for (let k = 0; k <= 30; k++) pts.push(project(...lonlat(slerp(CITY[name], HOME[name], (p * k) / 30)), cam));
        strokePolyline(c, pts);
      }
      c.restore();
    }

    // Penguenler: arkadakiler önce.
    const list = ORDER.map((name) => {
      const p = homeProgress(name, t);
      const at = p > 0 ? slerp(CITY[name], HOME[name], p) : CITY[name];
      return { name, p, at, pos: project(at.lon, at.lat, cam) };
    }).sort((a, b) => a.pos.y - b.pos.y);

    for (const { name, p, pos } of list) {
      const appear = seg(t, APPEAR[name], APPEAR[name] + 0.35);
      if (appear <= 0 || pos.z < 0.12) continue;
      const fade = seg(pos.z, 0.12, 0.35) * (1 - diving);
      if (fade <= 0) continue;
      const sprite = name;
      c.save();
      c.globalAlpha = fade;
      // Gölge
      c.fillStyle = 'rgba(16,30,64,0.25)';
      c.beginPath(); c.ellipse(pos.x, pos.y, S * 0.32, S * 0.08, 0, 0, Math.PI * 2); c.fill();
      if (p > 0 && p < 1) {
        // Kayıyor: ekrandaki gidiş yönüne göre kalıp seçilir.
        const ahead = slerp(CITY[name], HOME[name], Math.min(1, p + 0.02));
        const q = project(ahead.lon, ahead.lat, cam);
        const dx = q.x - pos.x;
        const dy = q.y - pos.y;
        let dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : name === 'hero' ? 'up' : 'down';
        const frame = Math.floor(t * 25 + ORDER.indexOf(name) * 4) % 15;
        drawSprite(c, `${sprite}-slide-${dir}-${pad(frame)}`, pos.x, pos.y - S * 0.3, S, { anchor: 'center' });
      } else if (p >= 1) {
        const frame = Math.floor(t * 25 + ORDER.indexOf(name) * 7) % 26;
        drawSprite(c, `${sprite}-dance-${pad(frame)}`, pos.x, pos.y, S);
      } else {
        // Şehirde: yukarıdan düşüp yere oturur.
        const land = easeOutBack(appear);
        const fall = (1 - easeOut(appear)) * S * 1.4;
        const squash = Math.exp(-(t - APPEAR[name] - 0.25) * 9) * Math.sin((t - APPEAR[name]) * 30);
        const idle = name === 'hero' ? 'hero-idle-surprised' : `${sprite}-idle`;
        drawSprite(c, idle, pos.x, pos.y - fall, S * Math.min(land, 1.05), {
          sx: 1 + (appear >= 1 ? 0.06 * squash : 0),
          sy: 1 - (appear >= 1 ? 0.06 * squash : 0),
        });
        if (name !== 'hero') {
          const close = seg(cam.R, 1500, 2600);
          drawProps(c, name, pos.x, pos.y - fall, S, t, appear * close);
        }
      }
      c.restore();
    }

    // Altyazılar
    const cityCaption = (name, span) => {
      const [, arrive, leave] = span;
      iceCaption(c, TX[name], 540, 330, seg(t, arrive - 0.05, arrive + 0.25), 1 - seg(t, leave - 0.12, leave));
    };
    cityCaption('rio', T.rio);
    cityCaption('london', T.london);
    cityCaption('tokyo', T.tokyo);
    iceCaption(c, TX.wide, 540, 330, seg(t, T.wide[1] - 0.3, T.wide[1]), 1 - seg(t, T.dive[0] + 0.05, T.dive[0] + 0.2));

    snow(c, t, 0.55, 40, 9);
    // Dalış: beyaza açılır.
    const white = seg(t, T.dive[1] - 0.22, T.dive[1]);
    if (white > 0) {
      c.fillStyle = `rgba(255,255,255,${white})`;
      c.fillRect(0, 0, W, H);
    }
  }
  const lonlat = (o) => [o.lon, o.lat];

  // ───────────────────────────── 3: oynanış ─────────────────────────────
  function drawClipFrame(c, clip, t, dx = 0) {
    const frame = Math.max(1, Math.floor((t - clip.start + clip.from) * FPS) + 1);
    const im = image(`${ASSETS}/clips/${LANG}/${clip.name}/${pad(frame, 4)}.jpg`);
    if (!im.complete || !im.naturalWidth) return;
    // Genişliğe sığdır, fazla yüksekliği ortadan kırp.
    const k = W / im.naturalWidth;
    const h = im.naturalHeight * k;
    const y = (H - h) / 2 + (clip.dy ?? 0);
    if (!HOOK) {
      c.drawImage(im, dx, y, W, h);
      return;
    }
    c.save();
    c.filter = 'blur(28px)';
    c.drawImage(im, dx - 60, y - 60, W + 120, h + 120);
    c.restore();
    c.fillStyle = 'rgba(228,241,251,0.35)';
    c.fillRect(dx, 0, W, H);
    const s = HOOK_SCALE;
    c.save();
    c.shadowColor = 'rgba(16,30,64,0.18)';
    c.shadowBlur = 30;
    c.beginPath(); c.roundRect(dx + 540 - 540 * s, HOOK_TOP - 405 * s, W * s, h * s, 40); c.clip();
    c.drawImage(im, dx + 540 - 540 * s, HOOK_TOP - 405 * s, W * s, h * s);
    c.restore();
  }

  function drawPlay(c, t) {
    const i = CLIPS.findIndex((clip) => t >= clip.start && t < clip.end);
    const clip = CLIPS[Math.max(0, i)];
    c.fillStyle = '#E4F1FB';
    c.fillRect(0, 0, W, H);
    // Klip geçişi: yenisi sağdan hızla iter.
    const push = i > 0 ? easeOut(seg(t, clip.start, clip.start + 0.22)) : 1;
    if (push < 1) {
      const prev = CLIPS[i - 1];
      drawClipFrame(c, prev, Math.min(t, prev.end - 0.01), -push * W * 0.35);
      c.fillStyle = `rgba(255,255,255,${push * 0.8})`;
      c.fillRect(0, 0, W, H);
    }
    c.save();
    if (push < 1) {
      c.translate((1 - push) * W, 0);
    }
    drawClipFrame(c, clip, t);
    c.restore();

    // Kenar kararması: altyazı daha iyi okunur.
    const v = c.createLinearGradient(0, 0, 0, 560);
    v.addColorStop(0, 'rgba(16,30,64,0.32)');
    v.addColorStop(1, 'rgba(16,30,64,0)');
    c.fillStyle = v;
    c.fillRect(0, 0, W, 560);

    const n = Math.max(0, i);
    const appear = HOOK && n === 0 ? 1 : seg(t, clip.start + 0.12, clip.start + 0.42);
    iceCaption(c, TX.clips[n], 540, HOOK ? 420 : 330, appear, 1 - seg(t, clip.end - 0.1, clip.end));

    // Dalıştan gelen beyaz açılır (kısa sürümde yok: ilk kare oyunun kendisi).
    const white = HOOK ? 0 : 1 - seg(t, T.play[0], T.play[0] + 0.25);
    if (white > 0) {
      c.fillStyle = `rgba(255,255,255,${white})`;
      c.fillRect(0, 0, W, H);
    }
  }

  // ───────────────────────────── 4: kapanış ─────────────────────────────
  const DANCERS = [
    { sprite: 'paris', x: 150, y: 1585, size: 230 },
    { sprite: 'rio', x: 330, y: 1545, size: 250 },
    { sprite: 'tokyo', x: 750, y: 1545, size: 250 },
    { sprite: 'london', x: 930, y: 1585, size: 230 },
    { sprite: 'hero', x: 540, y: 1600, size: 330 },
  ];
  const drawEnd = (c, t) => window.KIT.drawEndCard(c, t, { e0: T.end[0], TX, dancers: DANCERS });

  // ───────────────────────────── kare ─────────────────────────────
  function draw(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.filter = 'none';
    ctx.clearRect(0, 0, W, H);
    if (HOOK) {
      if (t < T.end[0]) {
        drawPlay(ctx, t);
        window.KIT.brandBar(ctx, LANG);
      } else drawEnd(ctx, t);
    } else if (t < T.shatter) {
      drawHook(ctx, t);
      snow(ctx, t, 0.7, 50, 5);
    } else if (t < T.dive[1]) {
      drawWorld(ctx, t);
      if (t < T.hookEnd) drawShards(ctx, t);
    } else if (t < T.end[0]) {
      drawPlay(ctx, t);
    } else {
      drawEnd(ctx, t);
    }
  }

  window.render = window.KIT.makeRender(draw);

  window.loadPromo = async function loadPromo() {
    await new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = `${window.KIT.ASSETS}/land.js`;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
    await window.KIT.loadFonts();
    return true;
  };
})();
