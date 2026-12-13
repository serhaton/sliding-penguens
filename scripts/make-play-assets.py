#!/usr/bin/env python3
"""
Google Play görsellerini üretir (geliştirici aracı; Pillow gerekir).

Girdi: make-store-assets.py'nin ürettiği App Store görselleri (iphone-6.9).
Ekran görüntüsü o görsellerin içinden kesilir; iOS durum çubuğu ve alt çizgi
atılır, Play'in önerdiği 9:16 boyutta yeniden çerçevelenir.

Çıktı fastlane supply düzenindedir (docs/1.0/play/listing/<en-US|tr-TR>/images/):
  phoneScreenshots/NN-ad.png   telefon ekran görüntüleri, 1080×1920
  featureGraphic.png           feature graphic, 1024×500
  icon.png                     uygulama ikonu, 512×512 (32 bit PNG)
Metinler (title.txt, short_description.txt, full_description.txt) aynı
klasörlerde elle yazılır; betik onlara dokunmaz.

  python3 scripts/make-play-assets.py

Play kuralları (Kasım 2026): ekran görüntüsünde uzun kenar kısa kenarın en çok
iki katı olabilir (iPhone görselleri 1:2,17 olduğu için doğrudan yüklenemez),
2-8 görsel. Feature graphic 1024×500, saydamlık yok.
"""
import importlib.util
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('store', os.path.join(ROOT, 'scripts', 'make-store-assets.py'))
store = importlib.util.module_from_spec(spec)
spec.loader.exec_module(store)

SOURCE = os.path.join(store.DOCS, 'appstore', 'screenshots')
OUT = os.path.join(store.DOCS, 'play', 'listing')
LOCALE = {'en': 'en-US', 'tr': 'tr-TR'}

# Play en çok 8 telefon görseli kabul ediyor.
PHONE_SHOTS = ['01-home', '02-level', '03-map', '05-cracked', '06-sleepy', '07-duel', '08-profile', '10-daily']

# make-store-assets.framed() ile 1320×2868 tuvalde ekranın kapladığı alan.
SRC_W, SRC_H = 1320, 2868
# Ekranın üstünden (iOS durum çubuğu) ve altından (ana ekran çizgisi) atılacak pay.
STATUS_CROP, HOME_CROP = 140, 85

TAGLINE = {'en': 'Slide. Bump. Come home.', 'tr': 'Kay. Çarp. Yuvana dön.'}


def screen_box():
    target_w = round(SRC_W * 0.77)
    target_h = round(SRC_H * target_w / SRC_W)
    bezel = round(SRC_W * 0.012)
    left = (SRC_W - (target_w + bezel * 2)) // 2 + bezel
    top = round(SRC_H * 0.2) + bezel
    return (left, top + STATUS_CROP, left + target_w, top + target_h - HOME_CROP)


def phone_shots():
    box = screen_box()
    for lang, captions in store.CAPTIONS.items():
        for name in PHONE_SHOTS:
            src = os.path.join(SOURCE, lang, 'iphone-6.9', name + '.png')
            screen = Image.open(src).convert('RGB').crop(box)
            tmp = os.path.join(OUT, '.screen.png')
            os.makedirs(OUT, exist_ok=True)
            screen.save(tmp)
            image = framed(tmp, captions[name], (1080, 1920))
            os.remove(tmp)
            store.save(image, os.path.join(OUT, LOCALE[lang], 'images', 'phoneScreenshots', name + '.png'))


def framed(shot_path, caption, size):
    """store.framed() ile aynı görünüm; ekran, kısa tuvale sığsın diye yükseklikten ölçeklenir."""
    from PIL import ImageFilter

    width, height = size
    canvas = store.gradient(width, height).convert('RGBA')
    draw = ImageDraw.Draw(canvas)
    font = store.fit_font(draw, caption, width * 0.86, round(width * 0.085))
    spacing = font.size * 0.12
    bbox = draw.multiline_textbbox((0, 0), caption, font=font, align='center', spacing=spacing)
    top_area = height * 0.19
    x = (width - (bbox[2] - bbox[0])) / 2 - bbox[0]
    y = (top_area - (bbox[3] - bbox[1])) / 2 - bbox[1] + height * 0.01
    draw.multiline_text((x + 3, y + 5), caption, font=font, fill=(27, 60, 140, 70), align='center', spacing=spacing)
    draw.multiline_text((x, y), caption, font=font, fill=(255, 255, 255, 255), align='center', spacing=spacing)

    shot = Image.open(shot_path).convert('RGB')
    target_h = round(height * 0.77)
    target_w = round(shot.size[0] * target_h / shot.size[1])
    shot = shot.resize((target_w, target_h), Image.LANCZOS)
    bezel = round(width * 0.014)
    radius = round(target_w * 0.07)
    device = Image.new('RGBA', (target_w + bezel * 2, target_h + bezel * 2), (0, 0, 0, 0))
    ImageDraw.Draw(device).rounded_rectangle(
        (0, 0, device.size[0] - 1, device.size[1] - 1), radius + bezel, fill=store.INK + (255,)
    )
    device.alpha_composite(store.rounded(shot, radius), (bezel, bezel))
    left = (width - device.size[0]) // 2
    top = round(top_area)
    shadow = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle(
        (left, top + bezel * 3, left + device.size[0], top + device.size[1] + bezel * 3), radius, fill=(20, 40, 110, 110)
    )
    canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(width * 0.03)))
    canvas.alpha_composite(device, (left, top))
    return canvas.convert('RGB')


def feature_graphics(icon):
    for lang, tagline in TAGLINE.items():
        width, height = 1024, 500
        canvas = store.gradient(width, height).convert('RGBA')
        size = 300
        mark = store.rounded(icon.resize((size, size), Image.LANCZOS), round(size * 0.22))
        canvas.alpha_composite(mark, (90, (height - size) // 2))
        draw = ImageDraw.Draw(canvas)
        title = ImageFont.truetype(store.FONT, 112)
        sub = store.fit_font(draw, tagline, 520, 50)
        tx = 440
        draw.text((tx + 3, 140 + 5), 'Pengolo', font=title, fill=(27, 60, 140, 70))
        draw.text((tx, 140), 'Pengolo', font=title, fill=(255, 255, 255, 255))
        draw.text((tx + 2, 290 + 3), tagline, font=sub, fill=(27, 60, 140, 70))
        draw.text((tx, 290), tagline, font=sub, fill=(255, 255, 255, 255))
        store.save(canvas.convert('RGB'), os.path.join(OUT, LOCALE[lang], 'images', 'featureGraphic.png'))


# Karakterli görseller (1.3.1): scripts/promo/render-shots.mjs --size 1080x1920 --prefix android- çıktısı.
ART = os.path.join(ROOT, 'store-previews', 'promo-work', 'shots-art-play')
ART_SHOTS = ['level', 'duel', 'daily', 'wheel', 'map', 'cracked', 'sleepy', 'profile']


def art_shots():
    for lang, locale in LOCALE.items():
        folder = os.path.join(OUT, locale, 'images', 'phoneScreenshots')
        for name in os.listdir(folder):
            if name.endswith('.png'):
                os.remove(os.path.join(folder, name))
        for i, name in enumerate(ART_SHOTS, 1):
            image = Image.open(os.path.join(ART, lang, name + '.png')).convert('RGB')
            store.save(image, os.path.join(folder, f'{i:02d}-{name}.png'))


def main():
    icon = Image.open(os.path.join(ROOT, 'assets', 'icon.png')).convert('RGB')
    if os.path.isdir(ART):
        art_shots()
    else:
        phone_shots()
    feature_graphics(icon)
    for locale in LOCALE.values():
        store.save(icon.resize((512, 512), Image.LANCZOS).convert('RGBA'), os.path.join(OUT, locale, 'images', 'icon.png'))
    print('yazıldı:', OUT)


if __name__ == '__main__':
    main()
