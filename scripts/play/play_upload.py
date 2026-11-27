"""AAB'yi Play'de bir test track'ine yükler ve yayınlar.

  python3 -I scripts/play/play_upload.py ~/.android-keys/play-publisher.json \\
      android/app/build/outputs/bundle/release/app-release.aab internal "<en-US notu>" "<tr-TR notu>"

Track: internal | alpha (closed testing) | beta (open testing). Production için
service account'un izni yok (bilerek).
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
KEY, AAB, TRACK, NOTE_EN, NOTE_TR = sys.argv[1:6]
sys.argv = ['x', KEY, 'com.serhatonal.pengoloGame', '/nonexistent']
exec(open(os.path.join(HERE, 'play_listing.py')).read().split("edit = call('POST'")[0])

edit = call('POST', f'{API}/edits')['id']
E, EU = f'{API}/edits/{edit}', f'{UPLOAD}/edits/{edit}'
print('yükleniyor:', os.path.getsize(AAB) // 1_000_000, 'MB', flush=True)
bundle = call('POST', f'{EU}/bundles?uploadType=media', open(AAB, 'rb').read(), 'application/octet-stream')
code = str(bundle['versionCode'])
print('versionCode', code)
call('PUT', f'{E}/tracks/{TRACK}', {'track': TRACK, 'releases': [{
    'versionCodes': [code],
    'status': 'completed',
    'releaseNotes': [{'language': 'en-US', 'text': NOTE_EN}, {'language': 'tr-TR', 'text': NOTE_TR}],
}]})
print('commit:', call('POST', f'{E}:commit'))
