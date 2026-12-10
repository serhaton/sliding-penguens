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
