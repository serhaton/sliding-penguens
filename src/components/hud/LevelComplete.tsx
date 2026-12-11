/**
 * Bölüm sonu kartı: yıldızlar sırayla düşer, kazanılan coin sayarak dolar.
 * Tek ana buton "Devam"; yanında küçük "Tekrar oyna", altında "2 katı"
 * (ödüllü video), köşede küçük "Paylaş" ikonu. Günlük bulmacada ana buton
 * sıradaki günlük işe (şans çarkı) götürür: `next` ve `upNext`.
 *
 * Kartın kendisi sakin: yalnızca yumuşakça belirir, zıplamaz ya da kaymaz
 * (gözü yoruyordu). Hareket yalnızca yıldızlarda ve coin sayacında.
 *
 * Asıl hedef 3 yıldız: eksik bitince başlık sevinmez ("Az kaldı!", "Çok hamle
 * oldu…") ve boş kalan yıldız, kazanılanlar yerine oturunca boynunu büküp sallanır.
 */
import { Icon, type IconName } from '@/components/ui/Icon';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';

import { ShareCard, SHARE_CARD_ASPECT } from '@/components/share/ShareCard';
import { AppText, BigButton, IconButton, PressableScale, ScrimBleed } from '@/components/ui';
import type { CharacterId } from '@/data/characters';
import { useTranslation } from '@/i18n';
import { audio } from '@/services/audio';
import { haptics } from '@/services/haptics';
import { levelShareText, shareCard, type ViewHandle } from '@/services/share';
import { radii, s, shadows, spacing, useTheme } from '@/theme';

import { CoinCounter } from './CoinCounter';

export interface LevelCompleteProps {
  /** Paylaşım kartının başlığı: "Bölüm 7", "Günlük bulmaca". */
  title: string;
  /** Kartta yıldızların altında kısa not (ör. günlük seri). */
  note?: string;
  /** Hamle sayısının altında küçük yönlendirme (ör. eksik yıldızlar haritadan tamamlanır). */
  tip?: string;
  /** 3 yıldızdan az bitince: 3 yıldızın kaç hamle istediği ("3 yıldız için 5 hamle yeterliydi"). */
  goal?: string;
  stars: number;
  moveCount: number;
  /** Bu sonuçla kazanılan coin. 0 ise (bölüm tekrar oynandıysa) sayaç gösterilmez. */
  coins: number;
  /** Paylaşım kartındaki penguen. */
  character?: CharacterId;
  /** Sıradaki bölüm var mı? Yoksa buton ana ekrana döner. */
  hasNext: boolean;
  onNext: () => void;
  /** Verilmezse "Tekrar oyna" butonu görünmez (günlük bulmaca bir kez oynanır). */
  onReplay?: () => void;
  /** Ana butonun yazısını ve görünümünü değiştirir (ör. "Çarkı çevir"). Verilmezse "Devam" / "Ana ekran". */
  next?: { title: string; icon?: IconName; tone?: 'primary' | 'accent' };
  /** Ana butonun üstünde, sırada ne olduğunu söyleyen kutu. */
  upNext?: { icon: IconName; title: string; body: string };
  /** Verilirse ana butonun yanında küçük "Ana ekran" butonu görünür. */
  onHome?: () => void;
  /** Notun altında ek satır (ör. günlük bulmacada "Serini hatırlatayım mı?"). */
  extra?: ReactNode;
  /**
   * "2 katı": ödüllü videoyu gösterir ve ödülü cüzdana yazar; coin verildiyse
   * `true` döner. Verilmezse (reklam hazır değilse) buton hiç görünmez.
   */
  onDouble?: () => Promise<boolean>;
  /** Yalnızca geliştirme: kart açılınca paylaşım menüsünü kendiliğinden aç. */
  autoShare?: boolean;
}

const STAR_DELAY_MS = 280;
const FIRST_STAR_MS = 300;

export function LevelComplete({
  title,
  note,
  tip,
  goal,
  stars,
  moveCount,
  coins,
  character,
  hasNext,
  onNext,
  onReplay,
  next,
  upNext,
  onHome,
  extra,
  onDouble,
  autoShare = false,
}: LevelCompleteProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const cardRef = useRef<ViewHandle>(null);
  /** idle: buton görünür · busy: video oynuyor · done: coin ikiye katlandı. */
  const [double, setDouble] = useState<'idle' | 'busy' | 'done'>('idle');
  const [sharing, setSharing] = useState(false);

  // Coin sayacı son yıldızdan sonra saymaya başlar.
  const coinDelay = FIRST_STAR_MS + stars * STAR_DELAY_MS;

  // Her yıldız düşerken bir çan ve hafif titreşim.
  useEffect(() => {
    audio.play('win');
    const timers = Array.from({ length: stars }, (_, i) =>
      setTimeout(() => {
        audio.play('star');
        haptics.tap();
      }, FIRST_STAR_MS + i * STAR_DELAY_MS),
    );
    // Eksik yıldız sallanırken hafif bir "olmadı" titreşimi.
    if (stars < 3) timers.push(setTimeout(() => haptics.nope(), FIRST_STAR_MS + stars * STAR_DELAY_MS));
    return () => timers.forEach(clearTimeout);
  }, [stars]);

  const shareText = () => levelShareText(title, stars, t('level.completeMoves', { n: moveCount }));

  const share = async () => {
    if (sharing) return;
    setSharing(true);
    await shareCard(cardRef, SHARE_CARD_ASPECT, shareText());
    setSharing(false);
  };

  useEffect(() => {
    if (!autoShare) return;
    // Kartın (ve içindeki penguenin) çizilmesi için kısa bir bekleme.
    const timer = setTimeout(() => void shareCard(cardRef, SHARE_CARD_ASPECT, shareText()), 1200);
    return () => clearTimeout(timer);
    // Metin, kart açıkken değişmeyen sonuçtan üretilir; yalnızca `autoShare` tetikler.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoShare]);

  const watchAndDouble = async () => {
    if (!onDouble || double !== 'idle') return;
    setDouble('busy');
    const granted = await onDouble();
    setDouble(granted ? 'done' : 'idle');
    if (granted) {
      audio.play('star');
      haptics.success();
    }
  };

  return (
    <Animated.View entering={FadeIn.duration(200)} style={[StyleSheet.absoluteFill, styles.scrim]}>
      <ScrimBleed />
      <ShareCard
        cardRef={cardRef}
        title={title}
        stars={stars}
        caption={t('level.completeMoves', { n: moveCount })}
        character={character}
      />

      <View style={[styles.card, shadows.lifted(colors.shadow), { backgroundColor: colors.surface }]}>
        <AppText variant="title" center>
          {stars >= 3 ? t('level.complete') : stars === 2 ? t('level.completeClose') : t('level.completeFew')}
        </AppText>

        {/* Küçük paylaş ikonu: kartın köşesinde, dikkat dağıtmaz. */}
        <View style={styles.share}>
          <PressableScale accessibilityLabel={t('level.share')} hitSlop={12} disabled={sharing} onPress={share}>
            <View style={[styles.shareCircle, { backgroundColor: colors.surfaceSunken }]}>
              <Icon name="square.and.arrow.up" size={s(18)} weight="bold" tintColor={colors.text} />
            </View>
          </PressableScale>
        </View>

        <View style={styles.stars}>
          {[1, 2, 3].map((n) => (
            <View key={n} style={n === 2 && styles.middleStar}>
              {n <= stars ? (
                <Icon name="star.fill" size={s(56)} tintColor={colors.surfaceSunken} />
              ) : (
                <MissingStar delay={coinDelay + (n - stars - 1) * 120} color={colors.surfaceSunken} />
              )}
              {n <= stars && (
                <Animated.View
                  entering={ZoomIn.delay(FIRST_STAR_MS + (n - 1) * STAR_DELAY_MS)
                    .springify()
                    .damping(11)
                    .stiffness(180)}
                  style={StyleSheet.absoluteFill}
                >
                  <Icon name="star.fill" size={s(56)} tintColor={colors.coin} />
                </Animated.View>
              )}
            </View>
          ))}
        </View>

        <AppText muted center>
          {t('level.completeMoves', { n: moveCount })}
        </AppText>

        {goal && (
          <View style={styles.tip}>
            <Icon name="star.fill" size={s(16)} tintColor={colors.coin} />
            <AppText variant="label" style={styles.tipText}>
              {goal}
            </AppText>
          </View>
        )}

        {tip && (
          <View style={styles.tip}>
            <Icon name="map.fill" size={s(16)} weight="bold" tintColor={colors.textMuted} />
            <AppText variant="caption" muted style={styles.tipText}>
              {tip}
            </AppText>
          </View>
        )}

        {note && (
          <View style={[styles.note, { backgroundColor: colors.surfaceSunken }]}>
            <Icon name="flame.fill" size={s(18)} weight="bold" tintColor={colors.accent} />
            <AppText variant="label">{note}</AppText>
          </View>
        )}

        {extra}

        {coins > 0 && (
          <View style={styles.coins}>
            <CoinCounter
              value={double === 'done' ? coins * 2 : coins}
              prefix="+"
              from={0}
              delay={double === 'done' ? 0 : coinDelay}
              tone="plain"
              size="large"
            />
            {onDouble && double !== 'done' && (
              <PressableScale
                accessibilityLabel={t('level.doubleHint')}
                disabled={double === 'busy'}
                onPress={watchAndDouble}
                style={[styles.double, { backgroundColor: colors.accent }, double === 'busy' && styles.busy]}
              >
                <Icon name="play.rectangle.fill" size={s(20)} weight="bold" tintColor={colors.onAccent} />
                <AppText variant="label" color={colors.onAccent}>
                  {t('level.double')}
                </AppText>
              </PressableScale>
            )}
          </View>
        )}

        {upNext && (
          <View style={[styles.upNext, { backgroundColor: colors.surfaceSunken, borderColor: colors.coin }]}>
            <Icon name={upNext.icon} size={s(26)} weight="bold" tintColor={colors.accent} />
            <View style={styles.upNextTexts}>
              <AppText variant="label">{upNext.title}</AppText>
              <AppText variant="caption" muted>
                {upNext.body}
              </AppText>
            </View>
          </View>
        )}

        <View style={styles.actions}>
          {onReplay && (
            <IconButton icon="arrow.counterclockwise" label={t('level.replay')} onPress={onReplay} size={s(56)} />
          )}
          {onHome && <IconButton icon="house.fill" label={t('level.home')} onPress={onHome} size={s(56)} />}
          <View style={styles.next}>
            <BigButton
              title={next?.title ?? (hasNext ? t('level.next') : t('level.home'))}
              icon={next ? next.icon : hasNext ? 'play.fill' : 'house.fill'}
              tone={next?.tone}
              size="medium"
              onPress={onNext}
            />
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

/** Kazanılamayan yıldız: diğerleri yerine oturunca hafifçe çöker ve iki yana sallanır. */
function MissingStar({ delay, color }: { delay: number; color: string }) {
  const tilt = useSharedValue(0);
  const sink = useSharedValue(0);
  useEffect(() => {
    const step = (to: number, duration = 140) => withTiming(to, { duration });
    tilt.set(withDelay(delay, withSequence(step(-14), step(10), step(-6), step(0, 220))));
    sink.set(withDelay(delay, withSequence(step(6, 180), step(3, 400))));
  }, [delay, tilt, sink]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: sink.get() }, { rotate: `${tilt.get()}deg` }],
  }));
  return (
    <Animated.View style={style}>
      <Icon name="star.fill" size={s(56)} tintColor={color} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scrim: {
    backgroundColor: 'rgba(13, 24, 48, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: s(360),
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  share: { position: 'absolute', top: spacing.md, right: spacing.md },
  note: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  tip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  tipText: { flexShrink: 1 },
  upNext: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 2,
  },
  upNextTexts: { flex: 1 },
  shareCircle: {
    width: s(40),
    height: s(40),
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stars: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingTop: spacing.md,
  },
  middleStar: { marginBottom: spacing.md },
  coins: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    minHeight: s(48),
  },
  double: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: s(44),
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
  },
  busy: { opacity: 0.5 },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  next: { flex: 1 },
});
