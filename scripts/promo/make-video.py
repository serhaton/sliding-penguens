#!/usr/bin/env python3
"""
Pengolo tanıtım videosunu üretir (geliştirici aracı; Chrome, Node ve ffmpeg gerekir).

  python3 scripts/promo/make-video.py <çalışma-klasörü> <çıktı-klasörü> [--langs tr,en] [--stores soon|both]

Çalışma klasöründe önceden hazırlanmış olması gerekenler:
  sprites/      export-sprites.py ile oyundan alınan penguen çizimleri
  land.js       kıta sınırları (Natural Earth 110m, window.LAND)
  raw/          record-clips.py ile alınan oynanış kayıtları (<dil>-<bölüm>.mov)

Adımlar: oynanış parçaları kare kare çıkarılır → sahne Chrome'da çizilir (render.mjs)
→ efekt sesleri timeline.js'teki işaretlere ve oynanıştaki hareketlere göre
yerleştirilir, altına oyunun ana ezgisi konur → H.264/AAC MP4.

Çıktı: <çıktı>/pengolo-promo-<dil>[-both].mp4 (1080×1920, 30 kare/sn)
"""
import json
import os

import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SOUNDS = os.path.join(ROOT, 'assets', 'sounds')
FPS = 30

# Videoya giren oynanış parçaları, dile göre: ham kaydın bölümü ve parçaları [(başlangıç sn, süre sn)].
# Birden çok parça art arda eklenir (ör. kayıtta uzun bir bekleme atlanacaksa).
# Kırpma: (sol, üst, genişlik) ham görüntünün oranı olarak; yükseklik 9:16'dan gelir.
CROP = (0.04, 0.12, 0.92)
CLIP_SOURCES = {
    'tr': {
        'clip1': {'level': 9, 'parts': [(2.35, 2.3)]},
        'clip2': {'level': 20, 'parts': [(6.4, 2.3)]},
        'clip3': {'level': 9, 'parts': [(10.0, 2.9)]},
    },
    'en': {
        'clip1': {'level': 9, 'parts': [(2.6, 2.3)]},
        'clip2': {'level': 20, 'parts': [(3.55, 2.3)]},
        'clip3': {'level': 9, 'parts': [(10.4, 2.9)]},
    },
}

# Oynanıştaki hareketlerin sesleri: (klip içindeki saniye, ses, düzey). Kayıtlar kare kare izlenerek yazıldı.
CLIP_SOUNDS = {
    'tr': {
        'clip1': [(0.25, 'tap', 0.9), (0.4, 'slide', 1.0), (1.22, 'enter', 0.9), (1.78, 'tap', 0.9), (1.93, 'slide', 1.0)],
        'clip2': [(0.2, 'tap', 0.9), (0.4, 'slide', 1.0), (0.6, 'bump', 1.0), (1.73, 'tap', 0.9), (1.9, 'slide', 1.0)],
        'clip3': [(0.35, 'enter', 0.9), (1.4, 'win', 1.0), (1.8, 'star', 0.9), (2.1, 'star', 0.9), (2.4, 'star', 0.9)],
    },
    'en': {
        'clip1': [(0.25, 'tap', 0.9), (0.4, 'slide', 1.0), (1.22, 'enter', 0.9), (1.78, 'tap', 0.9), (1.93, 'slide', 1.0)],
        'clip2': [(0.38, 'tap', 0.9), (0.42, 'slide', 1.0), (0.55, 'bump', 1.0), (1.95, 'tap', 0.9), (2.05, 'slide', 1.0)],
        'clip3': [(0.35, 'enter', 0.9), (1.35, 'win', 1.0), (1.65, 'star', 0.9), (1.9, 'star', 0.9), (2.2, 'star', 0.9)],
    },
}


def option(name, fallback=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else fallback


def timeline():
    """timeline.js'i Node ile okur: T, CLIPS, SOUNDS."""
    script = (
        "global.window = {}; require(process.argv[1]);"
        "console.log(JSON.stringify(window.PROMO))"
    )
    out = subprocess.run(['node', '-e', script, os.path.join(HERE, 'timeline.js')],
                         capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def extract_clips(work, lang, promo):
    for clip in promo['CLIPS']:
        source = CLIP_SOURCES[lang][clip['name']]
        raw = os.path.join(work, 'raw', f"{lang}-{source['level']}.mov")
        folder = os.path.join(work, 'clips', lang, clip['name'])
        shutil.rmtree(folder, ignore_errors=True)
        os.makedirs(folder)
        x, y, w = CROP
        crop = f"crop=iw*{w}:iw*{w}*16/9:iw*{x}:ih*{y},scale=1080:1920:flags=lanczos"
        number = 1
        for start, length in source['parts']:
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', f'{start:.2f}', '-i', raw,
                            '-t', f'{length:.2f}', '-vf', f'fps={FPS},{crop}', '-q:v', '2',
                            '-start_number', str(number), os.path.join(folder, '%04d.jpg')], check=True)
            number = len(os.listdir(folder)) + 1


def soundtrack(promo, lang, out):
    """Efektleri zamanına koyar, altına ana ezgiyi döşer."""
    total = promo['T']['total']
    cues = [tuple(c) for c in promo['SOUNDS']]
    for clip in promo['CLIPS']:
        for at, name, level in CLIP_SOUNDS[lang][clip['name']]:
            if at < clip['end'] - clip['start']:
                cues.append((clip['start'] + at, name, level))
    inputs = ['-i', os.path.join(SOUNDS, 'music-home.wav')]
    chains = [f'[0:a]aloop=loop=-1:size=2e9,atrim=0:{total:.2f},volume=0.55,'
              f'afade=t=in:d=0.4,afade=t=out:st={total - 1.2:.2f}:d=1.2[m]']
    labels = ['[m]']
    for i, (at, name, level) in enumerate(cues):
        inputs += ['-i', os.path.join(SOUNDS, f'{name}.wav')]
        delay = int(at * 1000)
        chains.append(f'[{i + 1}:a]volume={level:.2f},adelay={delay}|{delay}[s{i}]')
        labels.append(f'[s{i}]')
    graph = ';'.join(chains) + f";{''.join(labels)}amix=inputs={len(labels)}:normalize=0,"
    graph += f'atrim=0:{total:.2f},loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000[a]'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inputs, '-filter_complex', graph,
                    '-map', '[a]', '-ac', '2', '-ar', '48000', out], check=True)


def main():
    work = os.path.abspath(sys.argv[1])
    out = os.path.abspath(sys.argv[2])
    langs = option('--langs', 'tr,en').split(',')
    stores = option('--stores', 'soon')
    os.makedirs(out, exist_ok=True)
    promo = timeline()
    for lang in langs:
        extract_clips(work, lang, promo)
        frames = os.path.join(work, f'frames-{lang}-full')
        shutil.rmtree(frames, ignore_errors=True)
        render = ['node', os.path.join(HERE, 'render.mjs'), '--lang', lang, '--assets', work, '--out', frames]
        if stores == 'both':
            render += ['--stores', 'both']
        subprocess.run(render, check=True)
        audio = os.path.join(work, f'audio-{lang}.wav')
        soundtrack(promo, lang, audio)
        suffix = '-both' if stores == 'both' else ''
        video = os.path.join(out, f'pengolo-promo-{lang}{suffix}.mp4')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-framerate', str(FPS),
                        '-i', os.path.join(frames, '%04d.png'), '-i', audio,
                        '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high',
                        '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-shortest',
                        '-movflags', '+faststart', video], check=True)
        print('hazır:', video, flush=True)


if __name__ == '__main__':
    main()
