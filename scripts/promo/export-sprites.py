#!/usr/bin/env python3
"""
Tanıtım videosunun penguen çizimlerini oyundan şeffaf PNG olarak alır.

  python3 scripts/promo/export-sprites.py <simülatör-udid> <çıktı-klasörü>

Uygulamanın geliştirme sürümü simülatörde açık, Metro çalışıyor olmalı.
dev/sprites ekranı bu betiğin sunduğu listeyi çizer ve her görüntüyü geri yollar.
"""
import base64
import http.server
import json
import os
import subprocess
import sys
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from sprites import CPU_SPRITES, DAILY_SPRITES, DESERT_SPRITES, DUEL_SPRITES, SPRITES, STYLE_SPRITES  # noqa: E402

PORT = 8799
BUNDLE = 'com.serhatonal.pengoloGame'


def main():
    udid, out = sys.argv[1], sys.argv[2]
    only = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
    os.makedirs(out, exist_ok=True)
    # --set style | daily | duel | cpu | desert: ikinci, üçüncü, dördüncü ya da beşinci videonun çizimleri.
    chosen = sys.argv[sys.argv.index('--set') + 1] if '--set' in sys.argv else 'world'
    pool = {'style': STYLE_SPRITES, 'daily': DAILY_SPRITES, 'duel': DUEL_SPRITES, 'cpu': CPU_SPRITES,
            'desert': DESERT_SPRITES}.get(chosen, SPRITES)
    wanted = [s for s in pool if not only or s['name'] in only]
    received = set()
    command = {'id': int(time.time()), 'route': '/dev/sprites'}

    class Handler(http.server.BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_GET(self):
            path = self.path.split('?')[0]
            body = json.dumps(command if path == '/cmd.json' else wanted).encode()
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(body)

        def do_POST(self):
            length = int(self.headers['Content-Length'])
            payload = json.loads(self.rfile.read(length))
            if payload.get('data'):
                with open(os.path.join(out, payload['name'] + '.png'), 'wb') as f:
                    f.write(base64.b64decode(payload['data']))
                received.add(payload['name'])
                print('ok', payload['name'], flush=True)
            else:
                print('BOŞ', payload['name'], flush=True)
            self.send_response(200)
            self.end_headers()

    server = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    # Uzaktan kumanda sunucuyu yalnızca açılışta arar: sunucu kalktıktan sonra uygulama yeniden açılır.
    subprocess.run(['xcrun', 'simctl', 'terminate', udid, BUNDLE], capture_output=True)
    subprocess.run(['xcrun', 'simctl', 'launch', udid, BUNDLE, '--initialUrl', 'http://localhost:8081'],
                   capture_output=True)
    time.sleep(25)
    # İlk okunan komut yalnızca başlangıç sayılır: kimlik bir kez daha artırılır.
    command['id'] += 1
    deadline = time.time() + 30 + len(wanted) * 2
    while len(received) < len(wanted) and time.time() < deadline:
        time.sleep(0.5)
    print(f'{len(received)}/{len(wanted)} görüntü')
    server.shutdown()


if __name__ == '__main__':
    main()
