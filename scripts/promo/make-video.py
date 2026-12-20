#!/usr/bin/env python3
"""
Pengolo tanıtım videosunu üretir (geliştirici aracı; Chrome, Node ve ffmpeg gerekir).

  python3 scripts/promo/make-video.py <çalışma-klasörü> <çıktı-klasörü>
      [--video world|style|daily|duel|cpu|<ad>-hook|desert-<ad>] [--langs tr,en] [--stores apple|soon|both]

Çöl videoları (timeline-desert.js + desert.js): desert-snake, desert-quicksand, desert-wind,
desert-journey, desert-riddle, desert-style; ya da --video desert hepsini sırayla üretir.
Kayıtlar: record-clips.py --desert --levels 92,101,125,152,155,165,168; çizimler:
export-sprites.py --set desert. Kapanış varsayılanı yalnız App Store; Google Play
yayına girince aynı komut --stores both ile iki mağazalı kapanışı üretir.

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

# Düello videosu: aynı cihazda iki kişilik düello (record-clips.py --duel → <dil>-duel.mov).
# Oyun üç kat hızlı (~19 sn → 6,4 sn); ekranın üst şeridinden alt şeridine kadar kırpılır.
# Türkçe kayıtta mavi kazanır: kesit sonuç kartıyla ("Mavi kazandı!") biter.
DUEL_START = {'en': 3.0, 'tr': 2.3}
DUEL_SOURCES = {
    lang: {'duel': {'raw': 'duel', 'parts': [(DUEL_START[lang], 19.2)], 'speed': 3.0,
                    'crop': (0.0, 0.12, 1.0, 1.78), 'size': (720, 1282)}}
    for lang in ('tr', 'en')
}
# Hamleler kayıtta ~1,2 sn arayla; üç kat hızda ~0,4 sn.
DUEL_SOUNDS = {lang: {'duel': [(0.3 + k * 0.4, 'slide', 0.55) for k in range(15)]} for lang in ('tr', 'en')}

# Bilgisayara karşı düello (record-clips.py --cpu → <dil>-cpu.mov): Zor seviyeye karşı, mavi kazanır.
# 3,5 kat hızlı; kesit "Kazandın!" kartının ~0,7 sn görünmesiyle biter. Üstteki "Bilgisayar · Düşünüyor…"
# şeridi ve alttaki "Sen" şeridi kadrajda kalır.
CPU_START = {'en': 5.7, 'tr': 8.6}
CPU_SOURCES = {
    lang: {'cpu': {'raw': 'cpu', 'parts': [(CPU_START[lang], 13.4)], 'speed': 3.5,
                   'crop': (0.0, 0.11, 1.0, 1.68), 'size': (720, 1210)}}
    for lang in ('tr', 'en')
}
CPU_SOUNDS = {lang: {'cpu': [(0.25 + k * 0.42, 'slide', 0.5) for k in range(7)]} for lang in ('tr', 'en')}


# Çöl videoları: bölüm ekranının kayıtta açıldığı an (sn). ?auto= ilk hamleyi bundan 1,5 sn sonra yapar.
# Ekranın açılış geçişi ve "Harika!" kartının anı kare kare ölçülerek bulundu.
DESERT_OPEN = {
    'tr': {92: 1.9, 101: 2.2, 125: 2.0, 152: 1.9, 155: 2.3, 165: 2.4, 168: 2.4},
    'en': {92: 2.3, 101: 2.2, 125: 2.3, 152: 2.4, 155: 2.3, 165: 2.3, 168: 1.9},
}
# Tahta ve çevresi: ekranın %19'undan başlayan, genişliğin 1,3 katı yüksekliğinde kesit.
DESERT_CROP = (0.0, 0.19, 1.0, 1.30)
DESERT_VARIANTS = ['snake', 'quicksand', 'wind', 'journey', 'riddle', 'style', 'convoy']


def desert_sources(promo):
    return {
        lang: {
            clip['name']: {
                'level': clip['level'],
                'parts': [(DESERT_OPEN[lang][clip['level']] + clip['rel'],
                           (clip['end'] - clip['start']) * clip['speed'] + 0.3)],
                'speed': clip['speed'], 'crop': DESERT_CROP, 'size': (1080, 1404),
            }
            for clip in promo['CLIPS']
        }
        for lang in ('tr', 'en')
    }


def track_action(work, lang, promo):
    """Çöl klipleri: her karede hareketin merkezi (u, v; 0–1). Kamera bunu izleyerek
    "olayın olduğu yere" yakınlaşır. Kareler arası farkın ağırlık merkezi alınır,
    hareket yoksa önceki konum korunur, sonra ±0,4 sn'lik pencereyle yumuşatılır.
    Çıktı: clips/<dil>/track.js (window.TRACK)."""
    from PIL import Image, ImageChops
    gw, gh = 60, 78
    result = {}
    for clip in promo['CLIPS']:
        folder = os.path.join(work, 'clips', lang, clip['name'])
        files = sorted(f for f in os.listdir(folder) if f.endswith('.jpg'))
        prev, points, last = None, [], (0.5, 0.5)
        for name in files:
            im = Image.open(os.path.join(folder, name)).convert('L').resize((gw, gh))
            if prev is not None:
                diff = ImageChops.difference(im, prev).getdata()
                sx = sy = total = 0
                for i, d in enumerate(diff):
                    x, y = i % gw, i // gw
                    # Tahtanın kenarındaki süsler sayılmaz.
                    if d > 18 and 3 <= x < gw - 3 and 8 <= y < gh - 10:
                        sx += x * d
                        sy += y * d
                        total += d
                if total > 400:
                    last = ((sx / total + 0.5) / gw, (sy / total + 0.5) / gh)
            points.append(last)
            prev = im
        k = 12
        smooth = []
        for i in range(len(points)):
            window = points[max(0, i - k):i + k + 1]
            smooth.append([round(sum(p[0] for p in window) / len(window), 3),
                           round(sum(p[1] for p in window) / len(window), 3)])
        result[clip['name']] = smooth
    with open(os.path.join(work, 'clips', lang, 'track.js'), 'w') as f:
        f.write('window.TRACK = ' + json.dumps(result) + ';\n')


def _lavfi(path, source, chain):
    if not os.path.exists(path):
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', source, '-af', chain, path],
                       check=True)


def _bell(path):
    """Ring zili: iki vuruş, tınlayan madeni ses."""
    if os.path.exists(path):
        return
    import math
    import struct
    import wave
    rate, length = 48000, 1.6
    samples = []
    for i in range(int(rate * length)):
        t = i / rate
        v = 0.0
        for hit in (0.0, 0.32):
            d = t - hit
            if d >= 0:
                env = math.exp(-d * 3.2)
                v += env * (math.sin(2 * math.pi * 1180 * d) + 0.6 * math.sin(2 * math.pi * 2950 * d)
                            + 0.35 * math.sin(2 * math.pi * 4320 * d))
        samples.append(int(max(-1, min(1, 0.32 * v)) * 32767))
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(struct.pack(f'<{len(samples)}h', *samples))


def _gong(path):
    """Mistik gong: uyumsuz kısmi tonlar, yavaş sönüm, hafif titreşim."""
    if os.path.exists(path):
        return
    import math
    import struct
    import wave
    rate, length = 48000, 3.0
    partials = [(110, 1.0, 1.1), (164.8, 0.55, 1.4), (233.1, 0.45, 1.8), (311.1, 0.3, 2.3), (466.2, 0.2, 3.2),
                (622.3, 0.12, 4.0)]
    samples = []
    for i in range(int(rate * length)):
        t = i / rate
        v = sum(a * math.exp(-t * d) * math.sin(2 * math.pi * f * t * (1 + 0.002 * math.sin(2 * math.pi * 3 * t)))
                for f, a, d in partials)
        v *= min(1, t / 0.01)
        samples.append(int(max(-1, min(1, 0.4 * v)) * 32767))
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(struct.pack(f'<{len(samples)}h', *samples))


def synth_sounds(folder):
    """Oyunda olmayan sesler: ıslık, rüzgâr, ring zili, horlama, su sıçraması, gök gürültüsü."""
    os.makedirs(folder, exist_ok=True)
    whistle = os.path.join(folder, 'whistle.wav')
    if not os.path.exists(whistle):
        # İki notalı ıslık: yükselen kayış, titreşimli uzun nota, düşen kayış (faz birikerek).
        import math
        import struct
        import wave
        rate, length = 48000, 1.8
        phase, samples = 0.0, []
        for i in range(int(rate * length)):
            t = i / rate
            if t < 0.3:
                f = 1200 + 600 * t / 0.3
            elif t < 1.25:
                f = 1800
            else:
                f = 1800 - 700 * min(1, (t - 1.25) / 0.5)
            f *= 1 + 0.012 * math.sin(2 * math.pi * 5.5 * t) * min(1, t / 0.5)
            phase += 2 * math.pi * f / rate
            env = min(1, t / 0.04) * min(1, (length - t) / 0.25)
            samples.append(int(0.45 * env * (math.sin(phase) + 0.08 * math.sin(2 * phase)) * 32767))
        with wave.open(whistle, 'wb') as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(rate)
            w.writeframes(struct.pack(f'<{len(samples)}h', *samples))
    wind = os.path.join(folder, 'wind.wav')
    if not os.path.exists(wind):
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i',
                        'anoisesrc=c=pink:a=0.5:d=3.2:r=48000', '-af',
                        'bandpass=f=500:w=300,tremolo=f=0.6:d=0.7,afade=t=in:d=0.4,afade=t=out:st=2.4:d=0.8',
                        wind], check=True)
    _bell(os.path.join(folder, 'bell.wav'))
    _lavfi(os.path.join(folder, 'snore.wav'), 'anoisesrc=c=brown:a=0.9:d=0.9:r=48000',
           'lowpass=f=260,tremolo=f=28:d=0.8,afade=t=in:d=0.45,afade=t=out:st=0.55:d=0.35,volume=4')
    _lavfi(os.path.join(folder, 'splash.wav'), 'anoisesrc=c=white:a=0.8:d=0.9:r=48000',
           'highpass=f=500,lowpass=f=6000,afade=t=in:d=0.01,afade=t=out:st=0.05:d=0.85:curve=exp')
    # Çöl videoları: yakınlaşma/uzaklaşma süpürmesi, derin vuruş, yükselen gerilim, gong.
    _lavfi(os.path.join(folder, 'whoosh-in.wav'), 'anoisesrc=c=pink:a=0.9:d=0.55:r=48000',
           "bandpass=f=900:w=700,afade=t=in:d=0.4:curve=exp,afade=t=out:st=0.4:d=0.15,volume=3")
    _lavfi(os.path.join(folder, 'whoosh-out.wav'), 'anoisesrc=c=pink:a=0.9:d=0.6:r=48000',
           "bandpass=f=500:w=500,afade=t=in:d=0.05,afade=t=out:st=0.1:d=0.5:curve=exp,volume=3")
    _lavfi(os.path.join(folder, 'boom.wav'), 'sine=f=48:d=1.4:r=48000',
           'afade=t=in:d=0.005,afade=t=out:st=0.05:d=1.35:curve=exp,volume=4')
    _lavfi(os.path.join(folder, 'riser.wav'), 'anoisesrc=c=white:a=0.6:d=0.9:r=48000',
           'highpass=f=1500,afade=t=in:d=0.85:curve=exp,afade=t=out:st=0.85:d=0.05,volume=2')
    _gong(os.path.join(folder, 'gong.wav'))
    _lavfi(os.path.join(folder, 'thunder.wav'), 'anoisesrc=c=brown:a=1.0:d=2.6:r=48000',
           'lowpass=f=180,afade=t=in:d=0.03,afade=t=out:st=0.25:d=2.3:curve=exp,volume=6')


VIDEOS = {
    'world': {'timeline': 'timeline.js', 'sources': CLIP_SOURCES, 'sounds': CLIP_SOUNDS,
              'stores': 'soon', 'name': 'pengolo-promo', 'music': 'home'},
    'style': {'timeline': 'timeline-style.js', 'sources': STYLE_SOURCES, 'sounds': STYLE_SOUNDS,
              'stores': 'apple', 'name': 'pengolo-style', 'music': 'shore'},
    'daily': {'timeline': 'timeline-daily.js', 'sources': DAILY_SOURCES, 'sounds': DAILY_SOUNDS,
              'stores': 'both', 'name': 'pengolo-daily', 'music': 'waves'},
    'duel': {'timeline': 'timeline-duel.js', 'sources': DUEL_SOURCES, 'sounds': DUEL_SOUNDS,
             'stores': 'both', 'name': 'pengolo-duel', 'music': 'spin'},
    'cpu': {'timeline': 'timeline-cpu.js', 'sources': CPU_SOURCES, 'sounds': CPU_SOUNDS,
            'stores': 'both', 'name': 'pengolo-cpu', 'music': 'valley'},
    # Sosyal medya için kısa, oyunla açılan sürüm (timeline-cpu-hook.js).
    'cpu-hook': {'timeline': 'timeline-cpu-hook.js', 'sources': CPU_SOURCES, 'sounds': CPU_SOUNDS,
                 'stores': 'both', 'name': 'pengolo-cpu-hook', 'music': 'valley'},
    'world-hook': {'timeline': 'timeline-world-hook.js', 'sources': CLIP_SOURCES, 'sounds': CLIP_SOUNDS,
                   'stores': 'both', 'name': 'pengolo-promo-hook', 'music': 'home'},
    'style-hook': {'timeline': 'timeline-style-hook.js', 'sources': STYLE_SOURCES, 'sounds': STYLE_SOUNDS,
                   'stores': 'both', 'name': 'pengolo-style-hook', 'music': 'shore'},
    'daily-hook': {'timeline': 'timeline-daily-hook.js', 'sources': DAILY_SOURCES, 'sounds': DAILY_SOUNDS,
                   'stores': 'both', 'name': 'pengolo-daily-hook', 'music': 'waves'},
    'duel-hook': {'timeline': 'timeline-duel-hook.js', 'sources': DUEL_SOURCES, 'sounds': DUEL_SOUNDS,
                  'stores': 'both', 'name': 'pengolo-duel-hook', 'music': 'spin'},
}


def option(name, fallback=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else fallback


def timeline(file, variant=''):
    """Zaman çizelgesini Node ile okur: T, CLIPS, SOUNDS. variant: çöl videosunun adı."""
    script = (
        f"global.window = {{DESERT_VARIANT: {json.dumps(variant)}}}; require(process.argv[1]);"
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
        # Ham kayıt silinmişse daha önce çıkarılmış kareler kullanılır.
        if not os.path.exists(raw) and os.path.isdir(folder) and os.listdir(folder):
            print(f'ham kayıt yok, var olan kareler kullanılıyor: {folder}', flush=True)
            continue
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


def soundtrack(promo, lang, out, video, sfx=None):
    """Efektleri zamanına koyar, altına ana ezgiyi döşer."""
    total = promo['T']['total']
    cues = [tuple(c) for c in promo['SOUNDS']]
    for clip in promo['CLIPS']:
        for at, name, level in video['sounds'][lang][clip['name']]:
            if at < clip['end'] - clip['start']:
                cues.append((clip['start'] + at, name, level))
    inputs = ['-i', os.path.join(SOUNDS, f"music-{video['music']}.wav")]
    # Çöl videolarında mistik ezgi öne çıkar (music_volume); diğerlerinde efektlerin altında kalır.
    chains = [f"[0:a]aloop=loop=-1:size=2e9,atrim=0:{total:.2f},volume={video.get('music_volume', 0.55)},"
              f'afade=t=in:d=0.4,afade=t=out:st={total - 1.2:.2f}:d=1.2[m]']
    labels = ['[m]']
    for i, (at, name, level) in enumerate(cues):
        own = os.path.join(sfx, f'{name}.wav') if sfx else None
        inputs += ['-i', own if own and os.path.exists(own) else os.path.join(SOUNDS, f'{name}.wav')]
        delay = int(at * 1000)
        chains.append(f'[{i + 1}:a]volume={level:.2f},adelay={delay}|{delay}[s{i}]')
        labels.append(f'[s{i}]')
    graph = ';'.join(chains) + f";{''.join(labels)}amix=inputs={len(labels)}:normalize=0,"
    graph += f'atrim=0:{total:.2f},loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000[a]'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inputs, '-filter_complex', graph,
                    '-map', '[a]', '-ac', '2', '-ar', '48000', out], check=True)


def main():
    kind = option('--video', 'world')
    if kind == 'desert':
        for variant in DESERT_VARIANTS:
            build(f'desert-{variant}')
    else:
        build(kind)


def build(kind):
    work = os.path.abspath(sys.argv[1])
    out = os.path.abspath(sys.argv[2])
    langs = option('--langs', 'tr,en').split(',')
    if kind.startswith('desert-'):
        variant = kind[len('desert-'):]
        promo = timeline('timeline-desert.js', variant)
        video = {'timeline': 'timeline-desert.js', 'sources': desert_sources(promo),
                 'sounds': {lang: {c['name']: [] for c in promo['CLIPS']} for lang in ('tr', 'en')},
                 'stores': 'apple', 'name': f'pengolo-{kind}', 'music': promo['music'], 'music_volume': 2.4}
    else:
        video = VIDEOS[kind]
        promo = timeline(video['timeline'])
    stores = option('--stores', video['stores'])
    os.makedirs(out, exist_ok=True)
    for lang in langs:
        extract_clips(work, lang, promo, video['sources'])
        if kind.startswith('desert-'):
            track_action(work, lang, promo)
        frames = os.path.join(work, f'frames-{kind}-{lang}-full')
        shutil.rmtree(frames, ignore_errors=True)
        render = ['node', os.path.join(HERE, 'render.mjs'), '--lang', lang, '--assets', work, '--out', frames,
                  '--video', kind, '--stores', stores]
        subprocess.run(render, check=True)
        audio = os.path.join(work, f'audio-{kind}-{lang}.wav')
        sfx = os.path.join(work, 'sfx')
        synth_sounds(sfx)
        soundtrack(promo, lang, audio, video, sfx)
        # Dosya adı: videonun kendi varsayılan mağaza düzeninde ek yok (ilk videonun adları değişmesin).
        suffix = '' if stores == video['stores'] else f'-{stores}'
        result = os.path.join(out, f"{video['name']}-{lang}{suffix}.mp4")
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-framerate', str(FPS),
                        '-i', os.path.join(frames, '%04d.png'), '-i', audio,
                        '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high',
                        '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-shortest',
                        '-movflags', '+faststart', result], check=True)
        # Kare klasörü yüzlerce MB tutar; video çıktıktan sonra gerekmez (--keep-frames ile kalır).
        if '--keep-frames' not in sys.argv:
            shutil.rmtree(frames, ignore_errors=True)
        print('hazır:', result, flush=True)


if __name__ == '__main__':
    main()
