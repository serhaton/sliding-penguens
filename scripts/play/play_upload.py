"""AAB'yi Play'de bir test track'ine yükler ve yayınlar.

  python3 -I scripts/play/play_upload.py ~/.android-keys/play-publisher.json \\
      android/app/build/outputs/bundle/release/app-release.aab internal "<en-US notu>" "<tr-TR notu>" [draft]

Track: internal | alpha (closed testing) | beta (open testing) | production.
Son argüman `draft` verilirse sürüm taslak olarak kalır: Play Console'da incelemeye
gönderip yayına almak geliştiricinin elinde olur (production için böyle kullanılır).
Notlar dosya yoluyla da verilebilir (@dosya).
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
KEY, AAB, TRACK, NOTE_EN, NOTE_TR = sys.argv[1:6]
STATUS = 'draft' if sys.argv[6:7] == ['draft'] else 'completed'
NOTE_EN, NOTE_TR = [open(n[1:]).read().strip() if n.startswith('@') else n for n in (NOTE_EN, NOTE_TR)]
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
    'status': STATUS,
    'releaseNotes': [{'language': 'en-US', 'text': NOTE_EN}, {'language': 'tr-TR', 'text': NOTE_TR}],
}]})
# PLAY_HOLD_REVIEW=1: değişiklikler incelemeye gitmez; Play Console > Yayın özeti'nden elle gönderilir.
HOLD = '?changesNotSentForReview=true' if os.environ.get('PLAY_HOLD_REVIEW') == '1' else ''
print('commit:', call('POST', f'{E}:commit{HOLD}'))
