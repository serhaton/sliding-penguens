#!/usr/bin/env python3
"""
App Store önizleme videolarını simülatörden kaydeder (geliştirici aracı; ffmpeg gerekir).

Dokunmadan çalışır: geliştirme sürümündeki uzaktan kumanda ekranları gezer,
bölümler `?auto=` ile kendi çözümüyle oynanır, düello `?demo=1` ile iki tarafı
da bilgisayarın oynadığı maç olarak gösterilir. Görüntü oyunun kendi ekranıdır.

  python3 scripts/record-previews.py <simülatör-udid> <iphone|ipad> [--langs en,tr] [--only 1,3] [--app <Pengolo.app>]

Günlük tur videosu (2) bulmacayı ve çarkı gerçekten oynar; ikisi de günde bir
kezdir. Bu yüzden her dilden önce uygulama silinip yeniden kurulur (temiz veri).

Çıktı: store-previews/<dil>/<cihaz>/preview-N.mp4 (git'e girmez)

Apple'ın ölçüleri (Kasım 2026): iPhone 886×1920, iPad 1200×1600; 15–30 saniye;
H.264 High 4.0, en çok 30 kare/sn, 10–12 Mbps; stereo AAC 256 kbps.

Ses: simülatör ses kaydetmez. Videoya oyunun kendi fon müziği eklenir; her
adımda, oyunda o ekranda çalan ezgi çalar (menülerde ana tema, bölümlerde o
bölgenin ezgisi). Dokunma ve kayma gibi efekt sesleri videoda yoktur: görüntüyle
tam eşleştirilemezler.

Gerekenler: Metro çalışıyor olmalı, geliştirme derlemesi (build/simdbg) hazır olmalı.
Yalnızca tanıtım verisi yüklenebilecek bir simülatörde kullan (dev/seed cüzdana yazar).
"""
import datetime
import glob
import importlib.util
import json
import os
import signal
import subprocess
import sys
import tempfile
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('shots', os.path.join(ROOT, 'scripts', 'store-shots.py'))
shots = importlib.util.module_from_spec(spec)
spec.loader.exec_module(shots)

SIZES = {'iphone': (886, 1920), 'ipad': (1200, 1600)}


def solution(level_id):
    for path in glob.glob(os.path.join(ROOT, 'src', 'data', 'levels', 'world*.json')):
        with open(path) as f:
            for level in json.load(f):
                if level['id'] == str(level_id) and level.get('solution'):
                    return level['solution']
    raise SystemExit(f'{level_id}. bölümün çözümü yok')


def play(level_id, hold=4.0):
    """Bölümü kendi çözümüyle oynatan adım: hamle başına 1,5 sn + kayma, sonra bitiş kartı."""
    moves = solution(level_id)
    return (f'/level/{level_id}?auto={",".join(moves)}', 1.5 + len(moves) * 1.75 + hold)


def daily_tour():
    """Günlük tur: bulmaca kendi çözümüyle oynanır, bitiş kartı çarka götürür, çark döner."""
    with open(os.path.join(ROOT, 'src', 'data', 'daily', 'puzzles.json')) as f:
        pool = json.load(f)
    # src/game/daily.ts ile aynı seçim; tanıtım verisindeki oyuncu uyuyan pengueni henüz görmemiştir.
    index = (datetime.date.today() - datetime.date(1970, 1, 1)).days % len(pool)
    while index > 0 and any(p.get('asleep') for p in pool[index]['penguins']):
        index -= 1
    puzzle = 1.5 + len(pool[index]['solution']) * 1.75 + 1.0 + 3.0  # hamleler + kart + kartın bekleyişi
    wheel = 0.9 + 7.0 + 2.6  # bekleme + dönüş + ödül
    return ('/daily/puzzle?auto=1', puzzle + wheel, [('shore', puzzle), ('home', wheel)])


# Her video: (rota, saniye[, ezgiler]) adımları. Toplam 15–30 saniye olmalı.
VIDEOS = {
    1: [("/", 2.0), play(16, 3.5), ('/map?overview=1', 4.0)],
    2: [daily_tour()],
    3: [play(62, 2.5), ('/duel/play?mode=cpu&difficulty=hard&demo=1&rival=red', 8.5), ('/profile', 3.5)],
}


SOUNDS = os.path.join(ROOT, 'assets', 'sounds')
# Bölgelerin ezgileri, 10'ar bölümlük sırayla (bkz. src/game/music.ts).
REGION_TRACKS = ['shore', 'spin', 'waves', 'thin', 'pass', 'lake', 'valley', 'snore', 'dream']
# Ekran değişimi komuttan biraz sonra görünür (yoklama aralığı + geçiş): müzik de o kadar geç değişir.
SWITCH_LAG = 0.6


def track_for(route):
    """Oyunda bu ekranda çalan ezgi."""
    if route.startswith('/level/'):
        number = int(route.split('/')[2].split('?')[0])
        return REGION_TRACKS[min(len(REGION_TRACKS) - 1, (number - 1) // 10)]
    return 'home'


def first_lags(steps):
    """İlk adım ana ekran değilse o ekran da komuttan sonra, gecikmeyle açılır."""
    return steps[0][0] != '/'


def soundtrack(steps, duration):
    """Adımlardan ses bölümleri çıkarır: [(ezgi, saniye)]. Art arda aynı ezgi tek bölüm olur."""
    segments = []
    for i, (route, seconds, *tracks) in enumerate(steps):
        # Adım kendi ezgilerini verdiyse (tek rotada ekran değişiyorsa) onlar kullanılır.
        parts = [list(part) for part in tracks[0]] if tracks else [[track_for(route), seconds]]
        # İlk ekran kayıt başlarken zaten açıktır; sonrakiler gecikmeyle görünür.
        if i == 0 and (len(steps) > 1 or first_lags(steps)):
            parts[0][1] += SWITCH_LAG
        if i == len(steps) - 1 and len(steps) > 1:
            parts[-1][1] -= SWITCH_LAG
        for track, length in parts:
            if segments and segments[-1][0] == track:
                segments[-1][1] += length
            else:
                segments.append([track, length])
    # Son bölüm videonun sonuna kadar uzar.
    segments[-1][1] = max(1.0, duration - sum(length for _, length in segments[:-1]))
    return segments


def record(udid, steps, raw):
    recorder = subprocess.Popen(
        ['xcrun', 'simctl', 'io', udid, 'recordVideo', '--codec=h264', '--force', raw],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    time.sleep(2.0)  # kaydın başlaması
    return recorder


def encode(raw, out, size, start, duration, steps):
    width, height = size
    os.makedirs(os.path.dirname(out), exist_ok=True)
    segments = soundtrack(steps, duration)
    inputs, chains = [], []
    for i, (track, length) in enumerate(segments):
        inputs += ['-i', os.path.join(SOUNDS, f'music-{track}.wav')]
        # Her ezgi baştan başlar; bölümler kısa bir kısılma ve açılmayla birbirine bağlanır.
        chains.append(
            f'[{i + 1}:a]atrim=0:{length:.2f},afade=t=in:d=0.25,afade=t=out:st={max(0, length - 0.35):.2f}:d=0.35[m{i}]')
    mix = ''.join(f'[m{i}]' for i in range(len(segments)))
    # Müzik dosyaları oyunda efektlerin altında kalsın diye kısıktır; videoda normal düzeye çıkarılır.
    audio = (';'.join(chains) + f';{mix}concat=n={len(segments)}:v=0:a=1,loudnorm=I=-17:TP=-1.5:LRA=11,'
             f'afade=t=out:st={max(0, duration - 0.9):.2f}:d=0.9,aresample=48000[a]')
    subprocess.run(
        ['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{start:.2f}', '-i', raw, *inputs,
         '-t', f'{duration:.2f}',
         # Genişliğe göre ölçekle, fazla yüksekliği ortadan kırp (telefon oranı birkaç piksel farklıdır).
         '-filter_complex', f'[0:v]scale={width}:-2:flags=lanczos,crop={width}:{height},fps=30[v];{audio}',
         '-map', '[v]', '-map', '[a]',
         '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.0', '-pix_fmt', 'yuv420p',
         '-b:v', '10M', '-maxrate', '12M', '-bufsize', '20M',
         '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-ac', '2',
         '-movflags', '+faststart', out],
        check=True,
    )


def main():
    udid, device = sys.argv[1], sys.argv[2]
    size = SIZES[device]
    langs = (shots.option('--langs') or 'en,tr').split(',')
    only = [int(n) for n in (shots.option('--only') or '1,2,3').split(',')]
    # Geçici dosyalar proje dışında durur: proje içine yazmak Metro'yu tetikler ve
    # kayda "Refreshing…" şeridi girer. Bu yüzden videolar da en sonda kodlanır.
    work = os.path.join(tempfile.gettempdir(), 'pengolo-previews')
    os.makedirs(work, exist_ok=True)
    remote = shots.Remote(os.path.join(work, 'remote'))

    app = shots.option('--app') or os.path.join(
        ROOT, 'build', 'simdbg', 'Build', 'Products', 'Debug-iphonesimulator', 'Pengolo.app')
    shots.sim('status_bar', udid, 'override', '--time', '9:41', '--batteryState', 'charged', '--batteryLevel', '100',
              '--wifiBars', '3', '--cellularBars', '4')

    pending = []
    for lang in langs:
        # Temiz veri: günlük bulmaca ve çark her dilde yeniden oynanabilsin.
        shots.sim('terminate', udid, shots.BUNDLE)
        shots.sim('uninstall', udid, shots.BUNDLE)
        installed = shots.sim('install', udid, app)
        if installed.returncode != 0:
            raise SystemExit('kurulamadı: ' + installed.stderr.strip())
        shots.sim('spawn', udid, 'defaults', 'write', shots.BUNDLE, 'EXDevMenuIsOnboardingFinished', '-bool', 'YES')
        shots.sim('spawn', udid, 'defaults', 'write', shots.BUNDLE, 'EXDevMenuShowFloatingActionButton', '-bool', 'NO')
        # Temiz kurulumun ilk açılışında geliştirici menüsü kendiliğinden açılır; ikinci açılışta açılmaz.
        shots.sim('launch', udid, shots.BUNDLE, '--initialUrl', 'http://localhost:8081')
        time.sleep(25)
        shots.sim('terminate', udid, shots.BUNDLE)
        shots.sim('launch', udid, shots.BUNDLE, '--initialUrl', 'http://localhost:8081')
        time.sleep(30)
        remote.go('/dev/seed?lang=' + lang, 8)
        for number in only:
            steps = VIDEOS[number]
            total = sum(step[1] for step in steps)
            assert 15 <= total <= 30, (number, total)
            remote.go('/', 2.5)
            raw = os.path.join(work, f'{device}-{lang}-{number}.mov')
            # Videonun ilk karesi ilk adımın ekranı olsun diye önce oraya gidilir, sonra kayıt başlar.
            first_route, first_seconds = steps[0][:2]
            if first_route == '/':
                recorder = record(udid, steps, raw)
                started = time.time()
                time.sleep(first_seconds)
            else:
                recorder = record(udid, steps, raw)
                started = time.time()
                remote.go(first_route, first_seconds)
            for route, seconds, *_ in steps[1:]:
                remote.go(route, seconds)
            elapsed = time.time() - started
            recorder.send_signal(signal.SIGINT)
            recorder.wait(timeout=30)
            pending.append((raw, lang, number, elapsed, steps))
    remote.go('/', 1)
    for raw, lang, number, elapsed, steps in pending:
        out = os.path.join(ROOT, 'store-previews', lang, device, f'preview-{number}.mp4')
        # Kaydın ilk 2 saniyesi bekleme payıdır; video ilk adımla başlar.
        encode(raw, out, size, 2.0, min(29.5, elapsed), steps)
        print(lang, device, number, f'{elapsed:.1f}s', flush=True)


if __name__ == '__main__':
    main()
