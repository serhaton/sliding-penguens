#!/usr/bin/env python3
"""
App Store mağaza metinlerini bir sürüme yükler (geliştirici aracı). `asc` CLI
ile çalışır; incelemeye GÖNDERMEZ, yalnızca düzenlenebilir sürümün alanlarını
doldurur.

  python3 scripts/appstore/metadata.py 1.1.1            # bütün diller
  python3 scripts/appstore/metadata.py 1.1.1 de ja      # yalnızca bu diller
  python3 scripts/appstore/metadata.py --check          # yalnızca sınırları denetle

Metinler scripts/appstore/metadata/<dil>.json dosyalarında durur: name (30),
subtitle (30), keywords (100), promotionalText (170), description (4000),
whatsNew (4000). Site adresleri dile göre kurulur (bkz. scripts/make-site.py).
"""
import json
import os
import subprocess
import sys

APP = '6836513717'
SITE = 'https://serhaton.com/sliding-penguens/1.3'
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'metadata')

# Dil dosyası → App Store Connect dilleri. İspanyolca metin hem İspanya hem
# Latin Amerika mağazalarında kullanılır (es-MX olmazsa o mağazalar İngilizce gösterir).
LOCALES = {
    'en': ['en-US'], 'tr': ['tr'], 'es': ['es-ES', 'es-MX'], 'de': ['de-DE'], 'fr': ['fr-FR'],
    'it': ['it'], 'pt': ['pt-BR'], 'ru': ['ru'], 'ja': ['ja'], 'ko': ['ko'],
}
LIMITS = {'name': 30, 'subtitle': 30, 'keywords': 100, 'promotionalText': 170, 'description': 4000, 'whatsNew': 4000}


def load(lang):
    with open(os.path.join(HERE, lang + '.json'), encoding='utf-8') as f:
        return json.load(f)


def check(lang, m):
    problems = []
    for field, limit in LIMITS.items():
        value = m.get(field)
        if not value:
            problems.append(f'{field} boş')
        elif len(value) > limit:
            problems.append(f'{field} {len(value)} > {limit}')
    if ', ' in m.get('keywords', ''):
        problems.append('keywords: virgülden sonra boşluk var')
    # ABD mağazası es-MX alanını da tarar: o alanın anahtar kelimeleri İngilizce tutulur (2026-12-17).
    for locale, words in m.get('keywordsByLocale', {}).items():
        if len(words) > LIMITS['keywords'] or ', ' in words:
            problems.append(f'keywordsByLocale[{locale}] {len(words)} karakter ya da boşluklu')
    # Ad ve alt başlıktaki kelimeleri anahtar kelimelerde yinelemek yer israfı.
    used = {w.strip(':&,.').lower() for w in (m.get('name', '') + ' ' + m.get('subtitle', '')).split()}
    repeated = [k for k in m.get('keywords', '').lower().split(',') if k in used]
    if repeated:
        problems.append('keywords: adda/alt başlıkta zaten var: ' + ','.join(repeated))
    return problems


def asc(*args):
    result = subprocess.run(['asc', *args, '--output', 'json'], capture_output=True, text=True)
    if result.returncode != 0:
        sys.exit(f'asc {" ".join(args[:6])} …\n{result.stdout}\n{result.stderr}')
    return result.stdout


def upload(version, lang, m):
    for locale in LOCALES[lang]:
        asc('localizations', 'create', '--app', APP, '--version', version, '--platform', 'IOS', '--locale', locale,
            '--if-exists', 'update',
            '--description', m['description'],
            '--keywords', m.get('keywordsByLocale', {}).get(locale, m['keywords']),
            '--promotional-text', m['promotionalText'], '--whats-new', m['whatsNew'],
            '--marketing-url', f'{SITE}/{lang}/index.html', '--support-url', f'{SITE}/{lang}/support.html')
        asc('localizations', 'update', '--app', APP, '--type', 'app-info', '--locale', locale,
            '--name', m['name'], '--subtitle', m['subtitle'], '--privacy-policy-url', f'{SITE}/{lang}/privacy.html')
        print(locale, 'yüklendi:', m['name'], '|', m['subtitle'])


def main():
    args = sys.argv[1:]
    only_check = '--check' in args
    args = [a for a in args if a != '--check']
    if not only_check and not args:
        sys.exit(__doc__)
    version = None if only_check else args[0]
    langs = (args if only_check else args[1:]) or list(LOCALES)
    texts = {lang: load(lang) for lang in langs}
    failed = False
    for lang, m in texts.items():
        problems = check(lang, m)
        sizes = ' '.join(f'{field}={len(m.get(field, ""))}' for field in LIMITS)
        print(lang, sizes, '' if not problems else '  !! ' + '; '.join(problems))
        failed = failed or bool(problems)
    if failed:
        sys.exit('Sınır aşan ya da eksik alan var; yüklenmedi.')
    if only_check:
        return
    for lang, m in texts.items():
        upload(version, lang, m)


if __name__ == '__main__':
    main()
