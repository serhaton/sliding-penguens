"""Play Games başarımlarını ve liderlik tablolarını oluşturur, kimlikleri koda yazar.

  python3 -I scripts/play/play_games_config.py

Play Games Services Publishing API (gamesconfiguration) service account kabul
etmiyor ("not authorized to call the configuration API"); Play Console sahibinin
kendi hesabıyla girmek gerekiyor. Bu yüzden ilk çalıştırmada tarayıcıda Google
girişi açılır. Masaüstü istemcisi Pengolo Cloud projesinde ("Pengolo CLI"):
  ~/.android-keys/pengolo-cli-oauth.json   istemci (Download JSON)
  ~/.android-keys/pengolo-cli-token.json   girişten sonra saklanan yenileme anahtarı

Var olan kayıtlar (aynı İngilizce adla) yeniden oluşturulmaz. Sonunda
src/services/playGames.config.ts ve app.json'daki projectId güncellenir.
"""
import http.server
import json
import os
import re
import secrets
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KEYS = os.path.expanduser('~/.android-keys')
CLIENT_FILE = os.path.join(KEYS, 'pengolo-cli-oauth.json')
TOKEN_FILE = os.path.join(KEYS, 'pengolo-cli-token.json')
SCOPE = 'https://www.googleapis.com/auth/androidpublisher'
PROJECT_ID = '438692253393'
API = f'https://gamesconfiguration.googleapis.com/games/v1configuration/applications/{PROJECT_ID}'

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from games_data import ACHIEVEMENTS, LEADERBOARDS  # noqa: E402

def post_form(url, fields):
    req = urllib.request.Request(url, data=urllib.parse.urlencode(fields).encode(),
                                 headers={'Content-Type': 'application/x-www-form-urlencoded'})
    return json.load(urllib.request.urlopen(req))


def login(client):
    """Yerel bir adrese dönen tarayıcı girişi (loopback), yenileme anahtarını saklar."""
    code_holder = {}
    state = secrets.token_urlsafe(16)

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            if q.get('state', [''])[0] == state and 'code' in q:
                code_holder['code'] = q['code'][0]
                msg = 'Pengolo: giris tamam, bu sekmeyi kapatabilirsin.'
            else:
                msg = 'Pengolo: giris basarisiz: ' + q.get('error', ['?'])[0]
            self.send_response(200)
            self.send_header('Content-Type', 'text/plain; charset=utf-8')
            self.end_headers()
            self.wfile.write(msg.encode())

        def log_message(self, *args):
            pass

    server = http.server.HTTPServer(('127.0.0.1', 0), Handler)
    redirect = f'http://127.0.0.1:{server.server_port}'
    url = client['auth_uri'] + '?' + urllib.parse.urlencode({
        'client_id': client['client_id'], 'redirect_uri': redirect, 'response_type': 'code',
        'scope': SCOPE, 'access_type': 'offline', 'prompt': 'consent', 'state': state,
    })
    print('Tarayıcıda Google girişi açılıyor. Açılmazsa bu adresi aç:\n' + url, flush=True)
    subprocess.run(['open', url])
    while 'code' not in code_holder:
        server.handle_request()
    tokens = post_form(client['token_uri'], {
        'code': code_holder['code'], 'client_id': client['client_id'],
        'client_secret': client['client_secret'], 'redirect_uri': redirect, 'grant_type': 'authorization_code',
    })
    fd = os.open(TOKEN_FILE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w') as f:
        json.dump({'refresh_token': tokens['refresh_token']}, f)
    return tokens['access_token']


def access_token():
    client = json.load(open(CLIENT_FILE))['installed']
    if os.path.exists(TOKEN_FILE):
        refresh = json.load(open(TOKEN_FILE))['refresh_token']
        try:
            return post_form(client['token_uri'], {
                'refresh_token': refresh, 'client_id': client['client_id'],
                'client_secret': client['client_secret'], 'grant_type': 'refresh_token',
            })['access_token']
        except urllib.error.HTTPError:
            pass  # süresi dolmuş ya da geri alınmış: yeniden giriş
    return login(client)


TOKEN = access_token()


def call(method, url, body=None):
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None, method=method,
                                 headers={'Authorization': f'Bearer {TOKEN}', 'Content-Type': 'application/json'})
    try:
        raw = urllib.request.urlopen(req).read()
        return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        sys.exit(f'{method} {url}\n{e.code} {e.read().decode()}')


def listing(kind):
    items, page = [], None
    while True:
        r = call('GET', f'{API}/{kind}?maxResults=200' + (f'&pageToken={page}' if page else ''))
        items += r.get('items', [])
        page = r.get('nextPageToken')
        if not page:
            return items


def bundle(en, tr):
    return {'kind': 'gamesConfiguration#localizedStringBundle', 'translations': [
        {'kind': 'gamesConfiguration#localizedString', 'locale': 'en-US', 'value': en},
        {'kind': 'gamesConfiguration#localizedString', 'locale': 'tr-TR', 'value': tr},
    ]}


def en_name(item):
    return next(t['value'] for t in item['draft']['name']['translations'] if t['locale'] == 'en-US')


assert sum(a[1] for a in ACHIEVEMENTS) <= 1000 and all(a[1] % 5 == 0 for a in ACHIEVEMENTS)
ids = {}

existing = {en_name(a): a['id'] for a in listing('achievements')}
for rank, (key, points, en_t, en_d, tr_t, tr_d) in enumerate(ACHIEVEMENTS, start=1):
    game_id = 'sp_ach_' + key.replace('-', '_')
    if en_t in existing:
        ids[game_id] = existing[en_t]
        continue
    made = call('POST', f'{API}/achievements', {
        'kind': 'gamesConfiguration#achievementConfiguration',
        'achievementType': 'STANDARD',
        'initialState': 'REVEALED',
        'draft': {
            'kind': 'gamesConfiguration#achievementConfigurationDetail',
            'name': bundle(en_t, tr_t), 'description': bundle(en_d, tr_d),
            'pointValue': points, 'sortRank': rank,
        },
    })
    ids[game_id] = made['id']
    print('başarım', game_id, '→', made['id'])

existing = {en_name(l): l['id'] for l in listing('leaderboards')}
for rank, (game_id, maximum, en_t, tr_t) in enumerate(LEADERBOARDS, start=1):
    if en_t in existing:
        ids[game_id] = existing[en_t]
        continue
    made = call('POST', f'{API}/leaderboards', {
        'kind': 'gamesConfiguration#leaderboardConfiguration',
        'scoreOrder': 'LARGER_IS_BETTER', 'scoreMin': '0', 'scoreMax': str(maximum),
        'draft': {
            'kind': 'gamesConfiguration#leaderboardConfigurationDetail',
            'name': bundle(en_t, tr_t), 'sortRank': rank,
            'scoreFormat': {'numberFormatType': 'NUMERIC', 'numDecimalPlaces': 0},
        },
    })
    ids[game_id] = made['id']
    print('tablo', game_id, '→', made['id'])

# Kimlikleri koda yaz.
cfg = os.path.join(ROOT, 'src', 'services', 'playGames.config.ts')
text = open(cfg).read()
for game_id, pgs_id in ids.items():
    text, n = re.subn(rf"(\b{game_id}: )'[^']*'", rf"\1'{pgs_id}'", text)
    assert n == 1, game_id
open(cfg, 'w').write(text)

app = os.path.join(ROOT, 'app.json')
text = open(app).read()
text, n = re.subn(r'("\./plugins/withPlayGames",\s*\{\s*"projectId": )"[^"]*"', rf'\1"{PROJECT_ID}"', text)
assert n == 1
open(app, 'w').write(text)
print(f'{len(ids)} kimlik playGames.config.ts dosyasına, proje kimliği app.json dosyasına yazıldı.')
