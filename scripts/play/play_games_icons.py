"""Play Games başarım simgelerini yükler (docs/1.0/achievements/<anahtar>.png → 512×512).

  python3 -I scripts/play/play_games_icons.py [anahtar ...]

Anahtar verilmezse simgesi olmayan bütün başarımlar yüklenir. Giriş
play_games_config.py ile aynı (sahibin OAuth yenileme anahtarı).
"""
import io
import os
import sys
import urllib.error
import urllib.request

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'play_games_config.py')).read().split('assert sum(')[0]
argv, sys.argv = sys.argv[1:], ['x']
exec(src)

UPLOAD = 'https://gamesconfiguration.googleapis.com/upload/games/v1configuration/images'
BADGES = os.path.join(ROOT, 'docs', '1.0', 'achievements')

by_name = {en_name(a): a for a in listing('achievements')}
for key, _points, en_t, *_ in ACHIEVEMENTS:
    if argv and key not in argv:
        continue
    item = by_name.get(en_t)
    if item is None:
        print('Play Games’te yok:', key)
        continue
    detail = item.get('published') or item.get('draft') or {}
    if not argv and detail.get('iconUrl'):
        continue
    buf = io.BytesIO()
    Image.open(os.path.join(BADGES, key + '.png')).convert('RGBA').resize((512, 512), Image.LANCZOS).save(buf, 'PNG')
    req = urllib.request.Request(f"{UPLOAD}/{item['id']}/imageType/ACHIEVEMENT_ICON?uploadType=media",
                                 data=buf.getvalue(), method='POST',
                                 headers={'Authorization': f'Bearer {TOKEN}', 'Content-Type': 'image/png'})
    try:
        urllib.request.urlopen(req).read()
    except urllib.error.HTTPError as e:
        sys.exit(f'{key}: {e.code} {e.read().decode()}')
    print('simge yüklendi:', key)
