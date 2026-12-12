#!/usr/bin/env python3
"""
Pengolo tanıtım videosunu üretir (geliştirici aracı; Chrome, Node ve ffmpeg gerekir).

  python3 scripts/promo/make-video.py <çalışma-klasörü> <çıktı-klasörü>
      [--video world|style] [--langs tr,en] [--stores apple|soon|both]

Videolar: world (dünya turu, timeline.js + scene.js) ve style (gardırop, timeline-style.js +
style.js). --stores kapanıştaki mağaza satırını seçer: apple yalnız App Store, soon
"Google Play'de çok yakında", both iki mağaza. Verilmezse videonun kendi varsayılanı.

Çalışma klasöründe önceden hazırlanmış olması gerekenler:
  sprites/      export-sprites.py ile oyundan alınan penguen çizimleri
  land.js       kıta sınırları (Natural Earth 110m, window.LAND)
  raw/          record-clips.py ile alınan oynanış kayıtları (<dil>-<bölüm>.mov);
                style için ayrıca gardırop kaydı (<dil>-wardrobe.mov)

Adımlar: oynanış parçaları kare kare çıkarılır → sahne Chrome'da çizilir (render.mjs)
→ efekt sesleri timeline.js'teki işaretlere ve oynanıştaki hareketlere göre
yerleştirilir, altına oyunun ana ezgisi konur → H.264/AAC MP4.

Çıktı: <çıktı>/pengolo-<promo|style>-<dil>[-soon|-both].mp4 (1080×1920, 30 kare/sn)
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
# Kırpma: (sol, üst, genişlik, yükseklik/genişlik) ham görüntünün oranı olarak; size: çıkan kare.
CROP = (0.04, 0.12, 0.92, 16 / 9)
SIZE = (1080, 1920)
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


# Gardırop videosu: kostüm denemelerinin oturmuş anları art arda (her biri bir dokunuş gibi görünür),
# ardından ilk videodaki oynanış parçası. Gardırop kaydında üst yarı (penguen ve dolap) kırpılır.
# Sıra: viking, büyücü, kalp gözlük, silindir, kayak gözlüğü (kare kare izlenerek seçildi).
WARDROBE_CROP = (0.12, 0.048, 0.76, 0.92)
WARDROBE_PARTS = {
    'tr': [(5.4, 0.7), (7.4, 0.7), (10.0, 0.7), (15.6, 0.7), (17.6, 0.7)],
    'en': [(5.4, 0.7), (7.8, 0.7), (10.7, 0.7), (15.6, 0.7), (17.6, 0.7)],
}
STYLE_SOURCES = {
    lang: {
        'wardrobe': {'raw': 'wardrobe', 'parts': WARDROBE_PARTS[lang], 'crop': WARDROBE_CROP, 'size': (900, 828)},
        'play': CLIP_SOURCES[lang]['clip1'],
    }
    for lang in ('tr', 'en')
}
STYLE_SOUNDS = {
    lang: {
        'wardrobe': [(at, 'tap', 1.0) for at in (0.02, 0.72, 1.42, 2.12, 2.82)]
        + [(at, 'star', 0.6) for at in (0.08, 0.78, 1.48, 2.18, 2.88)],
        'play': CLIP_SOUNDS[lang]['clip1'],
    }
    for lang in ('tr', 'en')
}

# Günlük videosu: telefonda günlük bulmacanın çözümü (hızlandırılmış) ve çarkın dönüş sonrası ekranı.
# Kayıt: <dil>-daily.mov (record-clips.py --daily). Zamanlar kare kare izlenerek seçildi.
# Bulmaca üç kat hızlı (12,6 sn → 4,2 sn), sonunda "Harika!" kartı; çark kesiti ödülün göründüğü andan başlar.
DAILY_START = {'tr': {'puzzle': 1.8, 'wheel': 24.3}, 'en': {'puzzle': 2.3, 'wheel': 24.8}}
DAILY_SOURCES = {
    lang: {
        'puzzle': {'raw': 'daily', 'parts': [(DAILY_START[lang]['puzzle'], 12.6)], 'speed': 3.0,
                   'crop': (0.0, 0.07, 1.0, 1.52), 'size': (760, 1155)},
        'wheel': {'raw': 'daily', 'parts': [(DAILY_START[lang]['wheel'], 2.8)],
                  'crop': (0.0, 0.17, 1.0, 1.2), 'size': (820, 984)},
    }
    for lang in ('tr', 'en')
}
# Bulmacadaki altı hamle: kayıtta 1,75 sn arayla, üç kat hızda 0,58 sn arayla.
DAILY_SOUNDS = {
    lang: {'puzzle': [(0.4 + k * 0.583, 'slide', 0.8) for k in range(6)], 'wheel': []}
    for lang in ('tr', 'en')
}

VIDEOS = {
    'world': {'timeline': 'timeline.js', 'sources': CLIP_SOURCES, 'sounds': CLIP_SOUNDS,
              'stores': 'soon', 'name': 'pengolo-promo', 'music': 'home'},
    'style': {'timeline': 'timeline-style.js', 'sources': STYLE_SOURCES, 'sounds': STYLE_SOUNDS,
              'stores': 'apple', 'name': 'pengolo-style', 'music': 'shore'},
    'daily': {'timeline': 'timeline-daily.js', 'sources': DAILY_SOURCES, 'sounds': DAILY_SOUNDS,
              'stores': 'both', 'name': 'pengolo-daily', 'music': 'waves'},
}


def option(name, fallback=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else fallback


def timeline(file):
    """Zaman çizelgesini Node ile okur: T, CLIPS, SOUNDS."""
    script = (
        "global.window = {}; require(process.argv[1]);"
        "console.log(JSON.stringify(window.PROMO))"
    )
    out = subprocess.run(['node', '-e', script, os.path.join(HERE, file)],
                         capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def extract_clips(work, lang, promo, sources):
    for clip in promo['CLIPS']:
        source = sources[lang][clip['name']]
        raw = os.path.join(work, 'raw', f"{lang}-{source.get('raw', source.get('level'))}.mov")
        folder = os.path.join(work, 'clips', lang, clip['name'])
        shutil.rmtree(folder, ignore_errors=True)
        os.makedirs(folder)
        x, y, w, aspect = source.get('crop', CROP)
        sw, sh = source.get('size', SIZE)
        # speed: parça hızlandırılır (ör. 2.0 iki kat hızlı); kare hızı yine 30.
        speed = source.get('speed', 1.0)
        crop = f"crop=iw*{w}:iw*{w}*{aspect:.4f}:iw*{x}:ih*{y},scale={sw}:{sh}:flags=lanczos"
        number = 1
        for start, length in source['parts']:
            # Parçanın başlangıç ve süresi ham kayıttaki saniyedir (hızlandırmadan önce).
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', f'{start:.2f}', '-t', f'{length:.2f}',
                            '-i', raw, '-vf', f'setpts=PTS/{speed},fps={FPS},{crop}', '-q:v', '2',
                            '-start_number', str(number), os.path.join(folder, '%04d.jpg')], check=True)
            number = len(os.listdir(folder)) + 1


def soundtrack(promo, lang, out, video):
    """Efektleri zamanına koyar, altına ana ezgiyi döşer."""
    total = promo['T']['total']
    cues = [tuple(c) for c in promo['SOUNDS']]
    for clip in promo['CLIPS']:
        for at, name, level in video['sounds'][lang][clip['name']]:
            if at < clip['end'] - clip['start']:
                cues.append((clip['start'] + at, name, level))
    inputs = ['-i', os.path.join(SOUNDS, f"music-{video['music']}.wav")]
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
    kind = option('--video', 'world')
    video = VIDEOS[kind]
    stores = option('--stores', video['stores'])
    os.makedirs(out, exist_ok=True)
    promo = timeline(video['timeline'])
    for lang in langs:
        extract_clips(work, lang, promo, video['sources'])
        frames = os.path.join(work, f'frames-{kind}-{lang}-full')
        shutil.rmtree(frames, ignore_errors=True)
        render = ['node', os.path.join(HERE, 'render.mjs'), '--lang', lang, '--assets', work, '--out', frames,
                  '--video', kind, '--stores', stores]
        subprocess.run(render, check=True)
        audio = os.path.join(work, f'audio-{kind}-{lang}.wav')
        soundtrack(promo, lang, audio, video)
        # Dosya adı: videonun kendi varsayılan mağaza düzeninde ek yok (ilk videonun adları değişmesin).
        suffix = '' if stores == video['stores'] else f'-{stores}'
        result = os.path.join(out, f"{video['name']}-{lang}{suffix}.mp4")
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-framerate', str(FPS),
                        '-i', os.path.join(frames, '%04d.png'), '-i', audio,
                        '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high',
                        '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-shortest',
                        '-movflags', '+faststart', result], check=True)
        print('hazır:', result, flush=True)


if __name__ == '__main__':
    main()
