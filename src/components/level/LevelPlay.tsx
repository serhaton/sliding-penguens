/**
 * Bir bulmacanın oynandığı ekran gövdesi: üstte ince bilgi şeridi, ortada
 * tahta, altta üç ikon buton (geri al, ipucu, baştan başla), bitince sonuç
 * kartı. Macera bölümleri (app/level/[id]) ve günlük bulmaca (app/daily) aynı
 * gövdeyi kullanır; ödülün ne olduğunu ve sonra nereye gidileceğini çağıran söyler.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { Board } from '@/components/board';
import { LevelComplete, type LevelCompleteProps } from '@/components/hud/LevelComplete';
import { LevelHud } from '@/components/hud/LevelHud';
import { MechanicIntroCard } from '@/components/hud/MechanicIntroCard';
import { OfferSheet } from '@/components/hud/OfferSheet';
import { StuckCard } from '@/components/hud/StuckCard';
import { AppText, IconButton, Screen } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { getMechanic, type MechanicId } from '@/data/mechanics';
import { wallet } from '@/economy/wallet';
import type { LevelDef } from '@/engine';
import { musicTrackFor } from '@/game/music';
import { withoutScarf } from '@/game/avatar';
import { useAvatar } from '@/game/useAvatar';
import { freeHintsLeft, undosLeft as helpUndosLeft, useHelps } from '@/game/helps';
import { offers, payFor, type OfferKind, type PayMethod } from '@/game/offers';
import { useLevelSession } from '@/game/useLevelSession';
import { useTranslation } from '@/i18n';
import { ads, useRewardedReady } from '@/services/ads';
import { track as report, type LevelMode } from '@/services/analytics';
import { audio } from '@/services/audio';
import { todayKey } from '@/services/clock';
import { music } from '@/services/music';
import { useSettings } from '@/store/settings';
import { radii, s, spacing, useTheme } from '@/theme';
import { goBack } from '@/services/navigation';

/** Macera → o maceranın getirdiği kural (çöl). */
const EPISODE_INTRO: Record<number, MechanicId | undefined> = { 4: 'quicksand', 5: 'wind', 6: 'snake' };

/**
 * `autoplay` (yalnızca geliştirme): virgülle ayrılmış penguen kimlikleri sırayla
 * oynatılır — animasyonları dokunmadan izlemek için.
 *   pengolo://level/4?auto=limon,nane,nar,piti
 */
export function LevelPlay({
  level,
  title,
  tutorial: teach = false,
  rewardFor,
  onWin,
  winNote,
  starsTip,
  complete,
  hasNext,
  onNext,
  replayable = true,
  autoplay,
  autoNext = false,
  autoShare = false,
  initialOffer = null,
  mode = 'adventure',
}: {
  level: LevelDef;
  /** Başlık: "Bölüm 7", "Günlük bulmaca". */
  title: string;
  /** Öğretici: ilk hamleden önce dokunulacak penguen parlar ve el işaret eder. */
  tutorial?: boolean;
  /** Bu bitirişin kazandıracağı coin (kayıttan ÖNCE sorulur). */
  rewardFor: (stars: number) => number;
  /** Bölüm bitti: ilerlemeyi ve ödülü cüzdana yaz. */
  onWin: (stars: number, info: { undoUsed: boolean }) => void;
  /** Bitiş kartında hamle sayısının altındaki kısa not (ör. günlük seri). */
  winNote?: (stars: number) => string | undefined;
  /** 3 yıldızdan az bitirince kartta çıkan yönlendirme ("haritadan tamamlayabilirsin"). */
  starsTip?: string;
  /** Bitiş kartının ek seçenekleri: ana butonun yazısı, "sırada ne var" kutusu, ana ekran butonu. */
  complete?: Pick<LevelCompleteProps, 'next' | 'upNext' | 'onHome' | 'extra'>;
  /** "Devam" var mı? Yoksa buton ana ekrana döner. */
  hasNext: boolean;
  onNext: () => void;
  /** Bitiş kartında "Tekrar oyna" olsun mu? (Günlük bulmacada yok.) */
  replayable?: boolean;
  autoplay?: string;
  /** Yalnızca geliştirme: bölüm sonu kartında "Devam"a kendiliğinden basar. */
  /** Sayı verilirse bitiş kartı o kadar ms ekranda kalır. */
  autoNext?: boolean | number;
  /** Yalnızca geliştirme: bölüm sonunda paylaşım menüsünü kendiliğinden açar. */
  autoShare?: boolean;
  /** Yalnızca geliştirme: ekran bu teklif açık olarak gelir. */
  initialOffer?: OfferKind | null;
  /** Ölçüm için: macera bölümü mü, günlük bulmaca mı. */
  mode?: LevelMode;
}) {
  const { t } = useTranslation();
  // Görünümü ekran belirler (bkz. theme/biome.ts): tahta da ona göre çizilir.
  const { colors, biome } = useTheme();
  const largeSymbols = useSettings((s) => s.largeSymbols);
  const session = useLevelSession(level);
  // Ödüllü video hazır mı: değilse ona bağlı butonlar hiç görünmez.
  const videoReady = useRewardedReady();

  // Bu bölüm yeni bir mekanik getiriyorsa ve tanıtımı henüz izlenmediyse göster.
  // Çölde tanıtım maceranın tamamına bağlıdır: ilk bölümü atlayan (ya da sonradan gelen)
  // oyuncu, o maceranın hangi bölümünü açarsa açsın kuralı bir kez görür.
  const mechanic = getMechanic(level.intro ?? EPISODE_INTRO[level.world ?? 0]);
  const introSeen = useSettings((s) => !mechanic || s.seenIntros.includes(mechanic.id));
  const markIntroSeen = useSettings((s) => s.markIntroSeen);
  const showIntro = !!mechanic && !introSeen;

  /** Tahtaya ayrılan alan (yerleşimden ölçülür; iPad'de de sığsın diye). */
  const [area, setArea] = useState({ width: 0, height: 0 });
  /** Bitiş kartı son animasyon tamamlanınca açılır. */
  const [showComplete, setShowComplete] = useState(false);
  /** Bu bitirişle kazanılan coin (bölüm sonu sayacı ve "2 katı" için). */
  const [reward, setReward] = useState(0);
  /** Açık yardım teklifi (ipucu ya da geri alma): coin ya da video sorulur. */
  const [offer, setOffer] = useState<OfferKind | null>(initialOffer);
  /** Bu denemede geri al kullanıldı mı ("geri alsız bitir" başarımı için)? */
  const [undoUsed, setUndoUsed] = useState(false);

  useEffect(() => audio.preload(), []);

  // Ölçüm: deneme sayısı, bu denemede kullanılan yardımlar ve bölümde geçen süre.
  const stats = useRef({ attempt: 1, hints: 0, undos: 0, startedAt: 0, moves: 0, done: false });
  const seconds = () => Math.round((Date.now() - stats.current.startedAt) / 1000);
  useEffect(() => {
    const s = stats.current;
    s.startedAt = Date.now();
    report('level_start', { level: level.id, mode, attempt: 1 });
    return () => {
      if (!s.done) {
        const spent = Math.round((Date.now() - s.startedAt) / 1000);
        report('level_quit', { level: level.id, mode, moves: s.moves, attempt: s.attempt, seconds: spent });
      }
    };
  }, [level.id, mode]);
  useEffect(() => {
    stats.current.moves = session.moveCount;
  }, [session.moveCount]);
  useEffect(() => {
    if (session.stuck) report('level_stuck', { level: level.id, mode, moves: stats.current.moves });
  }, [session.stuck, level.id, mode]);
  const helpUsed = (kind: OfferKind, method: 'free' | PayMethod) => {
    if (kind === 'hint') stats.current.hints++;
    else stats.current.undos++;
    report('help_used', { kind, method, level: level.id });
  };
  const openOffer = (kind: OfferKind) => {
    report('help_offer', { kind, level: level.id });
    setOffer(kind);
  };

  // Fon müziği: bölüm ekrandayken o bölgenin ezgisi çalar, çıkınca ana temaya
  // dönülür. Aynı bölgede art arda bölümlerde ezgi kesilmeden devam eder.
  const track = musicTrackFor(level);
  useEffect(() => music.play(track), [track]);

  const [autoQueue, setAutoQueue] = useState(() => (autoplay ? autoplay.split(',') : []));
  const { tap, betweenWaves } = session;
  useEffect(() => {
    const [head, ...rest] = autoQueue;
    // Dalga geçişinde ve tanıtım kartı açıkken bekle.
    if (!head || betweenWaves || showIntro) return;
    const timer = setTimeout(() => {
      tap(head);
      setAutoQueue(rest);
    }, 1500);
    return () => clearTimeout(timer);
  }, [autoQueue, tap, betweenWaves, showIntro]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setArea({ width, height });
  };

  // Öğretici: ilk bölümde, ilk hamleden önce dokunulacak penguen parlar.
  const tutorial = teach && session.moveCount === 0 && !session.finished;
  const firstMove = level.waveSolutions?.[0]?.[0] ?? level.solution?.[0] ?? null;
  // Tahtadaki penguenler oyuncunun kostümünü giyer; atkı bölümün rengini taşır.
  const profile = useAvatar();
  const boardCostume = useMemo(() => withoutScarf(profile).costume, [profile]);
  const hintId = session.hintPenguinId ?? (tutorial ? firstMove : null);

  useEffect(() => {
    if (!autoNext || !showComplete) return;
    const timer = setTimeout(onNext, typeof autoNext === 'number' ? autoNext : 1500);
    return () => clearTimeout(timer);
  }, [autoNext, showComplete, onNext]);

  /** "2 katı": video sonuna kadar izlendiyse kazanılan coin kadar daha verilir. */
  const doubleReward = async () => {
    if (!(await ads.showRewarded())) return false;
    // Kimlik bölüm + yıldıza bağlı: aynı ödül iki kez ikiye katlanamaz.
    return (await wallet().addAdBonus(`double:${level.id}:${session.stars}`, reward)) > 0;
  };

  // Günlük yardım hakları (bölümler arasında ortak; her gün yenilenir).
  const helps = useHelps();
  const today = todayKey();
  const undosLeft = helpUndosLeft(helps, today);
  const hintsLeft = freeHintsLeft(helps, today);

  // Geri al: hak varsa hemen; yoksa yeni hak teklif edilir.
  const onUndo = () => {
    if (!session.canUndo) return;
    if (useHelps.getState().useUndo()) {
      setUndoUsed(true);
      helpUsed('undo', 'free');
      session.undo();
    } else openOffer('undo');
  };

  // İpucu: önce gösterilecek bir hamle var mı diye bakılır. Çıkmazdaysa
  // "sıkıştın" uyarısı açılır ve ücret alınmaz; ipucu zaten açıksa tekrar sorulmaz.
  const onHint = () => {
    if (session.hintPenguinId) return;
    if (session.checkHint() !== 'move') return;
    // Günün ücretsiz hakkı varsa sorulmadan gösterilir.
    if (useHelps.getState().useHint()) {
      helpUsed('hint', 'free');
      session.hint();
    } else openOffer('hint');
  };

  /** Teklifin bedelini alır; ödeme tamamlanınca yardımı verir. */
  const payOffer = async (method: PayMethod) => {
    if (!offer) return false;
    const paid = await payFor(offers[offer], method, level.id);
    if (!paid) return false;
    helpUsed(offer, method);
    if (offer === 'hint') session.hint();
    else {
      // Paket eklenir, biri hemen kullanılır.
      useHelps.getState().addUndos(offers.undo.amount);
      useHelps.getState().useUndo();
      setUndoUsed(true);
      session.undo();
    }
    return true;
  };

  const restart = () => {
    setUndoUsed(false);
    setShowComplete(false);
    const s = stats.current;
    stats.current = { ...s, attempt: s.attempt + 1, hints: 0, undos: 0, done: false };
    report('level_start', { level: level.id, mode, attempt: s.attempt + 1 });
    session.restart();
  };

  // "Sıkıştın" kartı: çıkmaza her girişte bir kez. Oyuncu kapatırsa aynı
  // çıkmazda bir daha açılmaz (alttaki küçük uyarı yine görünür); geri alıp
  // çıkınca sıfırlanır. Kart kendisi, son hamlenin animasyonu bitince belirir.
  const { stuck, stars, finished, par, moveCount } = session;
  const [stuckDismissed, setStuckDismissed] = useState(false);
  const [wasStuck, setWasStuck] = useState(stuck);
  if (stuck !== wasStuck) {
    setWasStuck(stuck);
    if (!stuck) setStuckDismissed(false);
  }

  // 3. yıldız bu denemede kaybedildiği an kısa bir not: hedefin ne olduğu
  // hatırlansın. Oyunu durdurmaz, birkaç saniyede kaybolur; geri alıp yıldız
  // geri gelirse hemen kalkar.
  const [goalLost, setGoalLost] = useState(false);
  const [lastStars, setLastStars] = useState(stars);
  if (stars !== lastStars) {
    setLastStars(stars);
    setGoalLost(lastStars === 3 && stars < 3);
  }
  useEffect(() => {
    if (!goalLost) return;
    const timer = setTimeout(() => setGoalLost(false), GOAL_LOST_MS);
    return () => clearTimeout(timer);
  }, [goalLost]);

  /** Alttaki şeritte ne yazacak: sıkıştın uyarısı (eskisi gibi) her şeyden önce gelir. */
  const notice: { key: string; icon?: 'star.fill'; text: string } | null = stuck
    ? { key: 'stuck', text: t('level.stuck') }
    : goalLost && !finished
      ? { key: 'lost', icon: 'star.fill', text: t('level.goalLost', { n: par }) }
      : moveCount === 0 && !finished && par > 0
        ? { key: 'goal', icon: 'star.fill', text: t('level.goal', { n: par }) }
        : null;

  return (
    <Screen>
      <LevelHud
        title={title}
        moveCount={session.moveCount}
        par={session.par}
        stars={session.stars}
        wave={session.wave}
        waves={session.waves}
        onBack={goBack}
      />

      <View style={styles.boardArea} onLayout={onLayout}>
        {area.width > 0 && (
          <Board
            level={level}
            state={session.state}
            signal={session.signal}
            maxWidth={area.width}
            maxHeight={area.height}
            hintPenguinId={hintId}
            showHand={tutorial}
            largeSymbols={largeSymbols}
            costume={boardCostume}
            biome={biome}
            celebrate={session.finished}
            onTapPenguin={session.tap}
            onFinished={() => {
              // Dalga bittiyse sıradaki gelir; son dalgaysa bölüm sonu kartı açılır.
              if (session.betweenWaves) {
                session.nextWave();
                return;
              }
              // İlerleme ve coinler cüzdana yazılır (aynı bölüm tekrar coin vermez).
              // Kazanç önce hesaplanır: kayıttan sonra sorulsa 0 çıkardı.
              stats.current.done = true;
              report('level_complete', {
                level: level.id,
                mode,
                stars: session.stars,
                moves: session.moveCount,
                par,
                hints: stats.current.hints,
                undos: stats.current.undos,
                attempt: stats.current.attempt,
                seconds: seconds(),
              });
              setReward(rewardFor(session.stars));
              onWin(session.stars, { undoUsed });
              setShowComplete(true);
            }}
          />
        )}

        {/* Sıkışınca tahtanın üstünde net bir kart: oyun bitmedi, geri al ya da baştan başla. */}
        {stuck && !stuckDismissed && !showIntro && (
          <StuckCard
            delayMs={STUCK_CARD_DELAY_MS}
            canUndo={session.canUndo}
            // Butona basınca kart her durumda kapanır: çıkmaz daha önceki bir hamlede
            // başladıysa tek geri alma yetmez, hak bittiyse teklif açılır; ikisinde de
            // kart üstte kalıyordu. Hâlâ çıkmazdaysa alttaki uyarı ve turuncu butonlar kalır.
            onUndo={() => {
              setStuckDismissed(true);
              onUndo();
            }}
            onRestart={restart}
            onClose={() => setStuckDismissed(true)}
          />
        )}
      </View>

      {/* Alttaki şerit: hedef, kaçan yıldız ya da sıkıştın uyarısı. Kaybetmek yok. */}
      <View style={styles.notice}>
        {notice && (
          <Animated.View
            key={notice.key}
            entering={FadeIn.duration(200)}
            exiting={FadeOut.duration(150)}
            style={[styles.noticePill, { backgroundColor: colors.surface }]}
          >
            {notice.icon && <Icon name={notice.icon} size={s(14)} tintColor={colors.coin} />}
            <AppText variant="label" center>
              {notice.text}
            </AppText>
          </Animated.View>
        )}
      </View>

      <View style={styles.actions}>
        <IconButton
          icon="arrow.uturn.backward"
          label={t('level.undo')}
          // Hak bitince rozet "+" olur: dokununca yeni hak teklif edilir.
          badge={undosLeft > 0 ? undosLeft : '+'}
          size={s(64)}
          disabled={!session.canUndo}
          tint={session.stuck ? colors.accent : undefined}
          onPress={onUndo}
        />
        <IconButton
          icon="lightbulb.fill"
          label={t('level.hint')}
          // Günün ücretsiz ipuçları; bitince "+" (coin ya da video).
          badge={hintsLeft > 0 ? hintsLeft : '+'}
          size={s(64)}
          disabled={session.finished || session.betweenWaves}
          onPress={onHint}
        />
        <IconButton
          icon="arrow.counterclockwise"
          label={t('level.restart')}
          size={s(64)}
          tint={session.stuck ? colors.accent : undefined}
          onPress={restart}
        />
      </View>

      {showIntro && mechanic && (
        <MechanicIntroCard mechanic={mechanic} onDone={() => markIntroSeen(mechanic.id)} />
      )}

      {offer && (
        <OfferSheet
          offer={offers[offer]}
          videoReady={videoReady}
          onPay={payOffer}
          onClose={() => setOffer(null)}
        />
      )}

      {showComplete && (
        <LevelComplete
          title={title}
          note={winNote?.(session.stars)}
          tip={session.stars < 3 ? starsTip : undefined}
          goal={session.stars < 3 && par > 0 ? t('level.goalMissed', { n: par }) : undefined}
          {...complete}
          stars={session.stars}
          moveCount={session.moveCount}
          coins={reward}
          hasNext={hasNext}
          onReplay={replayable ? restart : undefined}
          onNext={onNext}
          onDouble={videoReady ? doubleReward : undefined}
          autoShare={autoShare}
        />
      )}
    </Screen>
  );
}

/** "Sıkıştın" kartı, son hamlenin kayması ve çarpması bitince açılır. */
const STUCK_CARD_DELAY_MS = 900;
/** "3. yıldız kaçtı" notu bu kadar ekranda kalır. */
const GOAL_LOST_MS = 3500;

const styles = StyleSheet.create({
  boardArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.sm,
  },
  notice: { minHeight: s(44), alignItems: 'center', justifyContent: 'center' },
  noticePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xl,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
});
