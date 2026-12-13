#!/usr/bin/env python3
"""
İkon alternatifleri (geliştirici aracı; Pillow gerekir). Tanıtım videolarının kostümlü
penguen çizimleriyle (store-previews/promo-work/sprites) 1024×1024 ikonlar üretir.

  python3 scripts/make-icon-options.py   → store-previews/icon-options/<harf>-<ad>.png

1.3.1'den itibaren uygulama ikonu "D-mevcut-yakin" (kullanıcı 2026-12-13'te seçti).
"""
import math,random,sys
from PIL import Image,ImageDraw,ImageFilter
SP="store-previews/promo-work/sprites/"
OUT="store-previews/icon-options/"
N=1024
def grad(c1,c2,c3=None,radial=False):
    im=Image.new("RGB",(N,N));px=im.load()
    for y in range(N):
        for x in range(N):
            t=(math.hypot(x-N*0.5,y-N*0.42)/(N*0.75)) if radial else (x+y)/(2*N)
            t=min(1,t)
            if c3:
                a,b,k=(c1,c2,t*2) if t<0.5 else (c2,c3,(t-0.5)*2)
            else: a,b,k=c1,c2,t
            px[x,y]=tuple(int(a[i]+(b[i]-a[i])*k) for i in range(3))
    return im
def dots(im,n,seed,col=(255,255,255),alpha=(60,170),r=(4,12)):
    rnd=random.Random(seed);ov=Image.new("RGBA",im.size);d=ImageDraw.Draw(ov)
    for _ in range(n):
        x,y=rnd.random()*N,rnd.random()*N;rr=rnd.uniform(*r)
        d.ellipse((x-rr,y-rr,x+rr,y+rr),fill=col+(rnd.randint(*alpha),))
    im.paste(ov,(0,0),ov)
def snowhill(im,col=(240,248,255),y=0.86):
    ov=Image.new("RGBA",im.size);d=ImageDraw.Draw(ov)
    d.ellipse((-N*0.4,N*y,N*1.4,N*1.9),fill=col+(255,))
    im.paste(ov,(0,0),ov)
def glow(im,col,r=0.36,cy=0.5,a=110):
    ov=Image.new("RGBA",im.size);d=ImageDraw.Draw(ov)
    R=N*r;d.ellipse((N/2-R,N*cy-R,N/2+R,N*cy+R),fill=col+(a,))
    im.paste(ov.filter(ImageFilter.GaussianBlur(60)),(0,0),ov.filter(ImageFilter.GaussianBlur(60)))
def penguin(im,name,scale,cx,feet,rot=0,shadow=True):
    sp=Image.open(SP+name+".png").convert("RGBA")
    k=scale/900;sp=sp.resize((int(1620*k),int(1620*k)),Image.LANCZOS)
    if rot: sp=sp.rotate(rot,resample=Image.BICUBIC)
    # kalıpta ayaklar 1260 px, merkez 810
    x=int(cx-810*k);y=int(feet-1260*k)
    if shadow:
        sh=Image.new("RGBA",im.size);d=ImageDraw.Draw(sh)
        d.ellipse((cx-scale*0.36,feet-scale*0.05,cx+scale*0.36,feet+scale*0.05),fill=(20,30,80,70))
        im.paste(sh.filter(ImageFilter.GaussianBlur(14)),(0,0),sh.filter(ImageFilter.GaussianBlur(14)))
    im.paste(sp,(x,y),sp)
def aurora(im):
    ov=Image.new("RGBA",im.size);d=ImageDraw.Draw(ov)
    for i,(c,yy) in enumerate([((80,255,190),0.22),((120,200,255),0.30),((190,120,255),0.36)]):
        pts=[(x,N*yy+math.sin(x/140+i)*50) for x in range(-50,N+60,20)]
        d.line(pts,fill=c+(120,),width=70)
    im.paste(ov.filter(ImageFilter.GaussianBlur(30)),(0,0),ov.filter(ImageFilter.GaussianBlur(30)))
def save(im,name): im.save(OUT+name+".png")

# A: Yıldız kombini, sıcak gün batımı (mağazadaki mavi ikonlardan ayrışır)
im=grad((255,196,90),(255,120,110),(214,80,160));glow(im,(255,240,200),0.4,0.55,140);dots(im,40,1);snowhill(im,(255,236,240))
penguin(im,"look-star-happy",900,512,1010);save(im,"A-yildiz-gunbatimi")
# B: Büyücü, gece ve kutup ışığı
im=grad((20,24,70),(52,40,120),(30,90,160));aurora(im);dots(im,70,2,alpha=(90,230),r=(2,6));snowhill(im,(205,220,255))
penguin(im,"look-wizard-excited",880,512,1010);save(im,"B-buyucu-gece")
# C: Kraliyet, nane yeşili
im=grad((150,240,215),(40,200,170),(20,140,150));glow(im,(255,255,255),0.38,0.52,120);dots(im,40,3);snowhill(im)
penguin(im,"look-royal-happy",900,512,1010);save(im,"C-kral-nane")
# D: Mevcut kahraman, yakın plan, buz mavisi (yazısız, penguen kareyi doldurur)
im=grad((143,227,245),(79,168,255),(91,123,255));glow(im,(255,255,255),0.40,0.55,110);dots(im,45,4);snowhill(im)
penguin(im,"hero-idle-excited",1000,512,1060);save(im,"D-mevcut-yakin")
# E: Parti, pembe-mor
im=grad((255,170,210),(190,120,255),(110,110,255));glow(im,(255,255,255),0.38,0.52,110)
rnd=random.Random(5);ov=ImageDraw.Draw(im)
for _ in range(45):
    x,y=rnd.random()*N,rnd.random()*N*0.8;c=rnd.choice([(255,201,60),(46,134,245),(34,197,139),(255,84,112),(255,255,255)])
    ov.rounded_rectangle((x,y,x+22,y+10),4,fill=c)
snowhill(im,(250,240,255));penguin(im,"look-party-excited",900,512,1010);save(im,"E-parti")
# F: Viking, kayarken (oyunun mekaniği), soğuk lacivert-turkuaz
im=grad((120,230,255),(40,140,230),(30,70,170));dots(im,50,6);snowhill(im,(230,245,255),0.82)
d=ImageDraw.Draw(im)
for i,yy in enumerate([620,700,780]): d.rounded_rectangle((60,yy,330-i*40,yy+26),13,fill=(255,255,255))
penguin(im,"look-viking-happy",880,560,1000,rot=-8);save(im,"F-viking-kayma")


# ───────────── D'nin aksesuarlı türevleri (penguen aynı, başında küçük bir aksesuar) ─────────────
def accessory(base, draw_fn, name):
    """draw_fn(d, s): 4 kat büyük saydam katmana çizer (s = 4); sonuç küçültülüp ikonun üstüne konur."""
    s = 4
    layer = Image.new("RGBA", (N * s, N * s))
    draw_fn(ImageDraw.Draw(layer), s, layer)
    layer = layer.resize((N, N), Image.LANCZOS)
    im = base.copy().convert("RGBA")
    im.alpha_composite(layer)
    im.convert("RGB").save(OUT + name + ".png")


def _rot(points, cx, cy, deg):
    a = math.radians(deg)
    return [(cx + (x - cx) * math.cos(a) - (y - cy) * math.sin(a), cy + (x - cx) * math.sin(a) + (y - cy) * math.cos(a)) for x, y in points]


def beanie(d, s, layer):
    # Başın tepesine yana yatık turuncu bere: kubbe, kıvrık kenar, ponpon.
    cx, cy, tilt = 495 * s, 215 * s, -12
    hat = Image.new("RGBA", layer.size)
    h = ImageDraw.Draw(hat)
    h.pieslice((cx - 250 * s, cy - 150 * s, cx + 250 * s, cy + 150 * s), 180, 360, fill=(255, 138, 61))
    for i in range(-4, 5):
        x = cx + i * 50 * s
        h.line((x, cy - 4 * s, x + (i * 8) * s, cy - 120 * s + abs(i) * 14 * s), fill=(229, 108, 36), width=10 * s)
    h.rounded_rectangle((cx - 270 * s, cy - 30 * s, cx + 270 * s, cy + 45 * s), 36 * s, fill=(255, 241, 199))
    h.ellipse((cx - 60 * s, cy - 210 * s, cx + 60 * s, cy - 90 * s), fill=(255, 255, 255))
    hat = hat.rotate(-tilt, center=(cx, cy), resample=Image.BICUBIC)
    layer.alpha_composite(hat)


def earmuffs(d, s, layer):
    # Pembe kulak ısıtıcı: başın üstünden geçen bant ve iki yanda tüylü yuvarlaklar.
    d.arc((225 * s, 120 * s, 800 * s, 640 * s), 200, 340, fill=(255, 84, 112), width=34 * s)
    for x in (238, 786):
        d.ellipse(((x - 72) * s, 330 * s, (x + 72) * s, 474 * s), fill=(255, 84, 112))
        d.ellipse(((x - 50) * s, 352 * s, (x + 50) * s, 452 * s), fill=(255, 179, 196))


def star_clip(d, s, layer):
    # Başın sağ üstünde sarı yıldız toka ve küçük bir parıltı.
    def star(cx, cy, r, fill):
        pts = []
        for i in range(10):
            a = -math.pi / 2 + i * math.pi / 5
            rr = r if i % 2 == 0 else r * 0.45
            pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
        d.polygon(_rot(pts, cx, cy, 14), fill=fill)
    star(705 * s, 225 * s, 92 * s, (242, 165, 0))
    star(700 * s, 218 * s, 80 * s, (255, 201, 60))
    d.ellipse((676 * s, 196 * s, 706 * s, 226 * s), fill=(255, 241, 199))
    star(800 * s, 140 * s, 26 * s, (255, 255, 255))


def bow(d, s, layer):
    # Başın sağ üstünde kırmızı fiyonk.
    cx, cy = 690 * s, 215 * s
    d.polygon(_rot([(cx, cy), (cx - 120 * s, cy - 80 * s), (cx - 130 * s, cy + 70 * s)], cx, cy, 15), fill=(255, 84, 112))
    d.polygon(_rot([(cx, cy), (cx + 120 * s, cy - 80 * s), (cx + 130 * s, cy + 70 * s)], cx, cy, 15), fill=(255, 84, 112))
    d.ellipse((cx - 38 * s, cy - 38 * s, cx + 38 * s, cy + 38 * s), fill=(212, 48, 77))


if __name__ == "__main__" and "--accessories" in sys.argv:
    base = Image.open(OUT + "D-mevcut-yakin.png")
    accessory(base, beanie, "D1-bere")
    accessory(base, earmuffs, "D2-kulaklik")
    accessory(base, star_clip, "D3-yildiz-toka")
    accessory(base, bow, "D4-fiyonk")


# ───────────── İkinci tur aksesuarlar (ölçüler: baş tepesi ~(529,133), gözler (465,467) ve (695,475)) ─────────────
def _layer(layer):
    return Image.new("RGBA", layer.size), None


def santa(d, s, layer):
    # Noel şapkası: kırmızı külah sağa sarkar, beyaz kenar ve ponpon.
    hat = Image.new("RGBA", layer.size)
    h = ImageDraw.Draw(hat)
    h.polygon([(300 * s, 230 * s), (760 * s, 230 * s), (640 * s, 60 * s), (520 * s, 20 * s), (420 * s, 70 * s)], fill=(226, 54, 70))
    h.polygon([(640 * s, 60 * s), (520 * s, 20 * s), (760 * s, 120 * s), (840 * s, 230 * s)], fill=(200, 40, 58))
    h.rounded_rectangle((280 * s, 205 * s, 780 * s, 275 * s), 36 * s, fill=(255, 255, 255))
    h.ellipse((805 * s, 205 * s, 885 * s, 285 * s), fill=(255, 255, 255))
    layer.alpha_composite(hat.rotate(8, center=(530 * s, 230 * s), resample=Image.BICUBIC))


def crown(d, s, layer):
    # Başın tepesinde küçük, yana yatık altın taç.
    pts = [(420, 175), (430, 70), (480, 125), (530, 45), (580, 125), (630, 70), (640, 175)]
    hat = Image.new("RGBA", layer.size)
    h = ImageDraw.Draw(hat)
    h.polygon([(x * s, y * s) for x, y in pts], fill=(255, 201, 60))
    h.rectangle((420 * s, 150 * s, 640 * s, 180 * s), fill=(242, 165, 0))
    for x, c in ((470, (255, 84, 112)), (530, (46, 134, 245)), (590, (34, 197, 139))):
        h.ellipse(((x - 14) * s, 151 * s, (x + 14) * s, 179 * s), fill=c)
    for x, y in ((430, 70), (530, 45), (630, 70)):
        h.ellipse(((x - 16) * s, (y - 16) * s, (x + 16) * s, (y + 16) * s), fill=(255, 241, 199))
    layer.alpha_composite(hat.rotate(-10, center=(530 * s, 170 * s), resample=Image.BICUBIC))


def propeller(d, s, layer):
    # Pervaneli şapka: dört renkli kubbe, tepede pervane.
    cx, cy = 529 * s, 225 * s
    cols = [(255, 84, 112), (255, 201, 60), (34, 197, 139), (46, 134, 245)]
    for i, c in enumerate(cols):
        d.pieslice((cx - 260 * s, cy - 170 * s, cx + 260 * s, cy + 170 * s), 180 + i * 45, 225 + i * 45, fill=c)
    d.rounded_rectangle((cx - 270 * s, cy - 18 * s, cx + 270 * s, cy + 30 * s), 24 * s, fill=(26, 35, 64))
    d.line((cx, cy - 170 * s, cx, cy - 215 * s), fill=(26, 35, 64), width=14 * s)
    d.ellipse((cx - 150 * s, cy - 240 * s, cx - 10 * s, cy - 200 * s), fill=(255, 84, 112))
    d.ellipse((cx + 10 * s, cy - 240 * s, cx + 150 * s, cy - 200 * s), fill=(46, 134, 245))
    d.ellipse((cx - 18 * s, cy - 236 * s, cx + 18 * s, cy - 204 * s), fill=(255, 201, 60))


def headphones(d, s, layer):
    # Turuncu kulaklık: başın üstünde bant, iki yanda yastıklar.
    d.arc((215 * s, 95 * s, 845 * s, 660 * s), 195, 345, fill=(26, 35, 64), width=40 * s)
    d.arc((215 * s, 95 * s, 845 * s, 660 * s), 200, 340, fill=(255, 138, 61), width=26 * s)
    for x in (232, 828):
        d.rounded_rectangle(((x - 62) * s, 320 * s, (x + 62) * s, 500 * s), 50 * s, fill=(255, 138, 61))
        d.rounded_rectangle(((x - 40) * s, 345 * s, (x + 40) * s, 475 * s), 34 * s, fill=(255, 201, 160))


def round_glasses(d, s, layer):
    # Yuvarlak, ince çerçeveli gözlük (gözlerin çevresinde).
    # Göz merkezleri ölçüldü: (465, 467) ve (695, 475), çap ~165.
    for cx, cy in ((465, 467), (695, 475)):
        d.ellipse(((cx - 100) * s, (cy - 100) * s, (cx + 100) * s, (cy + 100) * s), outline=(242, 165, 0), width=16 * s)
    d.arc((555 * s, 440 * s, 605 * s, 480 * s), 200, 340, fill=(242, 165, 0), width=14 * s)


def sunglasses_up(d, s, layer):
    # Alnın üstüne itilmiş pembe güneş gözlüğü.
    g = Image.new("RGBA", layer.size)
    h = ImageDraw.Draw(g)
    for cx in (440, 620):
        h.rounded_rectangle(((cx - 85) * s, 175 * s, (cx + 85) * s, 275 * s), 40 * s, fill=(255, 84, 112))
        h.rounded_rectangle(((cx - 65) * s, 190 * s, (cx + 65) * s, 260 * s), 30 * s, fill=(40, 30, 70))
        h.ellipse(((cx - 45) * s, 198 * s, (cx - 15) * s, 222 * s), fill=(255, 255, 255, 170))
    h.rectangle((525 * s, 205 * s, 535 * s, 225 * s), fill=(255, 84, 112))
    layer.alpha_composite(g.rotate(-6, center=(530 * s, 225 * s), resample=Image.BICUBIC))


def snowflake(d, s, layer):
    # Başın sağ üstünde buz mavisi kar tanesi toka.
    cx, cy, r = 715 * s, 235 * s, 85 * s
    for i in range(6):
        a = math.pi / 6 + i * math.pi / 3
        x2, y2 = cx + math.cos(a) * r, cy + math.sin(a) * r
        d.line((cx, cy, x2, y2), fill=(255, 255, 255), width=18 * s)
        for sgn in (-1, 1):
            b = a + sgn * 0.7
            mx, my = cx + math.cos(a) * r * 0.6, cy + math.sin(a) * r * 0.6
            d.line((mx, my, mx + math.cos(b) * r * 0.32, my + math.sin(b) * r * 0.32), fill=(255, 255, 255), width=14 * s)
    d.ellipse((cx - 24 * s, cy - 24 * s, cx + 24 * s, cy + 24 * s), fill=(143, 227, 245))


def flower(d, s, layer):
    # Başın sağ yanında sarı göbekli pembe çiçek.
    cx, cy = 735 * s, 250 * s
    for i in range(5):
        a = -math.pi / 2 + i * 2 * math.pi / 5
        px, py = cx + math.cos(a) * 52 * s, cy + math.sin(a) * 52 * s
        d.ellipse((px - 46 * s, py - 46 * s, px + 46 * s, py + 46 * s), fill=(255, 140, 180))
    d.ellipse((cx - 34 * s, cy - 34 * s, cx + 34 * s, cy + 34 * s), fill=(255, 201, 60))


if __name__ == "__main__" and "--accessories2" in sys.argv:
    base = Image.open(OUT + "D-mevcut-yakin.png")
    for fn, name in ((santa, "D5-noel-sapkasi"), (crown, "D6-tac"), (propeller, "D7-pervaneli-sapka"),
                     (headphones, "D8-kulaklik"), (round_glasses, "D9-yuvarlak-gozluk"),
                     (sunglasses_up, "D10-alin-gozlugu"), (snowflake, "D11-kar-tanesi"), (flower, "D12-cicek")):
        accessory(base, fn, name)
