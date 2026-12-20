#!/usr/bin/env python3
"""
Başlıklı App Store önizleme videosu (geliştirici aracı; Node, Chrome ve ffmpeg gerekir).

record-previews.py'nin 1. videosunu (ana ekran → 16. bölüm → harita) alır: ana ekranı
keser, oynanışın üstüne tanıtım videolarındaki buz kalıbı başlıkları bindirir.
Görüntü yine yalnızca oyunun kendi ekranıdır (App Store kuralı 2.3.4); başlıklar üst katmandır.

  python3 scripts/promo/captioned-preview.py [--langs tr,en] [--devices iphone,ipad]

Girdi: store-previews/<dil>/<cihaz>/preview-1.mp4
Çıktı: store-previews/<dil>/<cihaz>/captioned/preview-1.mp4 (git'e girmez)
"""
import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
ASSETS = os.path.join(ROOT, 'store-previews', 'promo-work')

# Ana ekran ilk ~2 sn; ilk kayma 3,5 sn civarı. 2,8'den başlayınca video 15,2 sn (Apple: en az 15).
START = 2.8
SIZES = {'iphone': (886, 1920), 'ipad': (1200, 1600)}
# Başlığın dikey yeri (yüksekliğe oran): üst bilgi şeridi ile tahta arasındaki boşluk.
CAPTION_Y = {'iphone': 0.215, 'ipad': 0.15}
CAPTION_SIZE = {'iphone': 90, 'ipad': 60}

# (başlangıç, bitiş) kesilmiş videoya göre saniye; metinler tanıtım videolarıyla aynı.
CAPTIONS = [
    ((0.0, 4.2), {'tr': 'Dokun, kaysın!', 'en': 'Tap. Slide. Wheee!'}),
    ((4.2, 8.1), {'tr': 'Çarp, dursun! 💥', 'en': 'Bump to stop! 💥'}),
    ((8.2, 11.1), {'tr': 'Herkes yuvada! ⭐', 'en': 'Everyone home! ⭐'}),
    ((11.3, 99), {'tr': 'İki kıtada\n180 bulmaca', 'en': '180 puzzles\nacross two continents'}),
]
FADE = 0.2

# Her başlık bölümünde bir köşeden kayarak giren, dans eden kostümlü penguen (tanıtım videolarının
# çizimleri, sprites/<ad>-NN.png, 26 kare, 25 kare/sn). Oyun ekranının üstünde süs katmanıdır.
PENGUINS = [('look-wizard-dance', 'right'), ('look-viking-dance', 'left'),
            ('look-party-dance', 'right'), ('look-star-dance', 'left')]
# Penguenin boyu (px) ve ekran kenarından ortasına uzaklık.
PENGUIN_H = {'iphone': 360, 'ipad': 330}
PENGUIN_INSET = {'iphone': 150, 'ipad': 160}
SLIDE = 0.3


def main():
    arg = lambda name, default: sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default
    langs = arg('--langs', 'tr,en').split(',')
    devices = arg('--devices', 'iphone,ipad').split(',')
    for device in devices:
        width, height = SIZES[device]
        with tempfile.TemporaryDirectory() as tmp:
            items = [{'name': f'{lang}-{i}', 'text': texts[lang], 'y': CAPTION_Y[device], 'size': CAPTION_SIZE[device]}
                     for lang in langs for i, (_, texts) in enumerate(CAPTIONS)]
            listing = os.path.join(tmp, 'captions.json')
            with open(listing, 'w') as f:
                json.dump(items, f, ensure_ascii=False)
            subprocess.run(['node', os.path.join(HERE, 'render-shots.mjs'), '--assets', ASSETS, '--out', tmp,
                            '--captions', listing, '--size', f'{width}x{height}'], check=True, stdout=subprocess.DEVNULL)
            for lang in langs:
                src = os.path.join(ROOT, 'store-previews', lang, device, 'preview-1.mp4')
                out = os.path.join(ROOT, 'store-previews', lang, device, 'captioned', 'preview-1.mp4')
                os.makedirs(os.path.dirname(out), exist_ok=True)
                inputs, chain, last = [], [], '[0:v]'
                # Girdiler: 1..n başlık PNG'leri, n+1..2n penguen dans kareleri.
                for i in range(len(CAPTIONS)):
                    inputs += ['-loop', '1', '-i', os.path.join(tmp, f'{lang}-{i}.png')]
                for sprite, _ in PENGUINS:
                    inputs += ['-framerate', '25', '-stream_loop', '-1', '-i',
                               os.path.join(ASSETS, 'sprites', f'{sprite}-%02d.png')]
                # Önce penguenler (alt katman), sonra başlıklar.
                # Kalıp 1620 px, penguenin kutusu 360–1260 px: ayaklar 1260'ta, orta 810'da.
                frame = round(1620 * PENGUIN_H[device] / 900)
                k = frame / 1620
                n = len(CAPTIONS)
                for i, (sprite, side) in enumerate(PENGUINS):
                    a, b = CAPTIONS[i][0]
                    b = min(b, 15.2)
                    cx = width - PENGUIN_INSET[device] if side == 'right' else PENGUIN_INSET[device]
                    x0 = round(cx - 810 * k)
                    y0 = round(height + 30 - 1260 * k)
                    drop = PENGUIN_H[device] + 80
                    # Bölüm başında aşağıdan kayarak girer, sonunda aynı yoldan iner.
                    y = f'{y0}+{drop}*(max(0,{a + SLIDE}-t)/{SLIDE})+{drop}*(max(0,t-{b - SLIDE})/{SLIDE})'
                    chain.append(f'[{n + i + 1}:v]scale={frame}:{frame},format=rgba[p{i}]')
                    chain.append(f"{last}[p{i}]overlay=x={x0}:y='{y}':eval=frame:"
                                 f"enable='between(t,{a},{b})':shortest=1[q{i}]")
                    last = f'[q{i}]'
                for i, ((a, b), _) in enumerate(CAPTIONS):
                    chain.append(f'[{i + 1}:v]format=rgba,fade=t=in:st={a}:d={FADE}:alpha=1,'
                                 f'fade=t=out:st={b - FADE}:d={FADE}:alpha=1[c{i}]')
                    chain.append(f'{last}[c{i}]overlay=0:0:shortest=1[v{i}]')
                    last = f'[v{i}]'
                chain.append(f'{last}scale={width}:{height},fps=30,format=yuv420p[v]')
                # Ses de aynı yerden kesilir; başta kısa bir açılma.
                audio = 'afade=t=in:d=0.3'
                subprocess.run(
                    ['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{START}', '-i', src, *inputs,
                     '-filter_complex', ';'.join(chain), '-map', '[v]', '-map', '0:a', '-af', audio,
                     '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.0',
                     '-b:v', '10M', '-maxrate', '12M', '-bufsize', '20M',
                     '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-ac', '2',
                     '-movflags', '+faststart', out],
                    check=True,
                )
                print(out)


if __name__ == '__main__':
    main()
