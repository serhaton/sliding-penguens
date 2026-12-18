/**
 * Dünya haritası ekranı: üstte ince başlık (kıta adı, oynanan macera ve yıldızları, coin),
 * altında kaydırılan harita. Bir düğüme dokununca o bölüm açılır.
 *
 * Birden çok kıta var: başlığın altındaki seçici haritayı Antarktika ile çöl arasında
 * değiştirir. Ekran, gösterilen kıtanın görünümüne (buz / kum) bürünür.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CoinCounter } from '@/components/hud/CoinCounter';
import { WorldMap } from '@/components/map/WorldMap';
import { AppText, IconButton, Screen, Segmented } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { continentOfWorld, continents, firstLevelNumber, getContinent, type ContinentId } from '@/data/continents';
import { getLevel, levels } from '@/data/levels';
import { useProgress } from '@/game/progress';
import { useAvatar } from '@/game/useAvatar';
import { useTranslation } from '@/i18n';
import { track } from '@/services/analytics';
import { haptics } from '@/services/haptics';
import { goBack } from '@/services/navigation';
import { BiomeProvider, radii, s, shadows, spacing, useTheme } from '@/theme';

export default function MapScreen() {
  const progress = useProgress();
  // Harita, oyuncunun sıradaki bölümünün kıtasıyla açılır (kapıda bekliyorsa kapının olduğu kıta).
  const [viewed, setViewed] = useState<ContinentId>(() => continentOfWorld(getLevel(progress.currentId)?.world).id);
  return (
    <BiomeProvider biome={getContinent(viewed).biome}>
      <MapContent viewed={viewed} onView={setViewed} />
    </BiomeProvider>
  );
}

function MapContent({ viewed, onView }: { viewed: ContinentId; onView: (id: ContinentId) => void }) {
  const { t } = useTranslation();
  const progress = useProgress();
  const avatar = useAvatar();
  const { colors } = useTheme();
  const continent = getContinent(viewed);
  const first = firstLevelNumber(continent);
  // Oyuncu bu kıtaya henüz gelmediyse harita kilitli görünür.
  const locked = progress.currentNumber < first;
  // Oyuncunun kaldığı macera (başka kıtadaysa bu kıtanın ilk ya da son macerası) ve yıldızları.
  const current = getLevel(progress.currentId);
  const episode =
    continent.episodes.find((e) => e.id === current?.world) ??
    (locked ? continent.episodes[0]! : continent.episodes[continent.episodes.length - 1]!);
  const episodeLevels = levels.filter((level) => level.world === episode.id);
  const stars = episodeLevels.reduce((sum, level) => sum + progress.starsOf(level.id), 0);
  // Kapı kartı yalnızca kapının bulunduğu kıtada görünür.
  const gate = progress.gate && continentOfWorld(getLevel(progress.gate.levelId)?.world).id === viewed ? progress.gate : null;
  // Geliştirme kolaylığı: pengolo://map?overview=1 uzak görünümde kalır.
  const { overview } = useLocalSearchParams<{ overview?: string }>();

  return (
    <Screen>
      <View style={styles.header}>
        {/* Yan sütunlar eşit genişlikte: başlık tam ortada kalır. */}
        <View style={styles.side}>
          <IconButton icon="chevron.left" label={t('common.back')} onPress={goBack} />
        </View>
        <View style={styles.title}>
          <AppText variant="heading" accessibilityRole="header">
            {t(continent.titleKey)}
          </AppText>
          {/* Yıldızlar kıtanın tamamını değil, oynanan macerayı sayar: adı da yazılır. */}
          <AppText variant="caption" muted numberOfLines={1}>
            {t('map.episode', { n: episode.id })} · {t(episode.titleKey)}
          </AppText>
          <AppText variant="caption" muted>
            {t('map.stars', { n: stars, max: episodeLevels.length * 3 })}
          </AppText>
        </View>
        <View style={[styles.side, styles.right]}>
          <CoinCounter />
        </View>
      </View>

      <View style={styles.switcher} accessibilityLabel={t('map.continents')}>
        <Segmented
          value={viewed}
          options={continents.map((c) => ({ value: c.id, label: t(c.titleKey) }))}
          onChange={onView}
        />
      </View>

      <WorldMap
        // Kıta değişince harita baştan kurulur (kaydırma ve yakınlık sıfırlanır).
        key={viewed}
        continent={viewed}
        progress={progress}
        character={avatar.character}
        costume={avatar.costume}
        stayFar={(__DEV__ && overview === '1') || locked}
        onOpenLevel={(id) => {
          // Kapının önündeki bölüm açılmaz: neden açılmadığı alttaki kartta yazar.
          if (gate?.levelId === id) {
            haptics.nope();
            track('gate_blocked', { section: `${gate.from}-${gate.to}`, stars: gate.have, needed: gate.need });
            return;
          }
          router.push({ pathname: '/level/[id]', params: { id } });
        }}
      />
      {gate && (
        <View
          pointerEvents="none"
          style={[styles.gate, shadows.lifted(colors.shadow), { backgroundColor: colors.surface }]}
        >
          <Icon name="star.fill" size={s(26)} tintColor={colors.coin} />
          <View style={styles.gateTexts}>
            <AppText variant="label">{t('map.gateTitle', { have: gate.have, need: gate.need })}</AppText>
            <AppText variant="caption" muted>
              {t('map.gateBody', { from: gate.from, to: gate.to })}
            </AppText>
          </View>
        </View>
      )}
      {locked && (
        <View
          pointerEvents="none"
          style={[styles.gate, shadows.lifted(colors.shadow), { backgroundColor: colors.surface }]}
        >
          <Icon name="lock.fill" size={s(24)} tintColor={colors.textMuted} />
          <View style={styles.gateTexts}>
            <AppText variant="label">{t('map.continentLocked')}</AppText>
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' },
  side: { flex: 1, alignItems: 'flex-start' },
  right: { alignItems: 'flex-end' },
  title: { alignItems: 'center' },
  switcher: { alignItems: 'center', marginTop: spacing.sm, marginBottom: spacing.xs },
  gate: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
  },
  gateTexts: { flex: 1 },
});
