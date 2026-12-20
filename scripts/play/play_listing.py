"""Play mağaza girişini (metin + görseller) Android Publisher API ile yükler.

  python3 -I scripts/play/play_listing.py ~/.android-keys/play-publisher.json \\
      com.serhatonal.pengoloGame docs/1.0/play/listing

Görseller scripts/make-play-assets.py ile üretilir. fastlane supply, hiçbir
track'te sürüm yokken mağaza girişini yükleyemediği için bu betik var.
Service account'un Play Console'da "Manage store presence" ve (uygulama henüz
yayınlanmadıysa) "Edit and delete draft apps" izni olmalı.
"""
import base64
import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request

KEY_FILE, PACKAGE, LISTING = sys.argv[1], sys.argv[2], sys.argv[3]
API = f'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/{PACKAGE}'
UPLOAD = f'https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/{PACKAGE}'


def b64(data):
    return base64.urlsafe_b64encode(data).rstrip(b'=').decode()


def token():
    sa = json.load(open(KEY_FILE))
    now = int(time.time())
    header = b64(json.dumps({'alg': 'RS256', 'typ': 'JWT'}).encode())
    claims = b64(json.dumps({
        'iss': sa['client_email'], 'scope': 'https://www.googleapis.com/auth/androidpublisher',
        'aud': sa['token_uri'], 'iat': now, 'exp': now + 3600,
    }).encode())
    unsigned = f'{header}.{claims}'.encode()
    fd, path = tempfile.mkstemp(dir=os.path.dirname(os.path.abspath(__file__)))
    try:
        os.write(fd, sa['private_key'].encode())
        os.close(fd)
        sig = subprocess.run(['openssl', 'dgst', '-sha256', '-sign', path], input=unsigned,
                             capture_output=True, check=True).stdout
    finally:
        os.remove(path)
    body = f'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion={unsigned.decode()}.{b64(sig)}'
    req = urllib.request.Request(sa['token_uri'], data=body.encode(),
                                 headers={'Content-Type': 'application/x-www-form-urlencoded'})
    return json.load(urllib.request.urlopen(req))['access_token']


TOKEN = token()


def call(method, url, body=None, content_type='application/json'):
    data = json.dumps(body).encode() if isinstance(body, (dict, list)) else body
    req = urllib.request.Request(url, data=data, method=method,
                                 headers={'Authorization': f'Bearer {TOKEN}', 'Content-Type': content_type})
    try:
        raw = urllib.request.urlopen(req).read()
        return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        sys.exit(f'{method} {url}\n{e.code} {e.read().decode()}')


def read(path):
    return open(path, encoding='utf-8').read().rstrip('\n')


edit = call('POST', f'{API}/edits')['id']
E = f'{API}/edits/{edit}'
EU = f'{UPLOAD}/edits/{edit}'
print('details:', call('GET', f'{E}/details'))

for locale in sorted(os.listdir(LISTING)):
    d = os.path.join(LISTING, locale)
    if not os.path.isdir(d):
        continue
    call('PUT', f'{E}/listings/{locale}', {
        'language': locale,
        'title': read(os.path.join(d, 'title.txt')),
        'shortDescription': read(os.path.join(d, 'short_description.txt')),
        'fullDescription': read(os.path.join(d, 'full_description.txt')),
    })
    print(locale, 'metin yüklendi')
    images = os.path.join(d, 'images')
    for kind, rel in [('icon', 'icon.png'), ('featureGraphic', 'featureGraphic.png')]:
        call('DELETE', f'{E}/listings/{locale}/{kind}')
        call('POST', f'{EU}/listings/{locale}/{kind}?uploadType=media',
             open(os.path.join(images, rel), 'rb').read(), 'image/png')
    call('DELETE', f'{E}/listings/{locale}/phoneScreenshots')
    shots = sorted(os.listdir(os.path.join(images, 'phoneScreenshots')))
    for name in shots:
        call('POST', f'{EU}/listings/{locale}/phoneScreenshots?uploadType=media',
             open(os.path.join(images, 'phoneScreenshots', name), 'rb').read(), 'image/png')
    print(locale, f'ikon, feature graphic ve {len(shots)} ekran görüntüsü yüklendi')

# PLAY_HOLD_REVIEW=1: değişiklikler incelemeye gitmez; Play Console > Yayın özeti'nden elle gönderilir.
HOLD = '?changesNotSentForReview=true' if os.environ.get('PLAY_HOLD_REVIEW') == '1' else ''
print('commit:', call('POST', f'{E}:commit{HOLD}'))
