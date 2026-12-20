"""Tanıtım videosunda kullanılan penguen çizimleri: dev/sprites ekranına giden istek listesi."""

# Şehirlerdeki penguenler: karakter, kostüm ve yüz ifadesi.
CITIZENS = {
    'london': {'character': 'erik', 'costume': {'hat': 'tophat', 'glasses': 'monocle'}, 'mood': 'proud'},
    'paris': {'character': 'nar', 'costume': {'glasses': 'hearts'}, 'mood': 'happy'},
    'tokyo': {'character': 'mandi', 'costume': {'hat': 'headphones'}, 'mood': 'excited'},
    'rio': {'character': 'limon', 'costume': {'hat': 'flowers', 'glasses': 'shades'}, 'mood': 'happy'},
    'oslo': {'character': 'nane', 'costume': {'hat': 'viking'}, 'mood': 'sleepy'},
    'cairo': {'character': 'piti', 'costume': {'hat': 'explorer'}, 'mood': 'surprised'},
}

HERO = {'character': 'piti'}

# Kayma ve dans döngüleri: 40 ms aralıklı kareler (25 kare/sn'lik bir döngü yeter, video 30 kare/sn).
STEP = 40
SLIDE_FRAMES = 15   # ~600 ms: kanat ve atkı salınımının bir turu
DANCE_FRAMES = 26   # 1040 ms: dansın tam bir vuruşu
OOPS_FRAMES = 20


def _sprites():
    out = []
    # Kahraman: kendi kostümsüz hâli.
    for mood in ('happy', 'excited', 'surprised', 'proud'):
        out.append({'name': f'hero-idle-{mood}', **HERO, 'mood': mood, 'pose': 'idle', 't': 1300})
    for direction in ('down', 'right', 'left', 'up'):
        for i in range(SLIDE_FRAMES):
            out.append({'name': f'hero-slide-{direction}-{i:02d}', **HERO, 'mood': 'excited', 'pose': 'slide',
                        'direction': direction, 't': 1000 + i * STEP})
    for i in range(OOPS_FRAMES):
        out.append({'name': f'hero-oops-{i:02d}', **HERO, 'mood': 'oops', 'pose': 'idle', 't': 1000 + i * STEP})
    for i in range(DANCE_FRAMES):
        out.append({'name': f'hero-dance-{i:02d}', **HERO, 'mood': 'excited', 'pose': 'dance', 't': i * STEP})

    for city, look in CITIZENS.items():
        out.append({'name': f'{city}-idle', **look, 'pose': 'idle', 't': 1300})
        for direction in ('down', 'right', 'left'):
            for i in range(SLIDE_FRAMES):
                out.append({'name': f'{city}-slide-{direction}-{i:02d}', **look, 'mood': 'excited', 'pose': 'slide',
                            'direction': direction, 't': 1000 + i * STEP})
        for i in range(DANCE_FRAMES):
            out.append({'name': f'{city}-dance-{i:02d}', **look, 'mood': 'excited', 'pose': 'dance', 't': i * STEP})
    return out


SPRITES = _sprites()


# ───────────── İkinci video: kostümler ("style") ─────────────
# Piti'nin podyum kombinleri. Şapka ile saç aynı kombinde kullanılmaz.
LOOKS = {
    'star': {'hair': 'pompadour', 'glasses': 'shades', 'scarf': 'rainbow'},
    'viking': {'hat': 'viking', 'glasses': 'goggles'},
    'wizard': {'hat': 'wizard', 'glasses': 'round'},
    'party': {'hat': 'party', 'glasses': 'hearts', 'scarf': 'candy'},
    'punk': {'hair': 'mohawk', 'scarf': 'candy'},
    'royal': {'hat': 'crown', 'glasses': 'monocle', 'scarf': 'gold'},
}


def _style_sprites():
    out = []
    # Kancadaki klon ordusu: kostümsüz Piti, önce sıkılmış sonra şaşkın.
    for mood in ('sleepy', 'surprised', 'sad'):
        for direction in ('down', 'left', 'right'):
            out.append({'name': f'plain-{mood}-{direction}', 'character': 'piti', 'mood': mood,
                        'pose': 'idle', 'direction': direction, 't': 1300})
    for look, costume in LOOKS.items():
        for mood in ('proud', 'excited', 'happy'):
            out.append({'name': f'look-{look}-{mood}', 'character': 'piti', 'costume': costume,
                        'mood': mood, 'pose': 'idle', 't': 1300})
        for i in range(DANCE_FRAMES):
            out.append({'name': f'look-{look}-dance-{i:02d}', 'character': 'piti', 'costume': costume,
                        'mood': 'excited', 'pose': 'dance', 't': i * STEP})
    return out


STYLE_SPRITES = _style_sprites()


# ───────────── Üçüncü video: günlük bulmaca ve şans çarkı ("daily") ─────────────
SLEEP_FRAMES = 25   # 80 ms aralıkla 2 sn: uyku nefesinin bir turu
WAVE_FRAMES = 20


def _daily_sprites():
    out = []
    for mood in ('sleepy', 'sad', 'oops'):
        out.append({'name': f'hero-idle-{mood}', **HERO, 'mood': mood, 'pose': 'idle', 't': 1300})
    for i in range(SLEEP_FRAMES):
        out.append({'name': f'hero-sleep-{i:02d}', **HERO, 'mood': 'sleepy', 'pose': 'sleep', 't': i * 80})
    for i in range(WAVE_FRAMES):
        out.append({'name': f'hero-wave-{i:02d}', **HERO, 'mood': 'happy', 'pose': 'wave', 't': i * STEP})
    # Çarktan taç kazandıktan sonraki hâlleri (kraliyet kombini).
    for mood in ('sad', 'sleepy', 'surprised', 'excited'):
        out.append({'name': f'royal-{mood}', 'character': 'piti', 'costume': LOOKS['royal'],
                    'mood': mood, 'pose': 'idle', 't': 1300})
    return out


DAILY_SPRITES = _daily_sprites()


# ───────────── Dördüncü video: yüz yüze düello ("duel") ─────────────
# Pip (mavi, Piti) solda sağa bakar; Tango (turuncu, Mandi) sağda sola bakar.
DUELISTS = {'pip': ('piti', 'right'), 'tango': ('mandi', 'left')}
DUEL_MOODS = ('proud', 'surprised', 'excited', 'sad', 'happy', 'oops')


def _duel_sprites():
    out = []
    for who, (character, facing) in DUELISTS.items():
        for mood in DUEL_MOODS:
            for direction in ('down', facing):
                out.append({'name': f'{who}-{mood}-{direction}', 'character': character, 'mood': mood,
                            'pose': 'idle', 'direction': direction, 't': 1300})
                # Kovboy şapkası yerine kaşif şapkası (deneme).
                out.append({'name': f'{who}-hat-{mood}-{direction}', 'character': character, 'mood': mood,
                            'pose': 'idle', 'direction': direction, 'costume': {'hat': 'explorer'}, 't': 1300})
        for i in range(SLIDE_FRAMES):
            out.append({'name': f'{who}-slide-{facing}-{i:02d}', 'character': character, 'mood': 'excited',
                        'pose': 'slide', 'direction': facing, 't': 1000 + i * STEP})
        for i in range(DANCE_FRAMES):
            out.append({'name': f'{who}-dance-{i:02d}', 'character': character, 'mood': 'excited',
                        'pose': 'dance', 't': i * STEP})
            out.append({'name': f'{who}-hat-dance-{i:02d}', 'character': character, 'mood': 'excited',
                        'pose': 'dance', 'costume': {'hat': 'explorer'}, 't': i * STEP})
    return out


DUEL_SPRITES = _duel_sprites()


# ───────────── Beşinci video: bilgisayara karşı düello ("cpu") ─────────────
# Üç zorluk, üç rakip; hepsi sağda durur, sola (Pip'e) bakar.
CPU_RIVALS = {
    'zzz': {'character': 'nane', 'costume': {'hat': 'beanie'}},         # Kolay: uykucu
    'nerd': {'character': 'erik', 'costume': {'glasses': 'round'}},     # Orta: ukala
    'boss': {'character': 'nar', 'costume': {'glasses': 'shades'}},     # Zor: final boss
}
CPU_MOODS = ('sleepy', 'proud', 'surprised', 'sad', 'happy', 'oops', 'excited')


def _cpu_sprites():
    out = []
    for who, look in CPU_RIVALS.items():
        for mood in CPU_MOODS:
            out.append({'name': f'{who}-{mood}-left', **look, 'mood': mood, 'pose': 'idle',
                        'direction': 'left', 't': 1300})
        for i in range(DANCE_FRAMES):
            out.append({'name': f'{who}-dance-{i:02d}', **look, 'mood': 'excited', 'pose': 'dance', 't': i * STEP})
    # Gözlüğü düşmüş boss.
    for mood in ('sad', 'surprised'):
        out.append({'name': f'boss-bare-{mood}-left', 'character': 'nar', 'mood': mood, 'pose': 'idle',
                    'direction': 'left', 't': 1300})
    for mood in ('sleepy', 'oops'):
        out.append({'name': f'pip-{mood}-right', 'character': 'piti', 'mood': mood, 'pose': 'idle',
                    'direction': 'right', 't': 1300})
    return out


CPU_SPRITES = _cpu_sprites()


# ───────────── Çöl videoları ("desert-*") ─────────────
# Çöl koleksiyonuyla giyinmiş altı penguen: kapanışta piramitlerin önünde dans ederler.
DESERT_LOOKS = {
    'pharaoh': {'character': 'piti', 'costume': {'hat': 'pharaoh', 'glasses': 'sandgoggles', 'outfit': 'royal'}},
    'sheikh': {'character': 'erik', 'costume': {'hat': 'keffiyeh', 'glasses': 'aviator', 'outfit': 'kaftan'}},
    'sunny': {'character': 'nar', 'costume': {'hat': 'sunhat', 'scarf': 'sunset', 'outfit': 'poncho'}},
    'safari': {'character': 'mandi', 'costume': {'hat': 'pith', 'glasses': 'sandgoggles', 'outfit': 'safari'}},
    'fez': {'character': 'limon', 'costume': {'hat': 'fez', 'scarf': 'oasis', 'outfit': 'cape'}},
    'nomad': {'character': 'nane', 'costume': {'hat': 'keffiyeh', 'glasses': 'aviator', 'scarf': 'oasis', 'outfit': 'poncho'}},
}


def _desert_sprites():
    out = []
    for look, base in DESERT_LOOKS.items():
        for mood in ('happy', 'excited', 'surprised', 'proud'):
            out.append({'name': f'd-{look}-idle-{mood}', **base, 'mood': mood, 'pose': 'idle', 't': 1300})
        for i in range(DANCE_FRAMES):
            out.append({'name': f'd-{look}-dance-{i:02d}', **base, 'mood': 'excited', 'pose': 'dance', 't': i * STEP})
    # Kahraman (firavun Piti): kayma ve "eyvah" kareleri.
    hero = DESERT_LOOKS['pharaoh']
    for direction in ('down', 'right', 'left'):
        for i in range(SLIDE_FRAMES):
            out.append({'name': f'd-pharaoh-slide-{direction}-{i:02d}', **hero, 'mood': 'excited', 'pose': 'slide',
                        'direction': direction, 't': 1000 + i * STEP})
    for i in range(OOPS_FRAMES):
        out.append({'name': f'd-pharaoh-oops-{i:02d}', **hero, 'mood': 'oops', 'pose': 'idle', 't': 1000 + i * STEP})
    # Kostümsüz Piti: buzdan çöle geçişte "nereye geldik?" şaşkınlığı.
    for mood in ('surprised', 'happy'):
        out.append({'name': f'plain-{mood}', 'character': 'piti', 'mood': mood, 'pose': 'idle', 't': 1300})
    return out


DESERT_SPRITES = _desert_sprites()
