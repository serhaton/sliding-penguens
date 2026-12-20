#!/usr/bin/env python3
"""
Site sayfalarını üretir (geliştirici aracı): her dil için docs/<sürüm>/<dil>/
altında index.html, support.html ve privacy.html, bir de dil seçen kök
docs/<sürüm>/index.html. Bütün diller aynı iskeleti paylaşır. Ayrıca oyundan
paylaşılan bağlantının sayfası docs/get/index.html: açan cihaza göre App Store'a
ya da Google Play'e yönlendirir.

Metinler scripts/site/<dil>/ altında durur:
  strings.json   tanıtım sayfası, menü ve sayfa başlıkları
  support.html   destek sayfasının gövdesi (HTML parçası)
  privacy.html   gizlilik politikasının gövdesi (HTML parçası)
  terms.html     kullanım koşulları (HTML parçası; yalnız dosyası olan dillerde üretilir)

Yeni dil eklemek için o klasörü oluşturup LANGS listesine eklemek yeter.
Kıta çizimleri satır içi SVG'dir, ek görsel dosyası gerekmez.

  python3 scripts/make-site.py
"""
import hashlib
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Site sürümü: her oyun sürümünün gizlilik ve destek sayfaları kendi klasöründe
# durur, eski sürümlerin bağlandığı sayfalar değişmez (1.3.0 ile Firebase Analytics geldi).
SITE_VERSION = '1.3'
DOCS = os.path.join(ROOT, 'docs', SITE_VERSION)
SOURCES = os.path.join(ROOT, 'scripts', 'site')

# Addaki harflerin renkleri (uygulamadaki Wordmark ile aynı sıra).
# App Store Connect'teki Apple ID (App Information > Apple ID). Boşsa sayfalar "Yakında" yazar;
# dolunca Apple'ın resmi "Download on the App Store" rozeti mağaza bağlantısıyla çıkar.
APP_STORE_ID = '6836513717'
PLAY_PACKAGE = 'com.serhatonal.pengoloGame'
SITE_URL = 'https://serhaton.com/sliding-penguens'

LETTER_COLORS = ['#2E86F5', '#FF8A3D', '#FF5470', '#FFB800', '#22C58B', '#8B6CF6']


def style_version():
    """Stil dosyasının kısa özeti: bağlantıya eklenir ki tarayıcı eski kopyayı kullanmasın."""
    with open(os.path.join(DOCS, 'assets', 'style.css'), 'rb') as f:
        return hashlib.sha1(f.read()).hexdigest()[:8]


def wordmark():
    letters = ''.join(
        f'<span style="color:{LETTER_COLORS[i % len(LETTER_COLORS)]}">{ch}</span>' for i, ch in enumerate('Pengolo')
    )
    return f'<span class="wordmark" aria-label="Pengolo">{letters}</span>'


# Bütün çizimlerin paylaştığı penguen (100×110 birimlik kutu). Atkı rengi `color` ile verilir.
PENGUIN_SYMBOL = '''<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<symbol id="peng" viewBox="0 0 100 110">
  <ellipse cx="38" cy="103" rx="11" ry="5" fill="#FF9F2E"/><ellipse cx="62" cy="103" rx="11" ry="5" fill="#FF9F2E"/>
  <ellipse cx="17" cy="68" rx="9" ry="20" fill="#273866" transform="rotate(14 17 68)"/>
  <ellipse cx="83" cy="68" rx="9" ry="20" fill="#273866" transform="rotate(-14 83 68)"/>
  <ellipse cx="50" cy="60" rx="34" ry="41" fill="#33477F"/>
  <ellipse cx="50" cy="72" rx="23" ry="27" fill="#FFF7EA"/>
  <circle cx="38" cy="45" r="15" fill="#FFF7EA"/><circle cx="62" cy="45" r="15" fill="#FFF7EA"/>
  <circle cx="40" cy="46" r="7.5" fill="#1A2340"/><circle cx="60" cy="46" r="7.5" fill="#1A2340"/>
  <circle cx="42.5" cy="43.5" r="2.6" fill="#fff"/><circle cx="62.5" cy="43.5" r="2.6" fill="#fff"/>
  <ellipse cx="29" cy="55" rx="5" ry="3.2" fill="#FFB3C1"/><ellipse cx="71" cy="55" rx="5" ry="3.2" fill="#FFB3C1"/>
  <path d="M44.5 53.5h11L50 61z" fill="#FF9F2E"/>
  <rect x="17" y="66" width="66" height="12" rx="6" fill="currentColor"/>
  <rect x="59" y="74" width="12" height="20" rx="3.5" fill="currentColor"/>
</symbol></defs></svg>'''


def scene(key, sky, body, penguin_x, scarf, hat, label):
    """Kıta kartının üst resmi: gökyüzü geçişi + manzara + şapkalı penguen."""
    gid = 'sky-' + key
    return f'''<svg class="scene" viewBox="0 0 320 190" role="img" aria-label="{label}" preserveAspectRatio="xMidYMid slice">
<defs><linearGradient id="{gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{sky[0]}"/><stop offset="1" stop-color="{sky[1]}"/></linearGradient></defs>
<rect width="320" height="190" fill="url(#{gid})"/>
{body}
<g transform="translate({penguin_x} 82) scale(0.92)" style="color:{scarf}"><use href="#peng" width="100" height="110"/>{hat}</g>
</svg>'''


SCENES = {
    'antarctica': dict(
        sky=('#8FE3F5', '#5AA9FF'),
        body='''<circle cx="40" cy="30" r="3" fill="#fff" opacity=".9"/><circle cx="110" cy="52" r="2.2" fill="#fff" opacity=".8"/><circle cx="262" cy="26" r="2.6" fill="#fff" opacity=".9"/><circle cx="296" cy="70" r="2" fill="#fff" opacity=".8"/><circle cx="170" cy="22" r="2" fill="#fff" opacity=".8"/>
<ellipse cx="70" cy="196" rx="170" ry="62" fill="#D6ECFB"/><ellipse cx="270" cy="204" rx="190" ry="58" fill="#fff"/>
<path d="M214 150a34 34 0 0 1 68 0z" fill="#F2F8FF" stroke="#C4DDF3" stroke-width="3"/><path d="M240 150v-13a8 8 0 0 1 16 0v13z" fill="#33477F"/>
<path d="M248 116v-22" stroke="#33477F" stroke-width="3" stroke-linecap="round"/><path d="M248 94l17 6-17 6z" fill="#2E86F5"/>''',
        penguin_x=58, scarf='#2E86F5',
        hat='<path d="M22 32Q50-6 78 32z" fill="#2E86F5"/><rect x="18" y="27" width="64" height="11" rx="5.5" fill="#1B63C4"/><circle cx="50" cy="8" r="7" fill="#CFE4FF"/>',
    ),
    'desert': dict(
        sky=('#FFE1A8', '#FF9D5C'),
        body='''<circle cx="258" cy="46" r="24" fill="#FFF3C4"/><circle cx="258" cy="46" r="34" fill="#FFF3C4" opacity=".35"/>
<path d="M176 150l44-64 44 64z" fill="#E7B15C"/><path d="M220 86l44 64h-30z" fill="#C98F3E"/>
<ellipse cx="60" cy="200" rx="190" ry="62" fill="#F3C980"/><ellipse cx="270" cy="206" rx="180" ry="56" fill="#E5AC5C"/>
<g fill="#2FA36B"><rect x="282" y="110" width="12" height="46" rx="6"/><rect x="268" y="124" width="10" height="20" rx="5"/><rect x="268" y="136" width="20" height="9" rx="4.5"/><rect x="298" y="118" width="10" height="20" rx="5"/><rect x="290" y="130" width="18" height="9" rx="4.5"/></g>''',
        penguin_x=50, scarf='#FF8A3D',
        hat='<ellipse cx="50" cy="30" rx="40" ry="8" fill="#C79A5B"/><path d="M27 30Q30 4 50 4T73 30z" fill="#DDB678"/><rect x="27" y="22" width="46" height="6" fill="#8A5A2B"/>',
    ),
    'europe': dict(
        sky=('#CDEBFF', '#8FCBFF'),
        body='''<ellipse cx="60" cy="36" rx="30" ry="11" fill="#fff" opacity=".9"/><ellipse cx="86" cy="42" rx="22" ry="9" fill="#fff" opacity=".9"/>
<ellipse cx="250" cy="204" rx="200" ry="72" fill="#7FD08A"/><ellipse cx="50" cy="208" rx="180" ry="62" fill="#55B96E"/>
<g><rect x="232" y="78" width="34" height="66" fill="#F4E7D3"/><path d="M226 80l23-30 23 30z" fill="#E0554A"/><rect x="243" y="118" width="12" height="26" rx="6" fill="#8A5A2B"/><rect x="243" y="92" width="12" height="13" rx="2" fill="#7FB8E6"/>
<rect x="270" y="100" width="24" height="44" fill="#EADBC4"/><path d="M266 102l16-20 16 20z" fill="#C8463C"/></g>
<g fill="#FF5470"><circle cx="196" cy="160" r="5"/><circle cx="212" cy="166" r="5"/><circle cx="304" cy="162" r="5"/></g><g fill="#FFC93C"><circle cx="204" cy="172" r="4"/><circle cx="292" cy="170" r="4"/></g>''',
        penguin_x=52, scarf='#FF5470',
        hat='<ellipse cx="54" cy="24" rx="31" ry="11" fill="#E0354F"/><ellipse cx="50" cy="29" rx="24" ry="5" fill="#B82840"/><rect x="60" y="6" width="4" height="10" rx="2" fill="#B82840"/>',
    ),
    'americas': dict(
        sky=('#FFC9A8', '#FF7F7A'),
        body='''<circle cx="70" cy="60" r="20" fill="#FFE6A8" opacity=".9"/>
<path d="M182 150v-58h20v-18h34v18h14v58z" fill="#C6533C"/><path d="M236 92h14v58h-14z" fill="#A53F2C"/>
<path d="M262 150v-36h40v36z" fill="#B5472F"/><path d="M292 114h10v36h-10z" fill="#96361F"/>
<ellipse cx="80" cy="204" rx="200" ry="62" fill="#E08A55"/><ellipse cx="270" cy="210" rx="170" ry="56" fill="#CC6E3E"/>
<g fill="#2FA36B"><rect x="150" y="118" width="11" height="40" rx="5.5"/><rect x="138" y="128" width="9" height="18" rx="4.5"/><rect x="138" y="138" width="18" height="8" rx="4"/></g>''',
        penguin_x=40, scarf='#FFB800',
        hat='<path d="M6 32q44 12 88 0-10-9-22-9H28q-12 0-22 9z" fill="#8A5A2B"/><path d="M28 26Q26 2 42 6q8 3 16 0 16-4 14 20z" fill="#A66E38"/><rect x="28" y="20" width="44" height="5" fill="#FFC93C"/>',
    ),
    'asia': dict(
        sky=('#FFD9EA', '#C8B4FF'),
        body='''<path d="M150 150l62-92 62 92z" fill="#8E86D6"/><path d="M212 58l-20 30 10-5 10 8 10-8 10 5z" fill="#fff"/>
<ellipse cx="70" cy="204" rx="200" ry="62" fill="#9BD3A0"/><ellipse cx="270" cy="210" rx="170" ry="56" fill="#74BF85"/>
<g><rect x="264" y="112" width="30" height="34" fill="#F4E7D3"/><path d="M252 114q27-10 54 0l-6-12h-42z" fill="#D8433A"/><rect x="270" y="88" width="18" height="16" fill="#F4E7D3"/><path d="M260 90q19-9 38 0l-5-10h-28z" fill="#D8433A"/><rect x="275" y="126" width="8" height="20" fill="#8A5A2B"/></g>
<g fill="#FF9EC4"><circle cx="34" cy="40" r="5"/><circle cx="52" cy="28" r="4"/><circle cx="24" cy="66" r="4"/><circle cx="130" cy="34" r="4"/><circle cx="302" cy="46" r="5"/><circle cx="286" cy="64" r="3.5"/></g>''',
        penguin_x=44, scarf='#22C58B',
        hat='<path d="M4 34L50 4l46 30z" fill="#E9CB7C"/><path d="M4 34q46 9 92 0" fill="none" stroke="#C9A64E" stroke-width="3"/>',
    ),
    'oceania': dict(
        sky=('#A6ECF4', '#56C6EC'),
        body='''<circle cx="266" cy="42" r="20" fill="#FFF3C4"/>
<rect y="128" width="320" height="62" fill="#2FA7DB"/><path d="M0 132q20-8 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0v10H0z" fill="#7FD4F0"/>
<ellipse cx="96" cy="196" rx="170" ry="46" fill="#F6DFA4"/>
<path d="M244 150q4-38-6-66" fill="none" stroke="#8A5A2B" stroke-width="7" stroke-linecap="round"/>
<g fill="#2FA36B"><path d="M238 84q-30-14-48 6 28-6 48-6z"/><path d="M238 84q30-16 50 2-28-4-50-2z"/><path d="M238 84q-14-28-40-22 24 6 40 22z"/><path d="M238 84q12-28 40-24-24 8-40 24z"/></g>
<rect x="150" y="96" width="12" height="62" rx="6" fill="#FF5470" transform="rotate(12 156 127)"/><rect x="154" y="100" width="4" height="54" rx="2" fill="#fff" opacity=".7" transform="rotate(12 156 127)"/>''',
        penguin_x=36, scarf='#8B6CF6',
        hat='<rect x="26" y="40" width="21" height="13" rx="5" fill="#1A2340"/><rect x="53" y="40" width="21" height="13" rx="5" fill="#1A2340"/><rect x="45" y="44" width="10" height="4" fill="#1A2340"/><g fill="#FF8A3D"><circle cx="72" cy="20" r="5"/><circle cx="80" cy="26" r="5"/><circle cx="72" cy="31" r="5"/><circle cx="64" cy="26" r="5"/></g><circle cx="72" cy="26" r="3.5" fill="#FFC93C"/>',
    ),
}

ORDER = ['antarctica', 'desert', 'europe', 'americas', 'asia', 'oceania']

# Menüdeki sıra. Oyunun kendi dilleri (İngilizce, Türkçe) başta.
LANGS = ['en', 'tr', 'es', 'de', 'fr', 'it', 'pt', 'ru', 'ja', 'ko']
# <html lang> ve hreflang değeri, klasör adından farklıysa.
HTML_LANG = {'pt': 'pt-BR'}
# App Store bağlantısındaki ülke.
STORE_COUNTRY = {'en': 'us', 'tr': 'tr', 'es': 'es', 'de': 'de', 'fr': 'fr', 'it': 'it', 'pt': 'br', 'ru': 'ru', 'ja': 'jp', 'ko': 'kr'}
# Ekran görüntüleri ve paylaşım görseli yalnızca oyunun dillerinde var; diğerleri İngilizcesini kullanır.
GAME_LANGS = ('en', 'tr')

NIGHT = [('01-home', 'home'), ('02-level', 'level'), ('03-map', 'map'), ('07-duel', 'duel'), ('08-profile', 'profile'), ('05-cracked', 'cracked'), ('10-daily', 'daily')]


def source(lang, name):
    with open(os.path.join(SOURCES, lang, name), encoding='utf-8') as f:
        return f.read()


def has_page(lang, page):
    """terms gibi her dilde olmayan sayfalar için: kaynak dosyası var mı."""
    return page in ('index', 'support', 'privacy') or os.path.exists(os.path.join(SOURCES, lang, page + '.html'))


def load():
    return {lang: json.loads(source(lang, 'strings.json')) for lang in LANGS}


def html_lang(lang):
    return HTML_LANG.get(lang, lang)


def media_lang(lang):
    return lang if lang in GAME_LANGS else 'en'


def badge_width(lang):
    """Rozetin genişliği dile göre değişir; dosyadan okunur (yükseklik 40 birim)."""
    with open(os.path.join(DOCS, 'assets', f'appstore-badge-{lang}.svg'), encoding='utf-8') as f:
        return float(re.search(r'viewBox="0 0 ([\d.]+) 40"', f.read()).group(1))


# Google Play rozetleri: Google'ın resmi rozetleri (play.google.com/intl/en_us/badges), boşlukları
# kırpılıp 180 px yüksekliğe getirildi; sayfada 60 px gösterilir.
PLAY_BADGE_ALT = {
    'en': 'Get it on Google Play', 'tr': "Google Play'den indirin", 'es': 'Disponible en Google Play',
    'de': 'Jetzt bei Google Play', 'fr': 'Disponible sur Google Play', 'it': 'Disponibile su Google Play',
    'pt': 'Disponível no Google Play', 'ru': 'Доступно в Google Play', 'ja': 'Google Play で手に入れよう',
    'ko': 'Google Play에서 다운로드',
}
PLAY_HL = {'pt': 'pt-BR'}


def store_cta(lang, t):
    url = f'https://apps.apple.com/{STORE_COUNTRY[lang]}/app/id{APP_STORE_ID}'
    play = f'https://play.google.com/store/apps/details?id={PLAY_PACKAGE}&amp;hl={PLAY_HL.get(lang, lang)}'
    return (f'<span class="store-badges">'
            f'<a class="store-badge" href="{url}" target="_blank" rel="noopener"><img src="../assets/appstore-badge-{lang}.svg" '
            f'alt="{t["badge_alt"]}" width="{badge_width(lang) * 1.5:.0f}" height="60"></a>'
            f'<a class="store-badge" href="{play}" target="_blank" rel="noopener"><img src="../assets/googleplay-badge-{lang}.png" '
            f'alt="{PLAY_BADGE_ALT[lang]}" width="202" height="60"></a></span>')


def shot(lang, name, alt, cls='shot', lazy=True):
    lazy_attr = ' loading="lazy"' if lazy else ''
    return f'<img class="{cls}" src="../assets/shots/{media_lang(lang)}/{name}.jpg" alt="{alt}" width="660" height="1434"{lazy_attr}>'


def head(lang, texts, page, title, desc):
    alternates = '\n'.join(
        f'<link rel="alternate" hreflang="{html_lang(other)}" href="../{other}/{page}.html">' for other in LANGS
        if other != lang and has_page(other, page)
    )
    return f'''<!doctype html>
<html lang="{html_lang(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{SITE_URL}/{SITE_VERSION}/assets/og-{media_lang(lang)}.png">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../assets/icon.png">
<link rel="apple-touch-icon" href="../assets/icon.png">
{alternates}
<link rel="stylesheet" href="../assets/style.css?v={style_version()}">
</head>'''


def top(lang, texts, page, brand):
    """Üst şerit: sayfalar ve aynı sayfanın diğer dillerine götüren dil menüsü."""
    t = texts[lang]
    links = ''.join(
        f'<a href="{name}.html"' + (' aria-current="page"' if name == page else '') + f'>{label}</a>\n    '
        for name, label in zip(('index', 'support', 'privacy'), t['nav'])
    )
    menu = ''.join(
        f'<a href="../{other}/{page if has_page(other, page) else "index"}.html" lang="{html_lang(other)}"' + (' aria-current="true"' if other == lang else '')
        + f'>{texts[other]["label"]}</a>'
        for other in LANGS
    )
    return f'''<header class="wrap top">
  <a class="brand" href="index.html"><img src="../assets/icon.png" alt="" width="44" height="44">{brand}</a>
  <nav class="nav" aria-label="Pengolo">
    {links}<details class="langs"><summary aria-label="{t["languages_label"]}">{t["label"]}</summary><div class="langs-menu">{menu}</div></details>
  </nav>
</header>'''


def footer(t, lang):
    terms = f'\n  <a href="terms.html">{t["terms_label"]}</a>' if has_page(lang, 'terms') else ''
    return f'''<footer class="wrap">
  <span class="grow">{t["footer"]}</span>
  <a href="support.html">{t["nav"][1]}</a>
  <a href="privacy.html">{t["nav"][2]}</a>{terms}
</footer>
</body>
</html>
'''


def home_page(lang, texts):
    t = texts[lang]
    cards = []
    for index, key in enumerate(ORDER):
        name, body = t['places'][key]['name'], t['places'][key]['body']
        live = key in ('antarctica', 'desert')
        badge = f'<span class="badge {"live" if live else "soon"}">{t["now"] if live else t["soon"]}</span>'
        cards.append(
            f'''  <li class="stop{" live" if live else ""}">
    {scene(key, label=name, **SCENES[key])}
    <div class="stop-body"><span class="stop-no">{t["stop"].format(n=index + 1)}</span>{badge}<h3>{name}</h3><p>{body}</p></div>
  </li>'''
        )
    features = '\n'.join(
        f'''  <article class="feature">
    {shot(lang, f["shot"], f["alt"])}
    <div><h3>{f["title"]}</h3><p>{f["body"]}</p></div>
  </article>'''
        for f in t['features']
    )
    night = '\n'.join('    ' + shot(lang, 'night-' + name, t['night_alts'][key], cls='') for name, key in NIGHT)
    more = '\n'.join(
        '    ' + shot(lang, name, alt, cls='')
        for name, alt in zip(('04-complete', '09-wheel', '10-daily', '01-home'), t['more_alts'])
    )
    facts = ''.join(f'<li>{fact}</li>' for fact in t['facts'])
    return f'''{head(lang, texts, 'index', t['title'], t['desc'])}
<body>
{PENGUIN_SYMBOL}
{top(lang, texts, 'index', wordmark())}
<main>
<section class="wrap hero">
  <div>
    <p class="hero-mark">{wordmark()}</p>
    <h1>{t["tagline"]}</h1>
    <p class="lead">{t["lead"]}</p>
    {store_cta(lang, t)}
    <ul class="facts">{facts}</ul>
  </div>
  <div class="duo">
    {shot(lang, 'night-01-home', t['alt_home_night'], cls='shot back', lazy=False)}
    {shot(lang, '01-home', t['alt_home'], cls='shot front', lazy=False)}
  </div>
</section>

<section class="tour">
  <div class="wrap">
    <p class="kicker">{t["tour_kicker"]}</p>
    <h2 class="big">{t["tour_title"]}</h2>
    <p class="section-lead">{t["tour_lead"]}</p>
    <ol class="stops">
{chr(10).join(cards)}
    </ol>
    <p class="note">{t["tour_note"]}</p>
  </div>
</section>

<section class="wrap">
  <h2 class="section-title">{t["how_title"]}</h2>
  <div class="features">
{features}
  </div>
</section>

<section class="night">
  <div class="wrap">
    <p class="kicker">{t["night_kicker"]}</p>
    <h2 class="big">{t["night_title"]}</h2>
    <p class="section-lead">{t["night_lead"]}</p>
  </div>
  <div class="gallery wrap">
{night}
  </div>
</section>

<section>
  <div class="wrap"><h2 class="section-title">{t["more_title"]}</h2></div>
  <div class="gallery wrap">
{more}
  </div>
</section>

<section class="wrap">
  <div class="finale">
    <svg viewBox="0 0 100 110" width="120" height="132" aria-hidden="true" style="color:#2E86F5"><use href="#peng"/></svg>
    <h2 class="big">{t["end_title"]}</h2>
    <p class="section-lead">{t["end_lead"]}</p>
    {store_cta(lang, t)}
  </div>
</section>
</main>
{footer(t, lang)}'''


def doc_page(lang, texts, page):
    """Destek, gizlilik ve kullanım koşulları: gövde scripts/site/<dil>/<sayfa>.html parçasından gelir."""
    t = texts[lang]
    body = source(lang, page + '.html')
    # Çeviri olan gizlilik metinlerinde İngilizce sürümün geçerli olduğu notu, tarih satırının altında.
    if page == 'privacy' and lang not in GAME_LANGS:
        note = f'<p class="updated">{t["privacy_note"]} <a href="../en/privacy.html" lang="en">English</a></p>\n'
        body, count = re.subn(r'(<p class="updated">.*?</p>\n)', lambda m: m.group(1) + note, body, count=1)
        assert count == 1, (lang, 'tarih satırı yok')
    return f'''{head(lang, texts, page, t[page + '_title'], t[page + '_desc'])}
<body>
{top(lang, texts, page, 'Pengolo')}
<main class="wrap narrow"><article class="doc">
{body}</article></main>
{footer(t, lang)}'''


def root_page(texts):
    """Tarayıcının diline göre yönlendirir; betik çalışmazsa dil düğmeleri görünür."""
    buttons = ' &nbsp; '.join(
        f'<a class="cta" href="{lang}/index.html" lang="{html_lang(lang)}">{texts[lang]["label"]}</a>' for lang in LANGS
    )
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pengolo</title>
<link rel="icon" href="assets/icon.png">
<link rel="stylesheet" href="assets/style.css?v={style_version()}">
<script>(function () {{
  var langs = {json.dumps(LANGS)};
  var mine = (navigator.languages || [navigator.language || 'en']).map(function (l) {{ return l.toLowerCase().slice(0, 2); }});
  var pick = mine.filter(function (l) {{ return langs.indexOf(l) >= 0; }})[0] || 'en';
  location.replace(pick + '/index.html');
}})();</script>
</head>
<body>
<main class="wrap narrow"><article class="doc" style="margin-top:40px;text-align:center">
<img src="assets/icon.png" alt="" width="120" height="120" style="border-radius:27px">
<h1>Pengolo</h1>
<p style="line-height:3">{buttons}</p>
</article></main>
</body>
</html>
'''


def get_page():
    """
    Oyundan paylaşılan bağlantı (src/services/links.ts > share). Açan cihaz Android ise
    Google Play'e, iPhone/iPad/Mac ise App Store'a gider; başka cihazda ve betik
    çalışmazsa iki mağaza düğmesi görünür. og: etiketleri mesajlaşma uygulamalarındaki
    önizleme içindir.
    """
    app_store = f'https://apps.apple.com/app/id{APP_STORE_ID}'
    play = f'https://play.google.com/store/apps/details?id={PLAY_PACKAGE}'
    desc = 'Slide, bump, come home. A penguin puzzle game.'
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pengolo</title>
<meta name="description" content="{desc}">
<meta property="og:title" content="Pengolo">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{SITE_URL}/{SITE_VERSION}/assets/icon.png">
<meta property="og:url" content="{SITE_URL}/get/">
<link rel="icon" href="../{SITE_VERSION}/assets/icon.png">
<link rel="stylesheet" href="../{SITE_VERSION}/assets/style.css?v={style_version()}">
<script>(function () {{
  var ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) location.replace({json.dumps(play)});
  else if (/iPhone|iPad|iPod|Macintosh/i.test(ua)) location.replace({json.dumps(app_store)});
}})();</script>
</head>
<body>
<main class="wrap narrow"><article class="doc" style="margin-top:40px;text-align:center">
<img src="../{SITE_VERSION}/assets/icon.png" alt="" width="120" height="120" style="border-radius:27px">
<h1>Pengolo</h1>
<p style="line-height:3"><a class="cta" href="{app_store}">App Store</a> &nbsp; <a class="cta" href="{play}">Google Play</a></p>
</article></main>
</body>
</html>
'''


def write(path, html):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(html)
    print(os.path.relpath(path, ROOT))


def main():
    texts = load()
    for lang in LANGS:
        write(os.path.join(DOCS, lang, 'index.html'), home_page(lang, texts))
        for page in ('support', 'privacy', 'terms'):
            if has_page(lang, page):
                write(os.path.join(DOCS, lang, page + '.html'), doc_page(lang, texts, page))
    write(os.path.join(DOCS, 'index.html'), root_page(texts))
    write(os.path.join(ROOT, 'docs', 'get', 'index.html'), get_page())


if __name__ == '__main__':
    main()
