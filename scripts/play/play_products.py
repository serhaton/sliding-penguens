"""Pengolo'nun uygulama içi ürünlerini Play'de oluşturur ve etkinleştirir.

  python3 -I scripts/play/play_products.py ~/.android-keys/play-publisher.json [ürün-kimliği ...]

Kimlik verilmezse hepsi işlenir; ürün varsa günceller (allowMissing). Fiyatlar
ABD doları olarak verilir, diğer ülkelerinkini Play'in convertRegionPrices
servisi hesaplar (elle değiştirilen ülke fiyatlarının üstüne yazar!).

Yeni "one-time products" API'si (Kasım 2026): eski inappproducts kapalı.
Adresler tutarsız: oluşturma `onetimeproducts`, etkinleştirme ve listeleme
`oneTimeProducts` ile çalışıyor.
"""
import json
import os
import sys
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
KEY, ONLY = sys.argv[1], sys.argv[2:]
sys.argv = ['x', KEY, 'com.serhatonal.pengoloGame', '/nonexistent']
exec(open(os.path.join(HERE, 'play_listing.py')).read().split("edit = call('POST'")[0])

PKG = 'com.serhatonal.pengoloGame'
OPTION = 'buy'

PRODUCTS = [
    ('coins.small', '0.99', 'Handful of Coins', '500 coins for outfits and extras.',
     'Bir Avuç Coin', 'Kostümler ve ekstralar için 500 coin.'),
    ('coins.medium', '2.49', 'Bucket of Coins', '1,500 coins for outfits and extras.',
     'Coin Kovası', 'Kostümler ve ekstralar için 1500 coin.'),
    ('coins.large', '5.99', 'Chest of Coins', '4,000 coins for outfits and extras.',
     'Coin Sandığı', 'Kostümler ve ekstralar için 4000 coin.'),
    ('starter.pack', '1.99', 'Welcome Pack', '1,000 coins, no ads and the Explorer hat.',
     'Hoş Geldin Paketi', '1000 coin, reklamsız oyun ve Kâşif kalpağı.'),
    ('bundle.aurora', '3.99', 'Aurora Bundle', '2,500 coins and the exclusive Aurora scarf.',
     'Kutup Işığı Paketi', '2500 coin ve bu pakete özel Kutup ışığı atkı.'),
    ('noads', '2.99', 'No Ads', 'Removes ads between levels.',
     'Reklamsız', 'Bölüm aralarındaki reklamları kaldırır.'),
]


def money(currency, amount):
    units, _, frac = amount.partition('.')
    return {'currencyCode': currency, 'units': units, 'nanos': int((frac + '000000000')[:9])}


def convert(usd):
    return call('POST', f'{API}/pricing:convertRegionPrices', {'price': money('USD', usd)})


for pid, usd, en_t, en_d, tr_t, tr_d in PRODUCTS:
    if ONLY and pid not in ONLY:
        continue
    conv = convert(usd)
    version = conv['regionVersion']['version']
    regions = [
        {'regionCode': code, 'price': v['price'], 'availability': 'AVAILABLE'}
        for code, v in sorted(conv['convertedRegionPrices'].items())
    ]
    other = conv.get('convertedOtherRegionsPrice', {})
    body = {
        'packageName': PKG,
        'productId': pid,
        'listings': [
            {'languageCode': 'en-US', 'title': en_t, 'description': en_d},
            {'languageCode': 'tr-TR', 'title': tr_t, 'description': tr_d},
        ],
        'purchaseOptions': [{
            'purchaseOptionId': OPTION,
            'buyOption': {'legacyCompatible': True, 'multiQuantityEnabled': False},
            'regionalPricingAndAvailabilityConfigs': regions,
            'newRegionsConfig': {
                'usdPrice': other.get('usdPrice', money('USD', usd)),
                'eurPrice': other['eurPrice'],
                'availability': 'AVAILABLE',
            },
        }],
    }
    q = urllib.parse.urlencode({'allowMissing': 'true', 'regionsVersion.version': version,
                                'updateMask': 'listings,purchaseOptions'})
    call('PATCH', f'{API}/onetimeproducts/{pid}?{q}', body)
    call('POST', f'{API}/oneTimeProducts/{pid}/purchaseOptions:batchUpdateStates', {'requests': [{
        'activatePurchaseOptionRequest': {'packageName': PKG, 'productId': pid, 'purchaseOptionId': OPTION},
    }]})
    tr = next((r['price'] for r in regions if r['regionCode'] == 'TR'), None)
    print(f'{pid}: {len(regions)} ülke, ABD ${usd}, Türkiye {tr and tr["units"]} {tr and tr["currencyCode"]} — etkin')

got = call('GET', f'{API}/oneTimeProducts')
for p in got.get('oneTimeProducts', []):
    print(' ', p['productId'], [o.get('state') for o in p.get('purchaseOptions', [])])
