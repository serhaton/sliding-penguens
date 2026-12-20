/**
 * Macera bölümü ekranı. Oynanış gövdesi ortak (components/level/LevelPlay);
 * burada bölümün ödülü cüzdana yazılır ve "Devam" sıradaki bölümü açar.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { LevelPlay } from '@/components/level/LevelPlay';
import { AppText, IconButton, Screen } from '@/components/ui';
import { continentOfWorld } from '@/data/continents';
import { getLevel, levelNumber, nextLevel } from '@/data/levels';
import { wallet } from '@/economy/wallet';
import { progressOf } from '@/game/progress';
import { useTranslation } from '@/i18n';
import { ads } from '@/services/ads';
import { adsConfig } from '@/services/ads.config';
import { devFlags } from '@/services/devFlags';
import { review } from '@/services/review';
import { useSettings } from '@/store/settings';
import { goBack } from '@/services/navigation';
import { BiomeProvider } from '@/theme';

export default function LevelRoute() {
  const { id, auto, autoNext, autoShare, offer } = useLocalSearchParams<{
    id: string;
    auto?: string;
    autoNext?: string;
    autoShare?: string;
    offer?: string;
  }>();
  const { t } = useTranslation();
  const level = getLevel(id);
  /** Bu bitirişin yıldızı: puanlama isteği "Devam"a basılınca buna bakar. */
  const wonStars = useRef(0);

  if (!level) {
    return (
      <Screen>
        <IconButton icon="chevron.left" label={t('common.back')} onPress={goBack} />
        <View style={styles.center}>
          <AppText variant="title">{t('level.notFound')}</AppText>
        </View>
      </Screen>
    );
  }
  // key: bölüm değişince oturum (geçmiş, haklar) sıfırdan kurulsun.
  const number = levelNumber(level.id);
  const nextId = nextLevel(level.id)?.id;
  return (
    // Bölüm kendi kıtasının görünümünde oynanır: çöle geçmiş oyuncu eski bir
    // Antarktika bölümünü yine buzda, çöl bölümünü kumda görür.
    <BiomeProvider biome={continentOfWorld(level.world).biome}>
    <LevelPlay
      key={level.id}
      level={level}
      title={t('level.title', { n: number })}
      tutorial={number === 1}
      starsTip={t('level.starsTip')}
      // İlerleme ve coinler cüzdana yazılır (aynı bölüm tekrar coin vermez).
      rewardFor={(stars) => wallet().previewLevelReward(level.id, stars)}
      onWin={(stars, { undoUsed }) => {
        wonStars.current = stars;
        // Geri alsız ilk bitiriş başarım sayacına yazılır (tekrar oynamak saymaz).
        const firstClear = !(level.id in wallet().getSnapshot().state.stars);
        if (firstClear && !undoUsed) useSettings.getState().bump('noUndoWins');
        void wallet().recordLevelResult(level.id, stars);
        // Reklam izinleri ve ilk yükleme: ilk açılışta değil, birkaç bölümden sonra.
        if (number >= adsConfig.startAfterLevel && !devFlags.quiet) void ads.warmUp();
      }}
      hasNext={!!nextId}
      onNext={() => {
        const go = () => {
          // Sıradaki bölüm yıldız kapısının ardındaysa haritaya dönülür.
          const gate = progressOf(wallet().getSnapshot().state.stars).gate;
          if (nextId && gate?.levelId === nextId) router.replace('/map');
          else if (nextId) router.replace({ pathname: '/level/[id]', params: { id: nextId } });
          else router.dismissTo('/');
        };
        // Üç yıldızlı bir bitirişten sonra puanlama isteği; o geçişte reklam çıkmaz.
        // Diğer geçişlerde gerekiyorsa araya giren reklam; kapanınca devam edilir.
        void review
          .maybeAsk(number, wonStars.current)
          .then((asked) => (asked ? undefined : ads.afterLevel(number)))
          .then(go);
      }}
      autoplay={__DEV__ ? auto : undefined}
      autoNext={__DEV__ && autoNext === '1'}
      autoShare={__DEV__ && autoShare === '1'}
      initialOffer={__DEV__ && (offer === 'hint' || offer === 'undo') ? offer : null}
    />
    </BiomeProvider>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
