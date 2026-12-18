/**
 * Tanıtım verisi (geliştirici aracı): mağaza ekran görüntüleri için oyunu
 * "ilerlemiş bir oyuncu" durumuna getirir ve sessiz modu açar.
 *
 *   pengolo://dev/seed?lang=tr
 *
 *   pengolo://dev/seed?cleared=100   → bitirilmiş bölüm sayısı (90'dan büyükse oyuncu çöldedir)
 *
 *   pengolo://dev/seed?desert=1  → çöl tanıtım kayıtları: çöl kıyafetleri giyili, çöl tanıtım
 *   kartları ve karşılama penceresi görülmüş (kayıtta açılmasın)
 *
 *   pengolo://dev/seed?gate=1   → yıldız kapısını göstermek için: ilerlemenin
 *   kaldığı bölgenin kalanını 1 yıldızla bitirir, kapıyı açık sayar ve haritayı açar.
 *
 * Yalnızca boş bir simülatörde kullan: cüzdana gerçek kayıtlar yazar (yıldız,
 * coin, kostüm) ve iCloud açıksa bunlar eşitlenir.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { AppText, Screen } from '@/components/ui';
import { levelSections } from '@/data/levels';
import { mechanics } from '@/data/mechanics';
import { wallet } from '@/economy/wallet';
import { addDays } from '@/game/daily';
import { computeProgress } from '@/game/progress';
import { todayKey } from '@/services/clock';
import { devFlags } from '@/services/devFlags';
import { useSettings } from '@/store/settings';

/** Bitirilmiş görünecek bölüm sayısı ve yıldız deseni. */
const CLEARED = 36;
const STARS = [3, 3, 2, 3, 3, 3, 2, 3];
const COSMETICS: [string, number][] = [
  ['hat.beanie', 200],
  ['hat.party', 450],
  ['hat.crown', 1500],
  ['hair.mohawk', 450],
  ['glasses.shades', 600],
  ['scarf.rainbow', 3000],
];
/** ?desert=1: tanıtım kayıtlarında Piti'nin çöl kombini. */
const DESERT_LOOK: [string, number][] = [
  ['hat.pharaoh', 1400],
  ['glasses.sandgoggles', 900],
  ['outfit.royal', 2200],
];

async function seed(
  lang: string | undefined,
  theme: string | undefined,
  symbols: string | undefined,
  quiet: string | undefined,
  cleared: number,
  desert: boolean,
) {
  // ?quiet=0: sessiz mod kapalı kalır (açılış animasyonu ve sistem pencereleri görünür).
  devFlags.setQuiet(quiet !== '0');
  const settings = useSettings.getState();
  settings.markFirstRunDone();
  // Tanıtım görülmüş sayılır: ekran görüntülerinde ana ekranın üstüne açılmasın.
  settings.markTourDone();
  // Çöl tanıtımları görülmemiş kalır: çöl bölümleri denenirken kartlar çıksın.
  const desertIntros = ['quicksand', 'wind', 'snake'];
  for (const id of Object.keys(mechanics)) if (!desertIntros.includes(id)) settings.markIntroSeen(id);
  if (desert) {
    for (const id of desertIntros) settings.markIntroSeen(id);
    settings.markDesertWelcomed();
  } else {
    useSettings.setState((state) => ({ seenIntros: state.seenIntros.filter((id) => !desertIntros.includes(id)) }));
  }
  settings.setTheme(theme === 'night' ? 'night' : 'day');
  // Büyük semboller: ?symbols=1 açar, yoksa kapalı.
  if (useSettings.getState().largeSymbols !== (symbols === '1')) settings.toggle('largeSymbols');
  settings.setLanguage(lang === 'tr' || lang === 'en' ? lang : 'system');

  const w = wallet();
  for (let i = 1; i <= cleared; i++) await w.recordLevelResult(String(i), STARS[i % STARS.length]!);
  await w.addPurchase('seed-coins', 9000);
  for (const [id, price] of COSMETICS) await w.buyCosmetic(id, price);
  if (desert) {
    for (const [id, price] of DESERT_LOOK) await w.buyCosmetic(id, price);
    await w.setEquipped({ character: 'piti', ...Object.fromEntries(DESERT_LOOK.map(([id]) => [id.split('.')[0]!, id])) });
  } else {
    await w.setEquipped({ character: 'piti', hat: 'hat.beanie', scarf: 'scarf.rainbow' });
  }
  // Dört günlük seri (bugün hariç: günlük bulmaca oynanabilir kalsın) ve bugünün hediyesi alınmış.
  const today = todayKey();
  for (let d = 4; d >= 1; d--) await w.claimDailyPuzzle(addDays(today, -d));
  await w.claimLogin(today, 3);
  for (let i = 0; i < 4; i++) await w.recordDuelResult(`seed-duel-${i}`, i === 3 ? 'loss' : 'win');
}

/** Yıldız kapısı önizlemesi: o anki bölgenin kalanını 1 yıldızla bitirir (bölge eksik yıldızla kapanır). */
async function seedGate() {
  const w = wallet();
  const current = computeProgress(w.getSnapshot().state.stars).currentNumber;
  const section = levelSections.find((sec) => current >= sec.first && current < sec.first + sec.levels.length);
  if (!section) return;
  for (let n = current; n < section.first + section.levels.length; n++) await w.recordLevelResult(String(n), 1);
  // Kapı muafiyeti: önizlemede her kapı geçerli olsun.
  useSettings.setState({ gateFreeUntil: 1 });
}

export default function SeedScreen() {
  const { lang, theme, symbols, quiet, gate, cleared, desert } = useLocalSearchParams<{
    lang?: string;
    theme?: string;
    symbols?: string;
    quiet?: string;
    gate?: string;
    cleared?: string;
    desert?: string;
  }>();
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!__DEV__) return;
    if (gate === '1') {
      void seedGate().then(() => {
        setDone(true);
        router.dismissTo('/');
        router.push('/map');
      });
      return;
    }
    void seed(lang, theme, symbols, quiet, Number(cleared) || CLEARED, desert === '1').then(() => {
      setDone(true);
      router.dismissTo('/');
    });
  }, [lang, theme, symbols, quiet, gate, cleared, desert]);

  return (
    <Screen>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <AppText variant="heading">{done ? 'OK' : '…'}</AppText>
      </View>
    </Screen>
  );
}
