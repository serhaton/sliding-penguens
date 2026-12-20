# Pengolo — App Store Connect bilgileri

App Store Connect'e girilecek bütün alanlar tek yerde. Kod bloklarındaki metinler olduğu gibi yapıştırılabilir. Sürüm: 1.0.

Göndermeden önce doğrulanması gerekenler belgenin sonundaki [Kontrol listesi](#kontrol-listesi) bölümünde.

## Kimlik

| Alan | Değer |
|---|---|
| Bundle ID | `com.serhatonal.pengoloGame` |
| Apple ID | `6836513717` |
| Mağaza bağlantısı | `https://apps.apple.com/app/id6836513717` (yayına ya da ön siparişe kadar açılmaz) |
| SKU | `pengolo-ios` (yalnızca panelde görünür, istediğin gibi seçebilirsin) |
| Birincil dil | English (U.S.) |
| Ek dil | Turkish; 1.1.1 ile mağaza sayfası ayrıca İspanyolca (İspanya + Meksika), Almanca, Fransızca, İtalyanca, Portekizce (Brezilya), Rusça, Japonca, Korece |
| Sürüm | 1.4.0 |
| Telif hakkı (Copyright) | `2026 Serhat Önal` |
| Fiyat | Ücretsiz |

## Mağaza sayfası dilleri (1.1.1 ve sonrası)

Oyunun kendisi yalnızca İngilizce ve Türkçe; aşağıdaki sekiz dilde yalnızca mağaza sayfası ve site çevrildi. Açıklamalar bunu açıkça söylüyor ("arayüz İngilizce ve Türkçe"). Bu dillerde ekran görüntüsü ve önizleme videosu yüklenmedi, App Store İngilizce olanları gösterir.

- Metinlerin tek kaynağı: `scripts/appstore/metadata/<dil>.json` (ad, alt başlık, anahtar kelimeler, tanıtım metni, açıklama, yenilikler). Bu belgedeki İngilizce ve Türkçe metinler de orada.
- Yükleme: `python3 scripts/appstore/metadata.py 1.3.0` (yalnızca denetim için `--check`). İncelemeye göndermez.
- İspanyolca metin `es-ES` ve `es-MX` dillerinin ikisine de yüklenir; `es-MX` olmazsa Latin Amerika mağazaları İngilizce gösterir.
- Site sayfaları (`docs/1.3/<dil>/`; 1.2 ve öncesi `docs/1.0/` altında olduğu gibi kalır) `python3 scripts/make-site.py` ile `scripts/site/<dil>/` altındaki metinlerden üretilir; destek, gizlilik ve pazarlama adresleri bu sayfalara gider.
- Anahtar kelimeler bu dillerde arama önerisi taraması yapılmadan, tahmine dayanarak seçildi; çeviriler ana dili o olan biri tarafından okunmadı.

| Dil | Ad (30) | Alt başlık (30) |
|---|---|---|
| Español | Pengolo: Puzzle de pingüinos | Juegos de lógica sobre hielo |
| Deutsch | Pengolo: Pinguin Puzzle Spiel | Logik-Rätsel & Denkspiele |
| Français | Pengolo: Jeu Puzzle Pingouin | Logique & casse-tête sur glace |
| Italiano | Pengolo: Puzzle di Pinguini | Giochi di logica sul ghiaccio |
| Português (Brasil) | Pengolo: Jogo do Pinguim | Quebra-cabeça lógico no gelo |
| Русский | Pengolo: пингвины, головоломка | Логика и игры для ума на льду |
| 日本語 | Pengolo: ペンギンのスライドパズルゲーム | 氷の上ですべる脳トレ・ロジック謎解き |
| 한국어 | Pengolo: 펭귄 슬라이드 퍼즐 | 힐링 얼음 논리 & 두뇌 게임 |

## Ad ve alt başlık

| Alan (sınır) | English | Türkçe |
|---|---|---|
| Ad (30) | Pengolo: Penguin Slide Puzzle | Pengolo: Penguen Bulmaca Oyunu |
| Alt başlık (30) | Logic Puzzles & Brain Games | Zeka, mantık ve beyin oyunları |

Ad ve alt başlık aramada en ağır basan iki alan, o yüzden slogan yerine aranan kelimeler var. "Slide, bump, come home" / "Kay, çarp, yuvana dön" sloganı açıklamanın ilk satırında ve ekran görüntülerinde duruyor. Türkçe adda "Bulmaca Oyunu" yazmasının nedeni: Apple Türkçe ekleri ayıramıyor, "bulmacası" yazınca "bulmaca" araması eşleşmiyor.

## Anahtar kelimeler (100)

Adda ve alt başlıkta geçen kelimeler tekrar edilmedi; Apple onları zaten sayıyor ve alanlar arasında kelimeleri kendisi birleştiriyor ("penguin" + "games", "2" + "player" + "games"). Virgülden sonra boşluk yok.

English (94):

```
sliding,ice,adults,mind,teaser,iq,maze,daily,sokoban,block,igloo,thinking,hard,relaxing,desert
```

Türkçe (96):

```
kaydırmalı,kaydırma,puzzle,buz,akıl,yetişkin,zor,geliştirici,labirent,sokoban,blok,iq,günlük,çöl
```

### Neden bu kelimeler (21 Kasım 2026 taraması)

Not (20 Aralık 2026): Yukarıdaki alt başlık ve anahtar kelimeler çöl kıtası sürümüyle yenilendi; yetişkin bulmaca oyuncusu hedeflendi, iki kişilik/aile/çocuk kelimeleri çıkarıldı. Aşağıdaki tablo eski taramanın gerekçesidir.

App Store'un arama önerilerine ve ilk sıradaki oyunların oy sayılarına ABD ve Türkiye mağazalarında bakıldı.

| Hedef arama | Durum |
|---|---|
| penguin slide | "penguin" yazınca ilk öneri. İki kelime de adda. |
| penguin puzzle, ice slide, ice puzzle, slide puzzle | İlk sıradaki oyunların çoğunda oy yok ya da çok az; yeni bir oyunun görünebileceği yer burası. |
| penguin games, cozy games, logic games, brain games | Hepsi öneri listesinde. "games" alt başlıkta olduğu için kapsanıyor. |
| relaxing puzzle games, thinking games, family games | Öneri listesinde; rekabet yüksek, ama kelimeler ucuz. |
| penguen oyunu, penguen oyunları, bulmaca oyunu, bulmaca oyunları | "penguen" ve "bulmaca" yazınca ilk öneriler. Ad ve alt başlıkla kapsanıyor. |
| zeka oyunları, mantık oyunları, akıl oyunları, beyin oyunları | Türkiye'de en çok önerilenler; rekabet yüksek. |
| rahatlatıcı oyunlar, kaydırmalı puzzle, aile oyunları | Öneri listesinde. |

Çıkarılanlar: igloo, arctic, duel, iglo, kutup, düello. Bu kelimelerle oyun arayan yok; öneriler başka türden uygulamalara gidiyor. "kids" ve "çocuk" bilerek eklenmedi: oyun çocuk kategorisinde değil ve gizlilik metni 13 yaş altına yönelik olmadığını söylüyor.

## Tanıtım metni (Promotional Text, 170)

Yeni sürüm göndermeden değiştirilebilen tek metin alanı.

English:

```
180 logic puzzles on two continents: slide penguins across Antarctic ice and desert sand, past quicksand, wind and a roaming snake. Plus a fresh daily puzzle.
```

Türkçe:

```
İki kıtada 180 mantık bulmacası: penguenleri Antarktika buzunda ve çöl kumunda kaydır; bataklık kum, rüzgâr ve yılan planını bozmasın. Her gün yeni bir günlük bulmaca.
```

## Açıklama (Description, 4000)

Apple açıklamayı aramada kullanmıyor; bu metin sayfaya gelen kişiyi indirmeye ikna etmek için. "Devamı"na basılmadan görünen ilk paragraf oyunun ne olduğunu ve en çok aranan özelliklerini (iki kıtada 180 bulmaca, her gün yeni bir bulmaca) söylüyor.

English:

```
Slide. Bump. Come home.

Pengolo is a sliding logic puzzle with penguins. Tap a penguin and it glides until something stops it: a rock, the edge of the ice, or another penguin. Your job is to get every penguin back to its igloo. 180 logic puzzles on two continents, plus a new one every day.

It sounds simple, and the first levels are. Then you notice the real puzzle is the order. Who goes first? Who waits? And which penguin has to become the wall that someone else needs?

TWO CONTINENTS, 180 PUZZLES
The journey starts on the ice of Antarctica and continues in the Desert: 180 hand-tuned puzzles across six episodes. Earn enough stars in the first 90 levels and the Desert opens, where igloos become tents, rocks become cacti and three new rules change how you plan. More continents may follow in later updates.

RULES YOU LEARN BY PLAYING
• Slippery ice: penguins only stop when they bump into something.
• Cracked ice: it holds once, then turns to water behind you. Sometimes a trap, sometimes the whole trick.
• Sleepy penguins: just an obstacle until someone bumps into them. Then they have a home to reach too.
• Quicksand: a sliding penguin stops dead in it. A trap, or exactly the brake you needed.
• Wind: it turns the penguin the way the arrow points, and the slide goes on.
• The snake: it moves one tile after every move you make. Plan for where it will be, not where it is.
Every new rule is shown in a few seconds, without a line of text.

A PUZZLE EVERY DAY
A fresh daily puzzle, a streak to keep alive, a gift waiting each day you come back and one spin of the lucky wheel.

MAKE THE PENGUIN YOURS
Choose from six penguins and dress yours in hats, hairstyles, glasses and scarves. Outfits are bought with coins you earn by playing. Everything is cosmetic: nothing you can buy makes a puzzle easier. The Desert adds its own hats, glasses, scarves and outfits.

DAY AND NIGHT
A bright day theme and a night theme with northern lights. The game follows your device setting, or you can pick one.

MADE TO BE COMFORTABLE
• No timers and no lives in the adventure: think as long as you like.
• Undo and hints when you are stuck.
• Larger symbols option, so colour is never the only cue.
• Designed for both iPhone and iPad.
• Progress syncs across your devices with iCloud.
• A duel mode for a quick match against the computer or a friend.
• Game Center leaderboards and achievements.
• English and Turkish.

Pengolo is free to play. It contains optional in-app purchases and shows ads; a one-time purchase removes the ads between levels.
```

Türkçe:

```
Kay. Çarp. Yuvana dön.

Pengolo, penguenlerle oynanan kaydırmalı bir mantık bulmacası. Penguene dokun; bir şeye çarpana kadar kayar: bir kayaya, buzun kenarına ya da başka bir penguene. Görevin her pengueni kendi iglosuna ulaştırmak. İki kıtada 180 zeka bulmacası ve her gün yenisi.

Kulağa kolay geliyor, ilk bölümler de öyle. Sonra asıl bulmacanın sıra olduğunu fark ediyorsun. Kim önce gidecek? Kim bekleyecek? Hangi penguen bir başkasının ihtiyaç duyduğu duvar olacak?

İKİ KITA, 180 BULMACA
Yolculuk Antarktika'nın buzunda başlıyor, çölde sürüyor: altı maceraya yayılmış, özenle hazırlanmış 180 bulmaca. İlk 90 bölümde yeterince yıldız toplayınca Çöl açılır; orada iglolar çadıra, kayalar kaktüse dönüşür ve üç yeni kural planını baştan kurdurur. İleride yeni kıtalar da gelebilir.

OYNAYARAK ÖĞRENİLEN KURALLAR
• Kaygan buz: penguenler ancak bir şeye çarpınca durur.
• Çatlak buz: bir kez taşır, sonra arkandan suya döner. Bazen tuzak, bazen işin bütün püf noktası.
• Uykucu penguenler: biri çarpana kadar yalnızca bir engel. Uyanınca onların da gidecek bir yuvası var.
• Bataklık kum: kayan pengueni olduğu yerde durdurur. Bazen tuzak, bazen tam aradığın fren.
• Rüzgâr: pengueni okun gösterdiği yöne çevirir; penguen kaymaya devam eder.
• Yılan: senin her hamlenden sonra bir kare ilerler. Şu an durduğu yeri değil, birazdan olacağı yeri hesapla.
Her yeni kural birkaç saniyede, tek satır yazı olmadan gösterilir.

HER GÜN BİR BULMACA
Her gün yeni bir günlük bulmaca, sürdürülecek bir seri, uğradığın her gün seni bekleyen bir hediye ve şans çarkında bir çevirme.

PENGUENİ KENDİN YAP
Altı penguenden birini seç; şapkalar, saçlar, gözlükler ve atkılarla giydir. Kostümler oynayarak kazandığın coinlerle alınır. Hepsi yalnızca görünümdür: satın alınan hiçbir şey bulmacayı kolaylaştırmaz. Çöl kendi şapkalarını, gözlüklerini, atkılarını ve kostümlerini getiriyor.

GÜNDÜZ VE GECE
Aydınlık bir gündüz teması ve kutup ışıklı bir gece teması. Oyun cihazının ayarını izler ya da birini sen seçersin.

RAHAT OYNANSIN DİYE
• Macerada süre ve can yok: istediğin kadar düşün.
• Takılınca geri al ve ipucu.
• Büyük semboller seçeneği: renk hiçbir zaman tek ipucu değil.
• iPhone ve iPad için ayrı ayrı tasarlandı.
• İlerleme iCloud ile cihazların arasında eşitlenir.
• Kısa bir maç için düello modu: bilgisayara ya da bir arkadaşına karşı.
• Game Center liderlik tabloları ve başarılar.
• Türkçe ve İngilizce.

Pengolo ücretsizdir. İsteğe bağlı uygulama içi satın alımlar içerir ve reklam gösterir; tek seferlik bir satın alım bölüm aralarındaki reklamları kaldırır.
```

## Adresler

1.3.0 ile site sürümlü oldu: sayfalar `serhaton.com/sliding-penguens/1.3/` altında. 1.3.0 Firebase Analytics getirdiği için gizlilik metni değişti; eski sürümlerin (1.2 ve öncesi) uygulama içinden açtığı `1.0` sayfaları dokunulmadan kalır ve o sürümler için doğru olmaya devam eder. Uygulama içi adres `src/services/links.ts`, mağaza adresleri `scripts/appstore/metadata.py` (SITE) ve site üreticisi `scripts/make-site.py` (SITE_VERSION) aynı sürümü göstermeli.

| Alan | English | Türkçe |
|---|---|---|
| Marketing URL | `https://serhaton.com/sliding-penguens/1.3/en/index.html` | `https://serhaton.com/sliding-penguens/1.3/tr/index.html` |
| Privacy Policy URL | `https://serhaton.com/sliding-penguens/1.3/en/privacy.html` | `https://serhaton.com/sliding-penguens/1.3/tr/privacy.html` |
| Support URL | `https://serhaton.com/sliding-penguens/1.3/en/support.html` | `https://serhaton.com/sliding-penguens/1.3/tr/support.html` |

Diğer diller aynı kalıpla (`/1.3/<dil>/…`); `metadata.py` hepsini yükler. Privacy Policy URL App Privacy sayfasında da girilir.

## Kategori

| Alan | Değer |
|---|---|
| Birincil kategori | Games |
| Alt kategoriler | Puzzle, Family |
| İkincil kategori | Boş (isteğe bağlı) |
| Made for Kids | İşaretlenmeyecek. AdMob ve izleme izni çocuk kategorisinin kurallarıyla uyuşmuyor; gizlilik metni de oyunun 13 yaş altına yönelik olmadığını söylüyor. |

## Yaş derecelendirmesi

| Soru | Cevap |
|---|---|
| Şiddet (çizgi film, gerçekçi, korku) | Yok |
| Cinsel içerik, çıplaklık, küfür, kaba mizah | Yok |
| Alkol, tütün, uyuşturucu | Yok |
| Tıbbi içerik | Yok |
| Kumar, simüle kumar, yarışma | Yok (şans çarkı günlük, karşılıksız bir ödül: bahis ya da ödeme yok) |
| Ödül kutusu (loot box) | Yok (şans çarkı satın alınamaz ve coinle çevrilemez) |
| Kısıtsız web erişimi | Yok |
| Kullanıcı içeriği, mesajlaşma, sohbet | Yok |
| Sosyal medya özellikleri (Eylül 2026'dan beri zorunlu soru) | Yok |
| Reklam | Var |

Beklenen sonuç: 4+. Panelde burada olmayan bir soru çıkarsa cevap büyük olasılıkla "Yok".

## Uygulama gizliliği (App Privacy)

Oyunda veri toplayanlar AdMob ve onun izin ekranı (UMP), 1.3.0'dan itibaren de Google Analytics for Firebase. Oyunun kendi sunucusu yok; ilerleme cihazda ve oyuncunun kendi iCloud'unda durur, satın alımlar ve Game Center Apple üzerinden yürür. Bunlar beyan edilmez.

### 1. Başlangıç

App Store Connect → uygulama → sol menüde **App Privacy** → **Get Started**.

| Soru | Yanıt |
|---|---|
| Do you or your third-party partners collect data from this app? | Yes, we collect data from this app |

### 2. Veri türlerini işaretleme

Uzun listeden yalnızca şu yedisi işaretlenir, gerisi boş kalır. Sonra **Save**.

| Başlık | İşaretlenecek |
|---|---|
| Location | Coarse Location |
| Identifiers | Device ID |
| Usage Data | Product Interaction |
| Usage Data | Advertising Data |
| Diagnostics | Crash Data |
| Diagnostics | Performance Data |
| Diagnostics | Other Diagnostic Data |

İşaretlenmeyecekler arasında dikkat çekenler: Contact Info, Purchases, User Content (Gameplay Content dahil), User ID, Precise Location, Health, Financial Info, Contacts, Browsing History, Search History, Sensitive Info.

### 3. Her veri türü için üç soru

Her tür için sırayla amaç, kimliğe bağlılık ve izleme sorulur.

| Veri türü | Amaçlar (işaretlenecek kutular) | Linked to the user's identity? | Used for tracking? |
|---|---|---|---|
| Coarse Location | Third-Party Advertising, Developer's Advertising or Marketing, Analytics, App Functionality | Yes | No |
| Device ID | Third-Party Advertising, Developer's Advertising or Marketing, Analytics | Yes | **Yes** |
| Product Interaction | Third-Party Advertising, Developer's Advertising or Marketing, Analytics, App Functionality | Yes | No |
| Advertising Data | Third-Party Advertising, Developer's Advertising or Marketing, Analytics | Yes | No |
| Crash Data | Analytics | No | No |
| Performance Data | Third-Party Advertising, Developer's Advertising or Marketing, Analytics, App Functionality | No | No |
| Other Diagnostic Data | Third-Party Advertising, Developer's Advertising or Marketing, Analytics | No | No |

Product Personalization ve Other Purposes hiçbirinde işaretlenmez.

### 4. Yayınlama

- Bütün türler tamamlanınca sağ üstte **Publish** çıkar. Basılmadan yanıtlar kaydedilmiş ama yayınlanmamış sayılır.
- Aynı sayfadaki **Privacy Policy URL** alanına [Adresler](#adresler) bölümündeki gizlilik adresleri girilir (her dil kaydı için kendi adresi).

### Notlar

- **1.3.0 / Firebase Analytics:** yeni tür eklemek gerekmiyor. Firebase'in topladıkları (rastgele uygulama kimliği → Device ID; oyun olayları → Product Interaction; IP'den yaklaşık konum → Coarse Location; tanılama → Other Diagnostic Data) yukarıdaki türlerin içinde ve hepsinde **Analytics** amacı zaten işaretli. Yalnızca panelde yanıtların böyle kaydedilmiş olduğuna bak; değişiklik yaptıysan **Publish**. Kaynak: derlenmiş uygulamadaki Firebase bildirimleri (12 Aralık 2026; FirebaseInstallations: Other Diagnostic Data, Analytics, bağlı değil, izleme yok). IDFA'yı Firebase yalnızca izleme izni verilirse görür, bu da Device ID'nin mevcut "Used for tracking: Yes" yanıtının içinde.
- **Mağazada görünüm:** "Data Used to Track You: Identifiers" ve "Data Linked to You: Location, Identifiers, Usage Data" etiketleri çıkar. Reklamlı ücretsiz oyunlarda olağan görünüm budur.
- **İzleme "Yes" olduğu için:** oyunun izleme izni penceresini göstermesi gerekir; oyun bunu gösteriyor.
- **Konum izni yok:** "Coarse Location" oyunun konum izni istediği anlamına gelmez; AdMob IP adresinden yaklaşık bölge çıkarır.
- **Developer's Advertising or Marketing:** oyun kendi reklamını yapmıyor, ama Google'ın bildirim dosyası bu amacı da sayıyor. Fazla beyan sorun çıkarmaz, eksik beyan çıkarabilir; o yüzden işaretli.
- **App Functionality:** bu amaç UMP'den (izin ekranı) geliyor.
- **Kaynak:** derlemeye giren SDK'ların kendi gizlilik bildirimleri (`ios/Pods/Google-Mobile-Ads-SDK/.../PrivacyInfo.xcprivacy` ve `ios/Pods/GoogleUserMessagingPlatform/.../PrivacyInfo.xcprivacy`), 21 Kasım 2026'da okundu. AdMob SDK'sı yükseltilirse bu dosyalar yeniden okunmalı.

## Uygulama içi satın alımlar

### Ürünler

| # | Ürün kimliği | Tür | Referans adı | Fiyat | İçerik |
|---|---|---|---|---|---|
| 1 | `com.serhatonal.pengoloGame.coins.small` | Consumable | Coins Small | $0.99 | 500 coin |
| 2 | `com.serhatonal.pengoloGame.coins.medium` | Consumable | Coins Medium | $2.49 | 1500 coin |
| 3 | `com.serhatonal.pengoloGame.coins.large` | Consumable | Coins Large | $5.99 | 4000 coin |
| 4 | `com.serhatonal.pengoloGame.starter.pack` | Non-Consumable | Welcome Pack | $1.99 | 1000 coin + reklamsız + Kâşif kalpağı |
| 5 | `com.serhatonal.pengoloGame.bundle.aurora` | Non-Consumable | Aurora Bundle | $3.99 | 2500 coin + Kutup ışığı atkı |
| 6 | `com.serhatonal.pengoloGame.noads` | Non-Consumable | No Ads | $2.99 | Araya giren reklamları kaldırır |

Ürün kimlikleri birebir böyle olmalı; oyun bunları bu yazımla arar.

### Görünen ad ve açıklama

| # | English ad | English açıklama | Türkçe ad | Türkçe açıklama |
|---|---|---|---|---|
| 1 | Handful of Coins | 500 coins for outfits and extras. | Bir Avuç Coin | Kostümler ve ekstralar için 500 coin. |
| 2 | Bucket of Coins | 1,500 coins for outfits and extras. | Coin Kovası | Kostümler ve ekstralar için 1500 coin. |
| 3 | Chest of Coins | 4,000 coins for outfits and extras. | Coin Sandığı | Kostümler ve ekstralar için 4000 coin. |
| 4 | Welcome Pack | 1,000 coins, no ads and the Explorer hat. | Hoş Geldin Paketi | 1000 coin, reklamsız oyun ve Kâşif kalpağı. |
| 5 | Aurora Bundle | 2,500 coins and the exclusive Aurora scarf. | Kutup Işığı Paketi | 2500 coin ve bu pakete özel Kutup ışığı atkı. |
| 6 | No Ads | Removes ads between levels. | Reklamsız | Bölüm aralarındaki reklamları kaldırır. |

İnceleme ekran görüntüsü (hepsi için): `docs/1.0/appstore/iap-review/shop.png` (mağaza ekranının ham görüntüsü; fiyat gösterdiği için mağaza sayfası setinde yer almaz)

### Ürün inceleme notları

1 — Handful of Coins:

```
Consumable. Adds 500 coins to the player's balance.

Where to find it: launch the app, tap the bag icon in the bottom-right corner of the home screen (on iPad, the "Shop" tile), then look under "Coin packs". It is the first of three packs.

What coins do: coins are the in-game soft currency. They are earned by finishing levels and can also be bought here. They are spent on cosmetic outfits for the penguin (Home > penguin portrait (bottom left) > Wardrobe). Coins never unlock levels and give no gameplay advantage.

After purchase, the coin counter at the top of the screen increases by 500 immediately.
```

2 — Bucket of Coins:

```
Consumable. Adds 1,500 coins to the player's balance.

Where to find it: launch the app, tap the bag icon in the bottom-right corner of the home screen (on iPad, the "Shop" tile), then look under "Coin packs". It is the middle pack, marked "Most loved".

What coins do: coins are the in-game soft currency. They are earned by finishing levels and can also be bought here. They are spent on cosmetic outfits for the penguin (Home > penguin portrait (bottom left) > Wardrobe). Coins never unlock levels and give no gameplay advantage.

After purchase, the coin counter at the top of the screen increases by 1,500 immediately.
```

3 — Chest of Coins:

```
Consumable. Adds 4,000 coins to the player's balance.

Where to find it: launch the app, tap the bag icon in the bottom-right corner of the home screen (on iPad, the "Shop" tile), then look under "Coin packs". It is the third pack, marked "Best value".

What coins do: coins are the in-game soft currency. They are earned by finishing levels and can also be bought here. They are spent on cosmetic outfits for the penguin (Home > penguin portrait (bottom left) > Wardrobe). Coins never unlock levels and give no gameplay advantage.

After purchase, the coin counter at the top of the screen increases by 4,000 immediately.
```

4 — Welcome Pack:

```
Non-consumable, one-time offer. Includes three things:
1. 1,000 coins added to the player's balance.
2. Removal of the interstitial ads shown between levels.
3. The "Explorer hat", a cosmetic item that cannot be bought with coins.

IMPORTANT: this offer is only visible during the first 48 hours after the app is first launched. A countdown ("48 hours left") is shown under the card. If you do not see it, delete the app and install it again to restart the 48-hour window.

Where to find it: launch the app, tap the bag icon in the bottom-right corner of the home screen (on iPad, the "Shop" tile). The Welcome Pack is the large card at the top of the Shop, marked "One time".

How to verify after purchase:
- The coin counter increases by 1,000.
- The Explorer hat becomes available under Home > penguin portrait (bottom left) > Wardrobe > Hat.
- The "No Ads" card in the Shop shows as owned.

The purchase can be restored with the "Restore purchases" button at the bottom of the Shop.
```

5 — Aurora Bundle:

```
Non-consumable. Includes two things:
1. 2,500 coins added to the player's balance.
2. The "Aurora scarf", a cosmetic item that is exclusive to this bundle and cannot be bought with coins.

Where to find it: launch the app, tap the bag icon in the bottom-right corner of the home screen (on iPad, the "Shop" tile), then look under "Special bundles".

How to verify after purchase:
- The coin counter increases by 2,500.
- The Aurora scarf becomes available under Home > penguin portrait (bottom left) > Wardrobe > Scarf, and can be worn by tapping it.

The item is cosmetic only and gives no gameplay advantage. The purchase can be restored with the "Restore purchases" button at the bottom of the Shop.
```

6 — No Ads:

```
Non-consumable. Permanently removes the interstitial ads that are shown between adventure levels.

Where to find it: launch the app, tap the bag icon in the bottom-right corner of the home screen (on iPad, the "Shop" tile), then look under "Special bundles".

What it changes: without this purchase, an interstitial ad may appear between levels, starting after level 15 and at most once every four levels. After the purchase, these ads are never shown.

What it does not change: optional rewarded videos remain available. For example, the "x2" button on the level-complete card lets the player choose to watch a video to double the coins they just earned. These are always started by the player and are never shown automatically.

After purchase, the card in the Shop shows as owned. The purchase can be restored with the "Restore purchases" button at the bottom of the Shop.
```

## Uygulama inceleme bilgileri (App Review Information)

| Alan | Değer |
|---|---|
| Sign-in required | Hayır (hesap yok) |
| Contact first name / last name | Serhat / Önal |
| Contact email | `serhaton@gmail.com` |
| Contact phone | Kendi numaran |

Notes (1.4.0 için; 3985 karakter; sınır 4000). Ekran kaydı eklenmiyor. Metnin tek kaynağı `scripts/appstore/review-notes.txt`.

```
Pengolo is a sliding puzzle game. No account, login or server of our own; no setup is needed to review it.

WHAT CHANGED IN 1.4.0
- New continent, the Desert: levels 91-180. The adventure now has 180 levels in six episodes on two continents (Antarctica 1-90, Desert 91-180). Three new rules, each taught without text: quicksand stops a sliding penguin; wind tiles turn a sliding penguin the way the arrow points and the slide goes on; a snake moves one tile after each player move.
- Reaching the Desert: it opens after level 90 through the existing star gates (each area of 10 levels needs enough stars in the previous area). There is no level skip in the release build.
- Desert hats, glasses, scarves and outfits (coins only) and 6 new Game Center achievements.
- New app icon.
- Fixes: both players can tap Continue on the duel result screen; an accidental back swipe no longer leaves a puzzle.
No new SDKs, permissions or in-app purchases.

1. TESTED ON
Devices: iPhone 16, iOS 27.2.1; iPad Air (5th generation), iPadOS 27.2.1.
Simulator: iPhone 18 Pro.

2. WHAT THE APP IS
A casual puzzle game for a general audience. Not directed at children under 13; not in Kids. 180 adventure levels on two continents, a daily puzzle, and a small duel mode (two on one device, or vs. the computer).

3. HOW TO USE IT
Tap a penguin and it slides the way it faces until it hits something. Get every penguin into the igloo of its own colour. On first launch the tour opens (tap "Skip" to pass it), then level 1 teaches the move without text.
Home screen: Play, Duel, the button top left (Daily: puzzle and lucky wheel), penguin portrait bottom left (wardrobe, achievements, Game Center), Map bottom centre, bag bottom right (Shop), gear top right (sound, language, theme, graphics, larger symbols, daily reminder, Game Center, tour, share, rate, privacy policy).

4. EXTERNAL SERVICES
- Google AdMob (with Google's consent message where required): ads.
- Google Analytics for Firebase: anonymous gameplay statistics; no name, email or typed text.
- Apple StoreKit: six in-app purchases.
- Apple Game Center: optional; 24 achievements and 3 leaderboards.
- Apple iCloud key-value storage: progress and purchases, so they survive a reinstall. We cannot access this data.
No backend, accounts or AI services.

5. REGIONS AND CONTENT
Works the same everywhere. The game is in English and Turkish; on devices set to another language it runs in English.
All artwork, levels and sounds were made by the developer. No licensed material, user content or chat. Links out: privacy policy, rating and the share sheet, all started by the player, and ads.

IN-APP PURCHASES
All six are in the Shop: three consumable coin packs and three non-consumables (Welcome Pack, Aurora Bundle, No Ads). The Welcome Pack is shown only during the first 48 hours after first launch; reinstall the app if it is not visible. "Restore purchases" is at the bottom of the Shop. Coins buy cosmetic outfits, and extra hints or undos once the free daily ones are used; they never unlock levels or star gates.

PERMISSIONS
Only App Tracking Transparency, asked after level 3, not at launch. If declined, the game works the same. Notifications only if the player turns on the daily reminder. No microphone, camera, location, contacts or photos, and no background modes.

ADS
Ad loading starts after level 3; requests are limited to content rated G. Rewarded videos are optional and started by the player (extra hint or undo, "x2" on the level-complete card, one extra wheel spin a day). Full-screen ads can appear between adventure levels after level 15, at most once every four levels; never in duels or the daily puzzle. If AdMob returns "no fill", video buttons are hidden and no ad appears. If a rewarded video fails to load, a short note says so and no reward is given.

LUCKY WHEEL
One free spin a day gives coins or, rarely, an outfit. It cannot be bought.

The Home Screen name is "Pengolo", the first word of the store name.
```

### Önceki incelemelerden dersler

Tersten, Oyun Treni ve Echo Trail'de App Review'ın takıldığı noktalar ve Pengolo'daki durumları (19 Kasım 2026'da kontrol edildi):

| Kural | Önceki oyunlarda ne oldu | Pengolo |
|---|---|---|
| 2.5.4 Arka plan sesi | Tersten ve Oyun Treni, arka planda ses çalmadıkları halde `UIBackgroundModes` içinde `audio` bildiriyordu. | Pengolo'da da açıktı (expo-audio varsayılanı). `app.json`'da `enableBackgroundPlayback: false` ile kapatıldı; üretilen Info.plist'te `UIBackgroundModes` yok. Her `prebuild` sonrası kontrol: `grep UIBackgroundModes ios/Pengolo/Info.plist` boş dönmeli. |
| 5.1.1 İzin metinleri | Genel ve kullanılmayan izin metinleri sorun sayılıyor. | Kullanılmayan mikrofon (expo-audio) ve Face ID (expo-secure-store) metinleri kaldırıldı. Kalan tek izin izleme izni; metni iki dilde ve amaca özel. |
| 2.3.8 Ad uyuşmazlığı | Mağaza adı ile cihazdaki ad birbirine benzemiyordu. | Mağaza "Pengolo: Penguin Slide Puzzle" / "Pengolo: Penguen Bulmaca Oyunu", cihazda "Pengolo". |
| 1.3 Çocuk kategorisi | Çocuk kategorisinde gönderilen oyun reklam, bağlantı ve satın alma yüzünden reddedildi. | Kids kategorisi ve "Made for Kids" seçilmeyecek (bkz. Kategori). |
| 2.1 Bilgi talebi | Apple gerçek cihazda ekran kaydı, denenen cihazlar, tanım ve hedef kitle, kullanım adımları, dış servisler, bölge farkları ve içerik hakları istedi. | Yedisi de inceleme notunda sırayla yanıtlandı. Ekran kaydı ve cihaz listesi sende (kontrol listesi). |
| 2.1 Reklam görünmüyor | Echo Trail'de yeni AdMob birimleri reklam vermediği için butonlar boşta kalıyordu. | Reklam yoksa butonlar hiç görünmüyor, yükleme 30 saniyede bir yeniden deneniyor, oyun reklamı beklemiyor. Not bunu açıklıyor. |
| 2.1 iPad | Apple önceki oyunları iPad Air 11" ve iPhone 17 Pro Max'te inceledi. | iPad yerleşimi 11" ve 13" simülatörde denendi; gerçek iPad'de hâlâ eski adlı derleme var, yeni Release derlemesi kurulup denenmeli. |

## Öne çıkarma başvurusu (Nominations)

| Alan | Değer |
|---|---|
| Name | Pengolo launch |
| Type | App Launch |
| Publish date | Planlanan yayın tarihi (Apple en az 2–3 hafta önceden ister) |
| Platforms | iPhone, iPad |
| Locales | English, Turkish |

Description:

```
Pengolo is a cozy sliding puzzle about getting penguins home. Tap a penguin and it glides until something stops it; the puzzle is working out who moves first and who becomes the wall someone else needs. Every rule is taught in seconds without a line of text.

Pengolo now spans two continents: 180 hand-tuned puzzles across six episodes, from the ice of Antarctica to the Desert, where quicksand, wind and a roaming snake change how you plan. Plus a daily puzzle and a quick duel mode. Antarctica and the Desert are the first two stops of a world tour, each continent with its own scenery and puzzles.

Made by a solo developer in Türkiye. Fully localised in English and Turkish, with a day theme and an aurora night theme, a layout designed for iPad, and a larger-symbols option so colours are never the only cue. Purchases are cosmetic only and never unlock levels or sell an advantage.
```

"What makes you stand out" (500 karakter):

```
Pengolo is made by one developer in Türkiye. Every rule is taught through a few seconds of play, never text, so anyone can pick it up without reading a word. Purchases are cosmetic only: no paywalls, no timers, nothing that makes a puzzle easier. Every puzzle is verified solvable, and a larger-symbols mode means colours are never the only cue. It's fully localised in English and Turkish, and Antarctica and the Desert are the first two stops of a world tour.
```

Helpful details (isteğe bağlı):

```
Good fit for: cozy games, family-friendly puzzles, indie developer stories.
Accessibility: larger symbols for colour-blind players, VoiceOver labels, no time pressure in the adventure.
```

## Ekran görüntüleri

| Boyut | Klasör |
|---|---|
| iPhone 6.9" (1320×2868) | `docs/1.0/appstore/screenshots/<dil>/iphone-6.9/` |
| iPhone 6.3" (1206×2622) | `docs/1.0/appstore/screenshots/<dil>/iphone-6.3/` |
| iPad 13" (2064×2752) | `docs/1.0/appstore/screenshots/<dil>/ipad-13/` |

`<dil>`: `en` ya da `tr`. Her klasörde 10 görsel var (boyut başına üst sınır).

Önizleme videoları: `store-previews/<dil>/iphone/preview-1..3.mp4` (886×1920) ve `store-previews/<dil>/ipad/preview-1..3.mp4` (1200×1600); 24–29 saniye, H.264, stereo AAC. Yeniden üretmek için: `scripts/store-shots.py`, `scripts/make-store-assets.py`, `scripts/record-previews.py`.

## Game Center

Uygulamada etkinleştirilecek; liderlik tabloları ve 24 başarım oyundaki kimliklerle tanımlanacak. Kimliklerin listesi bu belgede henüz yok.

## Kontrol listesi

Göndermeden önce doğrulanması gerekenler:

- [ ] **Ekran kaydı:** Gerçek iPhone'da çek: açılış, bölümler, bir düello, gardırop, Mağaza ile satın alma ve "Restore purchases". App Review Information › Attachment'a ekle. İlerlemesi olan cihazda çekildiği için izleme izni penceresi kayıtta yok; inceleme notu bunu söylüyor.
- [ ] **Info.plist:** Her `prebuild` sonrası `UIBackgroundModes`, mikrofon ve Face ID metinlerinin olmadığını gör.
- [ ] **App Privacy tablosu:** yanıtlar SDK'ların kendi gizlilik bildirimlerinden alındı (bkz. Uygulama gizliliği); App Store Connect'e girilip "Publish" edilmeli.
- [ ] **İngilizce arayüz yazıları:** İnceleme notlarındaki "Restore purchases", "x2", "Coin packs", "Special bundles", "Most loved", "Best value", "One time" yazımlarını oyunun İngilizce arayüzünde gör.
- [ ] **Kostüm yerleri:** Kâşif kalpağının "Hat", Kutup ışığı atkısının "Scarf" bölümünde çıktığını gör.
- [x] **Ekran görüntüleri ve önizleme videoları (21 Kasım 2026'da yenilendi):** Güncel arayüzle yeniden çekildi; mağaza ekranı (fiyat gösterdiği için, 2.3.7) setten çıkarıldı, yerine şans çarkı geldi. Önizleme videoları `store-previews/` altında (git dışı): oyunun kendi fon müziğiyle, efekt sesleri olmadan. Yüklemeden önce birini sesli izle.
- [ ] **Derleme numarası:** Build 1 App Store Connect'e yüklendiyse yeni arşiv için `app.json`'da `ios.buildNumber` artırılmalı (aynı numara reddedilir).
- [ ] **Şans çarkı:** Gerçek cihazda Günlük › Şans çarkı'nı dene: çevirme, ödülün bakiyeye eklenmesi, videoyla ikinci çevirme, sonra "yarın" yazısı. Günlük ekran görüntüsü artık `/daily/puzzle` rotasından alınır (`scripts/store-shots.py` güncellendi).
- [ ] **Fon müziği:** Gerçek cihazda dene: ana temanın açılışta başlaması, bölüme girince bölge ezgisine geçmesi, Ayarlar › Music kapalıyken, telefon sessizdeyken, başka uygulamadan müzik çalarken ve reklam sırasında susması; uygulama arka plana geçince durup dönünce devam etmesi. `grep UIBackgroundModes ios/Pengolo/Info.plist` boş dönmeli.
- [ ] **Yeni derleme:** `build/` içindeki 19 Kasım arşivi 21 Kasım düzeltmelerinden önce alındı (Ayarlar'da gizlilik politikası, geliştirici ekranlarının kapatılması, Online kartı ve Müzik anahtarının kaldırılması, reklam içerik sınırı). Yeniden arşivle ve yükle.
- [ ] **Puanlama isteği:** 12. bölümden sonra (ikinci kez 40. bölümden sonra) üç yıldızlı bir bitirişte "Next"e basınca Apple'ın puanlama penceresi istenir; o geçişte reklam çıkmaz. Kablo ile kurulan derlemede pencere her seferinde çıkar, TestFlight'ta hiç çıkmaz, mağaza sürümünde göstermeye Apple karar verir. Kural `src/game/reviewPolicy.ts` içinde.
- [ ] **Ürünler sürüme ekli mi:** Altı ürün de "Ready to Submit" olmalı ve 1.0 sürüm sayfasında "In-App Purchases" altında seçilmeli; yoksa inceleyen Mağaza'da fiyat yerine "—" görür.
- [ ] **Game Center sürüme ekli mi:** Liderlik tabloları ve başarımlar tanımlanıp 1.0 sürümüne eklenmeli.
- [ ] **AdMob içerik sınırı:** Kod reklamları G ile sınırlıyor; AdMob panelinde de uygulamanın "Ad content rating" ayarını G yap.
- [ ] **Gizlilik bağlantısı:** Yayın derlemesinde Ayarlar › "Privacy policy" satırının Safari'de doğru sayfayı açtığını ve `pengolo://dev/wallet` bağlantısının ana ekrana döndüğünü gör.
- [ ] **Adresler:** Sitenin kalıcı yolu netleşince Marketing, Privacy ve Support adreslerini güncelle.
- [ ] **Game Center kimlikleri:** Liderlik tablosu ve başarım kimliklerini koddan çıkarıp bu belgeye ekle.
- [ ] **Ücretli Uygulamalar sözleşmesi:** Banka ve vergi bilgileri onaylı olmalı; yoksa ürünler mağazada görünmez.
- [ ] **Gerçek cihaz denemesi (TestFlight):** Satın alma ve geri yükleme, Game Center'a girişli skor gönderimi, gerçek reklam birimleriyle reklam gösterimi henüz denenmedi.
