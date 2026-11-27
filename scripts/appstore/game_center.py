"""Game Center başarımlarını ve liderlik tablolarını App Store Connect'te oluşturur.

  python3 -I scripts/appstore/game_center.py

`asc` komut satırı aracını ve onda tanımlı App Store Connect API anahtarını
kullanır. Kimlikler oyunun kullandıklarıyla aynıdır (`sp_ach_…`, `sp_lb_…`;
bkz. src/game/achievements.ts). Var olan kayıtlar atlanır; eksik dil ya da
görsel tamamlanır. Rozetler scripts/make-achievement-badges.py ile üretilir.

Apple sınırları: başarım başına en fazla 100 puan, toplam 1000.
"""
import json
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'scripts'))
from games_data import ACHIEVEMENTS, LEADERBOARDS  # noqa: E402

APP = '6836513717'
BADGES = os.path.join(ROOT, 'docs', '1.0', 'achievements')
LOCALES = ('en-US', 'tr')


def asc(*args, ok_if=None):
    out = subprocess.run(['asc', *args, '--output', 'json'], capture_output=True, text=True)
    if out.returncode != 0:
        if ok_if and ok_if in (out.stderr + out.stdout):
            return {}
        sys.exit(f'asc {" ".join(args)}\n{out.stderr or out.stdout}')
    return json.loads(out.stdout) if out.stdout.strip() else {}


def items(result):
    data = result.get('data', [])
    return data if isinstance(data, list) else [data]


def by_vendor(kind):
    found = {}
    for item in items(asc('game-center', kind, 'list', '--app', APP, '--paginate')):
        found[item['attributes']['vendorIdentifier']] = item['id']
    return found


points = {key: min(p, 100) for key, p, *_ in ACHIEVEMENTS}
assert sum(points.values()) <= 1000

# Game Center adı en fazla 30 karakter; Play'deki ad (games_data) daha uzun olabilir.
SHORT_NAMES = {"Block your rival's path 3 times": 'Block your rival 3 times'}
ACHIEVEMENTS = [(k, p, SHORT_NAMES.get(en_t, en_t), en_d, tr_t, tr_d) for k, p, en_t, en_d, tr_t, tr_d in ACHIEVEMENTS]
for _, _, en_t, _, tr_t, _ in ACHIEVEMENTS:
    assert len(en_t) <= 30 and len(tr_t) <= 30, (en_t, tr_t)

existing = by_vendor('achievements')
for key, _, en_t, en_d, tr_t, tr_d in ACHIEVEMENTS:
    vendor = 'sp_ach_' + key.replace('-', '_')
    ach = existing.get(vendor)
    if not ach:
        ach = asc('game-center', 'achievements', 'create', '--app', APP, '--reference-name', en_t,
                  '--vendor-id', vendor, '--points', str(points[key]), '--show-before-earned=true')['data']['id']
        print('başarım', vendor, ach, flush=True)
    locs = {l['attributes']['locale']: l for l in
            items(asc('game-center', 'achievements', 'localizations', 'list', '--achievement-id', ach))}
    for locale, name, desc in (('en-US', en_t, en_d), ('tr', tr_t, tr_d)):
        loc = locs.get(locale)
        if not loc:
            loc = asc('game-center', 'achievements', 'localizations', 'create', '--achievement-id', ach,
                      '--locale', locale, '--name', name,
                      '--before-earned-description', desc, '--after-earned-description', desc)['data']
        # Liste çıktısı görselin varlığını göstermiyor: yüklemeyi dene, "zaten var" başarıdır.
        asc('game-center', 'achievements', 'images', 'upload', '--localization-id', loc['id'],
            '--file', os.path.join(BADGES, key + '.png'), ok_if='An image already exists')
        print('  ', locale, 'tamam', flush=True)

existing = by_vendor('leaderboards')
for vendor, maximum, en_t, tr_t in LEADERBOARDS:
    board = existing.get(vendor)
    if not board:
        board = asc('game-center', 'leaderboards', 'create', '--app', APP, '--reference-name', en_t,
                    '--vendor-id', vendor, '--formatter', 'INTEGER', '--sort', 'DESC',
                    '--submission-type', 'BEST_SCORE', '--score-range-start', '0',
                    '--score-range-end', str(maximum))['data']['id']
        print('tablo', vendor, board, flush=True)
    have = {l['attributes']['locale'] for l in
            items(asc('game-center', 'leaderboards', 'localizations', 'list', '--leaderboard-id', board))}
    for locale, name in (('en-US', en_t), ('tr', tr_t)):
        if locale not in have:
            asc('game-center', 'leaderboards', 'localizations', 'create', '--leaderboard-id', board,
                '--locale', locale, '--name', name)
    print('  ', vendor, 'diller tamam', flush=True)
