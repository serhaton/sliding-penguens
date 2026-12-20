# Sesler

Bu klasördeki `.wav` dosyaları **yer tutucudur**: `scripts/generate-placeholder-sounds.mjs`
ile sentezlenmiş basit seslerdir. Gerçek ses geldiğinde aynı dosya adıyla üstüne yaz;
kodda değişiklik gerekmez (bkz. `src/services/audio.ts`).

Biçim: WAV ya da M4A/AAC, 44.1 kHz. Efektler mono ve kısa; müzikler stereo ve döngüsel
(başı ile sonu ek yeri duyulmadan birleşmeli).

## Fon müziği

Hepsi `scripts/generate-placeholder-sounds.mjs` içinde nota nota yazılı, sentezlenmiş yer tutucudur
(16 ölçü, ek yeri duyulmadan döner; mono, 22 kHz). Ses düzeyi dosyanın içindedir. Hangi bölümde
hangisinin çalacağı `src/game/music.ts` içinde, oynatma `src/services/music.ts` içinde.

| Dosya | Nerede | Tarif |
|---|---|---|
| `music-home.wav` | Ana ekran ve menüler | sıcak, karşılayan müzik kutusu ezgisi |
| `music-shore.wav` | 1A Sakin Kıyı | zıplayan marimba |
| `music-spin.wav` | 1B Dönme Buzulu | kendi çevresinde dönen nota halkaları, çan |
| `music-waves.wav` | 1C Dalga Koyu | dalga gibi yükselip alçalan ezgi, sallanan ritim |
| `music-thin.wav` | 2A İnce Buz | parmak ucunda, ince ve seyrek çanlar |
| `music-pass.wav` | 2B Kırık Geçit | aksak, şakacı marimba |
| `music-lake.wav` | 2C Buzul Gölü | durgun; uzun flüt notaları, davulsuz |
| `music-valley.wav` | 3A Uykucu Vadi | ağır tempolu ninni, müzik kutusu |
| `music-snore.wav` | 3B Horultu Tepesi | tembel, sallanan, biraz komik yürüyüş |
| `music-dream.wav` | 3C Rüya Koyu | ışıltılı, rüya gibi çan ezgisi |
| `music-oasis.wav` | Çöl: ana ekran ve menüler (`music.setHome('oasis')`) | sıcak, ağır başlı ud ezgisi, darbuka |
| `music-dunes.wav` | 4A Kum Denizi | tepelerde yükselip inen ud, yumuşak eşlik |
| `music-caravan.wav` | 4B Kervan Yolu | deve adımıyla yürüyen, tekrar eden marimba motifi |
| `music-mirage.wav` | 4C Serap Vadisi | dem sesi üstünde uzun, titrek ney notaları; davulsuz |
| `music-breeze.wav` | 5A Rüzgâr Geçidi | esintiyle savrulan hafif çanlar, parmak ucunda |
| `music-storm.wav` | 5B Fırtına Tepesi | hızlı darbuka, koşturan ud |
| `music-sandstorm.wav` | 5C Kum Fırtınası | dönüp duran müzik kutusu girdabı, sallanan eşlik |
| `music-canyon.wav` | 6A Yılan Kanyonu | yarım seslerle kıvrılan ney |
| `music-cobra.wav` | 6B Kobra Geçidi | yılan oynatıcısı ezgisi: aksak ud, sallanan darbuka |
| `music-lostoasis.wav` | 6C Kayıp Vaha | kıta finali; ferah, ışıltılı çanlar |

Çöl parçaları hicaz (frigyen dominant) ve armonik minör dizilerindedir; ud ve ney tınıları ile
darbuka / kervan / dem eşlikleri aynı betikte sentezlenir.

## Efektler

| Dosya | Durum | Ne zaman | Tarif |
|---|---|---|---|
| `tap.wav` | yer tutucu | Penguene ya da butona dokunma | "pıt" — kısa, yumuşak, tok bir tık (≤ 80 ms) |
| `slide.wav` | yer tutucu | Penguen kayarken | "vıııınn" — buz üstünde kayma hışırtısı (~400 ms) |
| `bump.wav` | yer tutucu | Bir engele çarpıp durma | yumuşak "tok" — sert değil, yastık gibi |
| `enter.wav` | yer tutucu | Igloya giriş | neşeli "ding" — iki notalı çan |
| `win.wav` | yer tutucu | Bölüm sonu | kısa, yükselen melodi (~1 sn) |
| `star.wav` | yer tutucu | Bölüm sonunda her yıldız düşerken | tek parlak çan; üç kez art arda çalınır |
| `nope.wav` | yer tutucu | Hareket edemeyen penguene dokunma | iki alçak, sevimli "ı-ıh" |
| `crack.wav` | yer tutucu | Çatlak buz kırılırken | buz çıtırtısı + küçük "şlop" |
| `wake.wav` | yer tutucu | Uyuyan penguen uyanırken | yükselen, şaşkın bir cıvıltı |
| `sink.wav` | yer tutucu | Penguen bataklık kuma saplanınca (çöl) | yumuşak, boğuk "fşşlup" (~300 ms) |
| `gust.wav` | yer tutucu | Rüzgâr karosu pengueni çevirince (çöl) | kısa "vuuş" (~350 ms) |
| `hiss.wav` | yer tutucu | Yılan kıpırdayınca (çöl; her hamlede) | çok kısa, kısık "ssst" (~180 ms); rahatsız etmemeli |
| `tick.wav` | yer tutucu | Şans çarkı dönerken ibre her dilimi geçtiğinde | kısa, tahta gibi bir "tık" (≤ 50 ms); art arda hızlı çalınır |
| `coin.wav` | eksik | Coin sayacı dolarken | hafif şıngırtı; hızlı tekrar edilebilir olmalı |
| `button.wav` | eksik | Arayüz butonları | `tap`ten daha sessiz, nötr bir tık |
| `undo.wav` | eksik | Geri al | kısa "geri sarma" hışırtısı |
| `hint.wav` | eksik | İpucu gösterilirken | parıltı / ışıltı |
| `turn.wav` | eksik | Düelloda sıra değişimi | iki notalı yumuşak uyarı |
| `duel-win.wav` | eksik | Düello galibiyeti | `win`den daha coşkulu kısa fanfar |
| `duel-lose.wav` | eksik | Düello mağlubiyeti | kısa, tatlı, üzücü olmayan "aaav" |
| `sticker.wav` | eksik | Tepki çıkartması gönderme | baloncuk "pop" |

## Karakter sesleri

Her penguenin kendine özgü minik sesleri. Kısa (≤ 600 ms), sözsüz, sevimli.
Her karakter için dört ses: `hop` (dokununca "hadi!"), `oops` (çarpınca),
`happy` (igloya girince), `idle` (boşta, kişiliğe özgü).

| Karakter | Kişilik | `idle` sesi | Dosyalar |
|---|---|---|---|
| Pıtı / Pip | meraklı | "hmm?" mırıltısı | `piti-hop.wav`, `piti-oops.wav`, `piti-happy.wav`, `piti-idle.wav` |
| Mandi / Tango | aceleci | sabırsız "hıh hıh" | `mandi-*.wav` |
| Nar / Ruby | utangaç | kısık kıkırdama | `nar-*.wav` |
| Limon / Sunny | neşeli | cıvıl cıvıl kıkırdama | `limon-*.wav` |
| Nane / Minty | uykucu | esneme | `nane-*.wav` |
| Erik / Plum | gururlu | "hı-hım" boğaz temizleme | `erik-*.wav` |

Durum: hepsi eksik.

## Müzik

| Dosya | Durum | Nerede | Tarif |
|---|---|---|---|
| `music-main.m4a` | eksik | Ana ekran, harita, bölümler | sakin ama neşeli, lo-fi tadında döngü (60–90 sn, ~80 BPM) |
| `music-duel.m4a` | eksik | Düello | aynı dünyadan, biraz daha enerjik döngü (~100 BPM) |

Müzik efektlerin altında kalmalı; efektlerle aynı anda çalınca yormamalı.
