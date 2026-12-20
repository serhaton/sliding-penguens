#!/usr/bin/env python3
"""
Başarım rozetlerini üretir (Game Center 1024×1024 PNG; Play Games için de uygun).

  python3 scripts/make-achievement-badges.py

Çıktı: docs/1.0/achievements/<oyundaki-kimlik>.png. Zemin mağaza görselleriyle
aynı gökyüzü gradyanı; simgeler oyunun kullandığı Material Symbols yazı tipinden.
Game Center rozeti daire içinde gösterdiği için içerik ortada toplanır.
"""
import importlib.util
import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('store', os.path.join(ROOT, 'scripts', 'make-store-assets.py'))
store = importlib.util.module_from_spec(spec)
spec.loader.exec_module(store)

SYMBOLS = os.path.join(ROOT, 'node_modules', '@expo-google-fonts', 'material-symbols', '700Bold_Filled',
                       'MaterialSymbols_700Bold_Filled.ttf')
OUT = os.path.join(ROOT, 'docs', '1.0', 'achievements')
SIZE = 1024

# oyundaki kimlik → (Material Symbols kod noktası, rozetteki sayı)
BADGES = {
    'first-igloo': (0xE88A, None),         # home
    'levels-10': (0xE55B, '10'),           # map
    'levels-30': (0xE55B, '30'),
    'levels-60': (0xE55B, '60'),
    'levels-90': (0xEA3F, '90'),           # military_tech
    'three-stars-10': (0xE838, '10'),      # star
    'three-stars-50': (0xE838, '50'),
    'no-undo-10': (0xE166, '10'),          # undo
    'turn-master': (0xE627, None),         # sync
    'cracked-ice-master': (0xEB3B, None),  # ac_unit
    'sleepy-friend': (0xEF44, None),       # bedtime
    'streak-7': (0xEF55, '7'),             # local_fire_department
    'streak-30': (0xEF55, '30'),
    'first-duel-win': (0xE71A, None),      # trophy
    'beat-hard-cpu': (0xE30C, None),       # desktop_windows
    'duel-wins-25': (0xE71A, '25'),
    'block-3': (0xE14B, '3'),              # block
    'collector-5': (0xEF7B, '5'),          # apparel
    'desert-arrival': (0xE518, None),      # wb_sunny
    'quicksand-master': (0xEA5B, None),    # hourglass_bottom
    'wind-master': (0xEFD8, None),         # air
    'snake-charmer': (0xE155, None),       # gesture (kıvrımlı çizgi)
    'desert-stars': (0xE838, '90'),        # star
    'desert-wardrobe': (0xEF7B, None),     # apparel
}


def badge(code, number):
    canvas = store.gradient(SIZE, SIZE).convert('RGBA')
    layer = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    glyph = chr(code)
    icon = ImageFont.truetype(SYMBOLS, 470 if number else 560)
    box = draw.textbbox((0, 0), glyph, font=icon)
    gw, gh = box[2] - box[0], box[3] - box[1]
    label = ImageFont.truetype(store.FONT, 190)
    lbox = draw.textbbox((0, 0), number, font=label) if number else (0, 0, 0, 0)
    lh = lbox[3] - lbox[1]
    gap = 30 if number else 0
    top = (SIZE - (gh + gap + lh)) / 2
    draw.text(((SIZE - gw) / 2 - box[0], top - box[1]), glyph, font=icon, fill=(255, 255, 255, 255))
    if number:
        lw = lbox[2] - lbox[0]
        draw.text(((SIZE - lw) / 2 - lbox[0], top + gh + gap - lbox[1]), number, font=label, fill=(255, 255, 255, 255))
    shadow = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    shadow.paste((27, 60, 140, 90), mask=layer.split()[3])
    canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(14)), (0, 10))
    canvas.alpha_composite(layer)
    return canvas.convert('RGB')


def main():
    os.makedirs(OUT, exist_ok=True)
    for key, (code, number) in BADGES.items():
        badge(code, number).save(os.path.join(OUT, key + '.png'), optimize=True)
    print('yazıldı:', OUT, len(BADGES))


if __name__ == '__main__':
    main()
