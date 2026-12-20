/**
 * Fon müziği. Ana ekranda ve menülerde ana tema, bölüm oynanırken o bölgenin
 * kendi ezgisi çalar. Ekranlar expo-audio'yu doğrudan çağırmaz:
 *
 *   music.start()         // uygulama açılışında bir kez: ana tema başlar
 *   const release = music.play('shore')   // bölüm ekranı: bu bölgenin ezgisi
 *   release()                             // bölümden çıkış: ana temaya dönülür
 *   music.hold(true)      // reklam süresince sus; hold(false) ile devam
 *
 * Çalıp çalmayacağına servis karar verir. Müzik şu durumlarda susar:
 *  - Ayarlar'da "Müzik" kapalıysa,
 *  - oyuncu başka bir uygulamadan müzik dinliyorsa (üstüne binmesin),
 *  - telefon sessizdeyse (ses oturumu sessiz anahtarına uyar),
 *  - reklam gösterilirken,
 *  - uygulama arka plandayken: arka planda ses çalınmaz, arka plan modu da
 *    bildirilmez (App Review 2.5.4).
 *
 * Ses düzeyi dosyaların içindedir (bkz. scripts/generate-placeholder-sounds.mjs).
 */
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { AppState, Platform } from 'react-native';

import { useSettings } from '@/store/settings';

import native from '../../modules/game-center/src/PenguinGameCenterModule';
import { configureAudio, lastSoundTime } from './audio';

const TRACKS = {
  home: require('../../assets/sounds/music-home.wav'),
  shore: require('../../assets/sounds/music-shore.wav'),
  spin: require('../../assets/sounds/music-spin.wav'),
  waves: require('../../assets/sounds/music-waves.wav'),
  thin: require('../../assets/sounds/music-thin.wav'),
  pass: require('../../assets/sounds/music-pass.wav'),
  lake: require('../../assets/sounds/music-lake.wav'),
  valley: require('../../assets/sounds/music-valley.wav'),
  snore: require('../../assets/sounds/music-snore.wav'),
  dream: require('../../assets/sounds/music-dream.wav'),
  // Çöl kıtası: menü teması ve dokuz bölge ezgisi.
  oasis: require('../../assets/sounds/music-oasis.wav'),
  dunes: require('../../assets/sounds/music-dunes.wav'),
  caravan: require('../../assets/sounds/music-caravan.wav'),
  mirage: require('../../assets/sounds/music-mirage.wav'),
  breeze: require('../../assets/sounds/music-breeze.wav'),
  storm: require('../../assets/sounds/music-storm.wav'),
  sandstorm: require('../../assets/sounds/music-sandstorm.wav'),
  canyon: require('../../assets/sounds/music-canyon.wav'),
  cobra: require('../../assets/sounds/music-cobra.wav'),
  lostoasis: require('../../assets/sounds/music-lostoasis.wav'),
} as const;

export type MusicTrack = keyof typeof TRACKS;

/** Menülerde çalan parça; oyuncunun bulunduğu kıtaya göre değişir (bkz. `music.setHome`). */
let home: MusicTrack = 'home';

/** Yüklü oynatıcılar: menü teması hep durur, bölge ezgilerinden yalnızca sonuncusu. */
const players = new Map<MusicTrack, AudioPlayer>();
/** Şu an çalan (ya da duraklatılmış) parça. */
let current: MusicTrack | null = null;
/** Bölüm ekranının istediği parça; `null` = menüdeyiz. */
let level: MusicTrack | null = null;
/** Bölge ezgisini en son isteyen ekranın kimliği: yalnızca o bırakabilir. */
let owner = 0;
/** Bölümden çıkınca ana temaya dönmeden önce beklenen süre (ms). */
const RELEASE_MS = 250;
let started = false;
let held = false;

/**
 * Android "müzik çalıyor mu" sorusunda kendi seslerimizi ayırmaz: fon müziğimiz,
 * bir ses efektimiz ya da az önce kapanan reklam çalarken de "evet" der.
 *  - Kendi parçamız çalıyorken hiç sorulmaz: o an çalabildiğimize göre başka
 *    bir uygulamanın üstüne binmiyoruz demektir.
 *  - Az önce kendi sesimiz ya da reklam çaldıysa "evet" yanıtına güvenilmez;
 *    kısa aralıklarla yeniden bakılır (bkz. apply).
 */
const OWN_SOUND_MS = 3000;
const RECHECK_MS = 800;
/** Bu ana kadar "başka ses çalıyor" yanıtı bizim sesimiz olabilir (ms). */
let unsureUntil = 0;
let recheck: ReturnType<typeof setTimeout> | null = null;

/** Başka bir uygulama ses çalıyor mu? Bilinemiyorsa "hayır" sayılır. */
function otherAudioPlaying(): boolean {
  try {
    if (Platform.OS === 'android' && current && players.get(current)?.playing) return false;
    return native?.isOtherAudioPlaying?.() ?? false;
  } catch {
    return false;
  }
}

/** Android: "başka ses çalıyor" yanıtı kendi sesimiz olabilirse biraz sonra yeniden bakılır. */
function recheckSoon(): void {
  if (Platform.OS !== 'android' || recheck) return;
  if (Date.now() > Math.max(unsureUntil, lastSoundTime() + OWN_SOUND_MS)) return;
  recheck = setTimeout(() => {
    recheck = null;
    apply();
  }, RECHECK_MS);
}

function playerFor(track: MusicTrack): AudioPlayer {
  let player = players.get(track);
  if (!player) {
    // Eski bölge ezgisi bellekten atılır: aynı anda en fazla iki parça yüklü kalır.
    for (const [name, old] of players) {
      if (name !== home && name !== track) {
        old.remove();
        players.delete(name);
      }
    }
    configureAudio();
    player = createAudioPlayer(TRACKS[track]);
    player.loop = true;
    players.set(track, player);
  }
  return player;
}

/** İstenen duruma getirir: doğru parça çalıyor ya da susuyor. Asla hata fırlatmaz. */
function apply(): void {
  try {
    const wanted = level ?? home;
    const allowed = started && !held && AppState.currentState === 'active' && useSettings.getState().music;
    const should = allowed && !otherAudioPlaying();
    if (current && (!should || current !== wanted)) players.get(current)?.pause();
    if (!should) {
      if (allowed) recheckSoon();
      return;
    }
    current = wanted;
    playerFor(wanted).play();
  } catch {
    // Ses asla oyunu bozmamalı.
  }
}

export const music = {
  /** Uygulama açılışında bir kez çağrılır; ana tema başlar. */
  start(): void {
    if (started) return;
    started = true;
    // Ayar değişince ve uygulama öne ya da arkaya geçince durum yeniden kurulur.
    useSettings.subscribe((now, before) => {
      if (now.music !== before.music) apply();
    });
    AppState.addEventListener('change', apply);
    apply();
  },

  /**
   * Bölüm ekranı açıldı: o bölgenin ezgisi çalar. Dönen fonksiyon ekran
   * kapanırken çağrılır ve ana temaya döndürür.
   *
   * Bir bölümden sonrakine geçerken yeni ekran, eskisi kapanmadan önce ya da
   * sonra açılabilir. Bu yüzden yalnızca ezgiyi en son isteyen ekran onu
   * bırakabilir ve bırakma kısa bir süre bekler: araya ana tema girmez.
   */
  play(track: MusicTrack): () => void {
    const token = ++owner;
    level = track;
    apply();
    return () => {
      if (owner !== token) return;
      setTimeout(() => {
        if (owner !== token) return;
        level = null;
        apply();
      }, RELEASE_MS);
    };
  },

  /**
   * Menü temasını değiştirir (kıtaya göre: Antarktika 'home', çöl 'oasis').
   * Menüdeysek hemen yeni temaya geçilir; bölümdeysek bölge ezgisi sürer ve
   * dönüşte yeni tema çalar. Aynı parça yeniden verilirse hiçbir şey olmaz.
   * `start()`tan önce de çağrılabilir: yalnızca seçimi kaydeder.
   */
  setHome(track: MusicTrack): void {
    if (home === track) return;
    const old = home;
    home = track;
    // Eski menü teması artık kalıcı değil: çalmıyorsa bellekten atılır.
    if (level !== old && current !== old) {
      players.get(old)?.remove();
      players.delete(old);
    }
    apply();
  },

  /** Reklam gibi kendi sesi olan bir şey gösterilirken müziği susturur. */
  hold(on: boolean): void {
    held = on;
    // Reklamın sesi kapanır kapanmaz Android hâlâ "müzik çalıyor" diyebilir.
    if (!on) unsureUntil = Date.now() + OWN_SOUND_MS;
    apply();
  },
};
