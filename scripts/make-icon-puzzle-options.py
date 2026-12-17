#!/usr/bin/env python3
"""
"Bulmaca" ikon taslakları (geliştirici aracı; Pillow gerekir). Mevcut ikon yalnızca
sevimli bir penguen gösteriyor; bu taslaklar oyunun bulmaca olduğunu anlatır: buz
karoları, iglo, kaya ve penguenin kayacağı yol.

  python3 scripts/make-icon-puzzle-options.py  → store-previews/icon-options/P*-*.png

Uygulamaya BAĞLI DEĞİL: assets/icon.png değişmez (kullanıcı 2026-12-17'de yalnızca taslak istedi).
"""
import math
from PIL import Image, ImageDraw, ImageFilter

SP = "store-previews/promo-work/sprites/"
OUT = "store-previews/icon-options/"
N, S = 1024, 3  # S: kenar yumuşatma için büyütme katsayısı


def gradient(c1, c2, c3):
    im = Image.new("RGB", (N, N)); px = im.load()
    for y in range(N):
        for x in range(N):
            t = (x + y) / (2 * N)
            a, b, k = (c1, c2, t * 2) if t < 0.5 else (c2, c3, (t - 0.5) * 2)
            px[x, y] = tuple(int(a[i] + (b[i] - a[i]) * k) for i in range(3))
    return im.convert("RGBA")


def layer(draw_fn, blur=0):
    big = Image.new("RGBA", (N * S, N * S))
    draw_fn(ImageDraw.Draw(big))
    out = big.resize((N, N), Image.LANCZOS)
    return out.filter(ImageFilter.GaussianBlur(blur)) if blur else out


def sc(*v):
    return tuple(int(x * S) for x in v)


def board(im, n, margin, gap, pad):
    """n×n buz tahtası; karo merkezlerini ve karo boyunu döndürür."""
    size = (N - 2 * margin - 2 * pad - (n - 1) * gap) / n
    def draw_shadow(d):
        d.rounded_rectangle(sc(margin, margin + 18, N - margin, N - margin + 18), int(70 * S), fill=(20, 50, 140, 110))
    im.alpha_composite(layer(draw_shadow, 16))
    def draw(d):
        d.rounded_rectangle(sc(margin, margin, N - margin, N - margin), int(70 * S), fill=(255, 255, 255, 255))
        for r in range(n):
            for c in range(n):
                x = margin + pad + c * (size + gap); y = margin + pad + r * (size + gap)
                base = (207, 236, 252) if (r + c) % 2 == 0 else (188, 226, 249)
                d.rounded_rectangle(sc(x, y, x + size, y + size), int(34 * S), fill=base + (255,))
                # buz parlaması
                d.line(sc(x + size * 0.16, y + size * 0.30, x + size * 0.34, y + size * 0.14), fill=(255, 255, 255, 190), width=int(9 * S))
                d.line(sc(x + size * 0.30, y + size * 0.34, x + size * 0.40, y + size * 0.25), fill=(255, 255, 255, 150), width=int(7 * S))
    im.alpha_composite(layer(draw))
    centers = [[(margin + pad + c * (size + gap) + size / 2, margin + pad + r * (size + gap) + size / 2) for c in range(n)] for r in range(n)]
    return centers, size


def igloo(im, cx, cy, w):
    h = w * 0.74; x0, x1 = cx - w / 2, cx + w / 2; base = cy + h * 0.46
    def shadow(d): d.ellipse(sc(x0 - 6, base - w * 0.08, x1 + 6, base + w * 0.10), fill=(30, 60, 140, 90))
    im.alpha_composite(layer(shadow, 8))
    def draw(d):
        d.pieslice(sc(x0, base - h, x1, base + h), 180, 360, fill=(250, 253, 255, 255), outline=(120, 170, 225, 255), width=int(7 * S))
        d.line(sc(x0, base, x1, base), fill=(120, 170, 225, 255), width=int(7 * S))
        for k in (0.34, 0.66):  # tuğla sıraları
            yy = base - h * k; half = (w / 2) * math.sqrt(max(0, 1 - k * k))
            d.line(sc(cx - half + 6, yy, cx + half - 6, yy), fill=(170, 205, 240, 255), width=int(5 * S))
        dw = w * 0.30
        d.pieslice(sc(cx - dw / 2, base - dw * 1.15, cx + dw / 2, base + dw * 1.15 - dw * 1.15 + dw * 0.9), 180, 360, fill=(46, 76, 150, 255))
        d.rectangle(sc(cx - dw / 2, base - dw * 0.13, cx + dw / 2, base), fill=(46, 76, 150, 255))
        # bayrak
        fx = cx + w * 0.20; fy = base - h * 0.80
        d.line(sc(fx, fy, fx, fy - w * 0.36), fill=(90, 100, 130, 255), width=int(7 * S))
        d.polygon(sc(fx, fy - w * 0.36, fx + w * 0.26, fy - w * 0.27, fx, fy - w * 0.17), fill=(255, 84, 112, 255))
    im.alpha_composite(layer(draw))


def rock(im, cx, cy, w):
    def shadow(d): d.ellipse(sc(cx - w * 0.5, cy + w * 0.20, cx + w * 0.5, cy + w * 0.40), fill=(30, 60, 140, 90))
    im.alpha_composite(layer(shadow, 8))
    def draw(d):
        pts = [(-0.46, 0.30), (-0.36, -0.10), (-0.12, -0.34), (0.18, -0.30), (0.42, -0.02), (0.46, 0.30)]
        d.polygon([sc(cx + x * w, cy + y * w) for x, y in pts], fill=(124, 140, 168, 255))
        snow = [(-0.33, -0.12), (-0.12, -0.34), (0.18, -0.30), (0.36, -0.10), (0.20, -0.04), (0.06, -0.14), (-0.08, -0.03), (-0.20, -0.13)]
        d.polygon([sc(cx + x * w, cy + y * w) for x, y in snow], fill=(255, 255, 255, 255))
        d.polygon([sc(cx + x * w, cy + y * w) for x, y in [(0.06, -0.14), (0.42, -0.02), (0.46, 0.30), (0.16, 0.30)]], fill=(104, 120, 150, 120))
    im.alpha_composite(layer(draw))


def path(im, pts, color=(255, 176, 32), width=30, dash=46, gap=34):
    """Kesikli yol + ok ucu: penguenin kayacağı rota."""
    def draw(d):
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            L = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / L, (y1 - y0) / L; t = 0
            last = (x1, y1) == pts[-1]
            end = L - (width * 1.6 if last else 0)
            while t < end:
                e = min(t + dash, end)
                d.line(sc(x0 + ux * t, y0 + uy * t, x0 + ux * e, y0 + uy * e), fill=color + (255,), width=int(width * S))
                for px_, py_ in ((x0 + ux * t, y0 + uy * t), (x0 + ux * e, y0 + uy * e)):
                    d.ellipse(sc(px_ - width / 2, py_ - width / 2, px_ + width / 2, py_ + width / 2), fill=color + (255,))
                t += dash + gap
        (x0, y0), (x1, y1) = pts[-2], pts[-1]
        L = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / L, (y1 - y0) / L; a = width * 1.9
        bx, by = x1 - ux * a * 1.1, y1 - uy * a * 1.1
        d.polygon([sc(x1, y1), sc(bx - uy * a, by + ux * a), sc(bx + uy * a, by - ux * a)], fill=color + (255,))
    sh = layer(draw).filter(ImageFilter.GaussianBlur(5))
    dark = Image.new("RGBA", im.size, (150, 80, 0, 0)); dark.putalpha(sh.getchannel("A").point(lambda v: int(v * 0.45)))
    im.alpha_composite(dark, (0, 8)); im.alpha_composite(layer(draw))


def penguin(im, name, height, cx, feet):
    sp = Image.open(SP + name + ".png").convert("RGBA")
    k = height / 819  # kalıpta penguen 423–1242 px arası
    sp = sp.resize((int(1620 * k), int(1620 * k)), Image.LANCZOS)
    def shadow(d): d.ellipse(sc(cx - height * 0.34, feet - height * 0.05, cx + height * 0.34, feet + height * 0.06), fill=(20, 40, 120, 110))
    im.alpha_composite(layer(shadow, 10))
    im.alpha_composite(sp, (int(cx - 810 * k), int(feet - 1242 * k)))


def bg():
    im = gradient((143, 227, 245), (79, 168, 255), (91, 123, 255))
    return im


# P1: 3×3 tahta. Penguen sol altta, kaya ortada, iglo sağ üstte; yol sağa kayıp yukarı döner.
im = bg(); c, t = board(im, 3, 62, 14, 22)
rock(im, *c[1][1], t * 0.86)
igloo(im, c[0][2][0], c[0][2][1] + 6, t * 0.88)
path(im, [(c[2][0][0] + t * 0.52, c[2][0][1] + 20), (c[2][2][0], c[2][2][1] + 20), (c[2][2][0], c[0][2][1] + t * 0.62)])
penguin(im, "hero-idle-excited", t * 1.42, c[2][0][0] + 8, c[2][0][1] + t * 0.44)
im.convert("RGB").save(OUT + "P1-tahta-3x3.png")

# P2: 2×2 yakın plan. Küçük boyda daha okunur: büyük penguen, iglo ve aradaki ok.
im = bg(); c, t = board(im, 2, 56, 16, 24)
igloo(im, c[0][1][0], c[0][1][1] + 4, t * 0.80)
rock(im, c[0][0][0], c[0][0][1] + 4, t * 0.62)
path(im, [(c[1][0][0] + t * 0.50, c[1][0][1] + 30), (c[1][1][0] + 10, c[1][1][1] + 30), (c[1][1][0] + 10, c[0][1][1] + t * 0.55)], width=36, dash=54, gap=40)
penguin(im, "hero-idle-excited", t * 1.30, c[1][0][0] + 6, c[1][0][1] + t * 0.45)
im.convert("RGB").save(OUT + "P2-tahta-2x2.png")

# P3: P2'nin kayarken hali (hareket = mekanik), penguen sağa bakıyor.
im = bg(); c, t = board(im, 2, 56, 16, 24)
igloo(im, c[0][1][0], c[0][1][1] + 4, t * 0.80)
rock(im, c[0][0][0], c[0][0][1] + 4, t * 0.62)
path(im, [(c[1][0][0] + t * 0.50, c[1][0][1] + 30), (c[1][1][0] + 10, c[1][1][1] + 30), (c[1][1][0] + 10, c[0][1][1] + t * 0.55)], width=36, dash=54, gap=40)
penguin(im, "hero-slide-right-04", t * 1.30, c[1][0][0] + 6, c[1][0][1] + t * 0.45)
im.convert("RGB").save(OUT + "P3-tahta-kayarken.png")

# Karşılaştırma: mevcut ikon + üç taslak, büyük ve ana ekran boyunda (120 px).
names = ["D5-noel-sapkasi", "P1-tahta-3x3", "P2-tahta-2x2", "P3-tahta-kayarken"]
sheet = Image.new("RGB", (4 * 440 + 40, 700), (245, 247, 250))
for i, n in enumerate(names):
    ic = Image.open(OUT + n + ".png").convert("RGBA")
    for size, y in ((400, 40), (120, 500)):
        m = Image.new("L", (size * 4, size * 4), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, size * 4, size * 4), int(size * 4 * 0.225), fill=255)
        small = ic.resize((size, size), Image.LANCZOS); small.putalpha(m.resize((size, size), Image.LANCZOS))
        sheet.paste(small, (40 + i * 440 + (400 - size) // 2, y), small)
sheet.save(OUT + "karsilastirma-bulmaca.png")
