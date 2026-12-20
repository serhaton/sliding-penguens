/**
 * Ses servisi. Ekranlar expo-audio'yu doğrudan çağırmaz: "Ses efektleri" ayarı
 * tek yerden uygulanır ve ses dosyaları tek yerde eşlenir.
 *
 * Dosyalar şimdilik yer tutucu (bkz. assets/sounds/README.md); gerçeği aynı
 * adla gelince burada değişiklik gerekmez.
 */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

import { useSettings } from '@/store/settings';

const SOURCES = {
  tap: require('../../assets/sounds/tap.wav'),
  slide: require('../../assets/sounds/slide.wav'),
  bump: require('../../assets/sounds/bump.wav'),
  enter: require('../../assets/sounds/enter.wav'),
  win: require('../../assets/sounds/win.wav'),
  star: require('../../assets/sounds/star.wav'),
  nope: require('../../assets/sounds/nope.wav'),
  crack: require('../../assets/sounds/crack.wav'),
  wake: require('../../assets/sounds/wake.wav'),
  tick: require('../../assets/sounds/tick.wav'),
  // Çöl: bataklık kuma saplanma, rüzgâr karosu, yılanın kıpırdaması.
  sink: require('../../assets/sounds/sink.wav'),
  gust: require('../../assets/sounds/gust.wav'),
  hiss: require('../../assets/sounds/hiss.wav'),
} as const;

export type SoundName = keyof typeof SOURCES;

// Sesler arasındaki denge dosyaların içindedir (bkz.
// scripts/generate-placeholder-sounds.mjs, GAIN): oynatıcının `volume` ayarı
// cihazda duyulur bir fark yaratmadığı için burada ses düzeyi verilmez.

const players = new Map<SoundName, AudioPlayer>();

/**
 * Çark tıkı art arda çok hızlı çalınır (saniyede 20'den fazla). Tek oynatıcı
 * başa sarmayı yetiştiremez; birkaç oynatıcı sırayla kullanılır.
 */
const TICK_VOICES = 4;
/** İki tık arasında en az bu kadar süre (ms): çark en hızlıyken sesler üst üste yığılmasın. */
const TICK_GAP_MS = 45;
const tickPlayers: AudioPlayer[] = [];
let tickNext = 0;
let tickAt = 0;
let configured = false;
/** En son ses efektinin çalındığı an (ms). */
let lastSoundAt = 0;

/** En son ses efekti ne zaman çalındı? (Fon müziği, Android'de kendi sesimizi ayırt etmek için sorar.) */
export function lastSoundTime(): number {
  return lastSoundAt;
}

/** Ses oturumunu bir kez kurar (efektler ve fon sesi aynı ayarı kullanır). */
export function configureAudio(): void {
  configure();
}

function configure(): void {
  if (configured) return;
  configured = true;
  // Sessiz moddaysa çalma; başka uygulamanın müziğini (Spotify vb.) kesme.
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
}

function playerFor(name: SoundName): AudioPlayer {
  let player = players.get(name);
  if (!player) {
    player = createAudioPlayer(SOURCES[name]);
    players.set(name, player);
    rewindWhenDone(player);
  }
  return player;
}

/**
 * Ses bitince oynatıcıyı hemen başa sarar: sıradaki çalma, başa sarmayı
 * beklemeden anında başlar (bkz. `start`).
 *
 * Önce `pause()`: Android'de (ExoPlayer) ses bitince "hazır olunca çal" açık
 * kalır ve başa sarmak sesi kendiliğinden yeniden çalar; bitti → başa sar →
 * çal → bitti… sonsuz döngüye giriyordu (açılıştaki yıldız sesi hiç susmuyordu).
 * iOS'ta zararsız.
 */
function rewindWhenDone(player: AudioPlayer): void {
  player.addListener('playbackStatusUpdate', (status) => {
    if (!status.didJustFinish) return;
    player.pause();
    player.seekTo(0).catch(() => {});
  });
}

/** Oynatıcı baştaysa hemen çalar; değilse önce başa sarar (yoksa sesin sonunda anında durur). */
function start(player: AudioPlayer): void {
  if (!player.playing && player.currentTime < 0.02) {
    player.play();
    return;
  }
  const go = () => player.play();
  player.seekTo(0).then(go, go);
}

export const audio = {
  /** Şans çarkı: ibre bir dilimi geçti. Çok sık çağrılabilir; fazlası atlanır. */
  tick(): void {
    if (!useSettings.getState().sfx) return;
    const now = Date.now();
    if (now - tickAt < TICK_GAP_MS) return;
    tickAt = now;
    lastSoundAt = now;
    try {
      configure();
      let player = tickPlayers[tickNext];
      if (!player) {
        player = createAudioPlayer(SOURCES.tick);
        tickPlayers[tickNext] = player;
        rewindWhenDone(player);
      }
      tickNext = (tickNext + 1) % TICK_VOICES;
      start(player);
    } catch {
      // Ses asla oyunu bozmamalı.
    }
  },

  /** Sesleri önceden yükler ki ilk dokunuşta gecikme olmasın. */
  preload(): void {
    try {
      configure();
      (Object.keys(SOURCES) as SoundName[]).forEach(playerFor);
    } catch {
      // Ses asla oyunu bozmamalı.
    }
  },

  play(name: SoundName): void {
    if (!useSettings.getState().sfx) return;
    lastSoundAt = Date.now();
    try {
      configure();
      start(playerFor(name));
    } catch {
      // Ses asla oyunu bozmamalı.
    }
  },
};
