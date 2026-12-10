#!/usr/bin/env python3
"""
Tanıtım videosunun oynanış kayıtlarını simülatörden alır (geliştirici aracı; ffmpeg gerekir).

  python3 scripts/promo/record-clips.py <simülatör-udid> <çıktı-klasörü> [--langs tr,en] [--levels 9,20]

Her dil ve bölüm için ham bir kayıt çıkar: <çıktı>/<dil>-<bölüm>.mov. Bölüm kendi
çözümüyle oynanır (?auto=), sonra bitiş kartı görünene kadar beklenir. Hangi
parçaların videoya gireceği make-video.py içinde seçilir.

Gerekenler: Metro çalışıyor, geliştirme derlemesi simülatörde kurulu olmalı.
Tanıtım verisi (dev/seed) cüzdana yazar: yalnızca bu iş için kullanılan simülatörde çalıştır.
"""
import importlib.util
import os
import subprocess
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, path))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


shots = load('shots', 'scripts/store-shots.py')
previews = load('previews', 'scripts/record-previews.py')


def main():
    udid, out = sys.argv[1], sys.argv[2]
    langs = (shots.option('--langs') or 'tr,en').split(',')
    levels = [int(n) for n in (shots.option('--levels') or '9,20').split(',')]
    os.makedirs(out, exist_ok=True)
    remote = shots.Remote(os.path.join(out, '.remote'))

    shots.sim('terminate', udid, shots.BUNDLE)
    shots.sim('launch', udid, shots.BUNDLE, '--initialUrl', 'http://localhost:8081')
    time.sleep(25)
    for lang in langs:
        remote.go('/dev/seed?lang=' + lang, 8)
        for level in levels:
            remote.go('/', 2.5)
            route, seconds = previews.play(level, hold=float(shots.option('--hold') or 4.5))
            raw = os.path.join(out, f'{lang}-{level}.mov')
            recorder = previews.record(udid, [], raw)
            remote.go(route, seconds + previews.SWITCH_LAG)
            recorder.send_signal(2)  # SIGINT: kayıt düzgün kapanır
            recorder.wait()
            print(lang, level, 'ok' if os.path.exists(raw) else 'HATA', flush=True)
    remote.go('/', 1)


if __name__ == '__main__':
    main()
