/**
 * Kullanıcı tercihleri: dil, tema, ses, titreşim, renk körlüğü sembolleri.
 * MMKV'ye kalıcı yazılır; uygulama açılışında senkron okunur (bekleme yok).
 *
 * Bunlar cihaza özel tercihlerdir, iCloud'a gitmez.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { LanguagePreference } from '@/i18n/locale';
import type { GraphicsPreference } from '@/services/graphics';
import { zustandKvStorage } from '@/services/storage';
import type { ThemePreference } from '@/theme';
import type { Biome } from '@/theme/biome';

export interface Counters {
  noUndoWins: number;
  duelBlocks: number;
  hardCpuWins: number;
}

export interface SettingsState {
  /** 'system' → cihaz dilini izle. */
  language: LanguagePreference;
  /** 'system' → cihazın açık/koyu ayarını izle. */
  theme: ThemePreference;
  /** 'system' → cihazın gücüne göre seç (zayıf cihazlarda hafif). */
  graphics: GraphicsPreference;
  music: boolean;
  sfx: boolean;
  haptics: boolean;
  /** Renk körlüğü için atkı ve bayrak sembollerini büyüt. */
  largeSymbols: boolean;
  /** Tanıtım animasyonu izlenmiş mekanikler (bir kez gösterilir). */
  seenIntros: string[];
  /** İlk açılış karşılaması yapıldı (uygulama doğrudan 1. bölümle açıldı). */
  firstRunDone: boolean;
  /** Ekranları anlatan tanıtım izlendi ya da atlandı (Ayarlar'dan tekrar açılabilir). */
  tourDone: boolean;
  /** İlk açılış zamanı (ms): başlangıç paketi teklifinin süresi buradan sayılır. 0 = henüz bilinmiyor. */
  firstRunAt: number;
  /**
   * Başarım sayaçları (bu cihazda): cüzdanda karşılığı olmayan olaylar.
   *  - noUndoWins: geri al kullanmadan ilk kez bitirilen bölümler
   *  - duelBlocks: düelloda rakibin pengueni bizimkine çarpıp durdu
   *  - hardCpuWins: zor bilgisayara karşı kazanılan düellolar (liderlik tablosu)
   */
  counters: Counters;
  /** Başlatılan düello sayısı: her maçta sıradaki tahta gelsin diye. */
  duelMatches: number;
  /**
   * Günlük bulmaca hatırlatması (yerel bildirim, akşam). Oyuncu açıkça ister:
   * varsayılan kapalı. Sistem izni ayrıca sorulur (services/reminders.ts).
   */
  reminders: boolean;
  /**
   * Yıldız kapılarından muaf son bölüm numarası: kapılar eklendiğinde (1.3.0)
   * oyuncunun zaten ulaştığı bölüm. -1 = henüz kaydedilmedi. Bkz. game/progress.ts.
   */
  gateFreeUntil: number;
  /** "Çarpınca dön" ↻ işaretinin kaç kez gösterildiği; sınırdan sonra gösterilmez. */
  turnCuesShown: number;
  /**
   * Oyuncunun bulunduğu kıtanın görünümü (buz / çöl). İlerlemeden türetilir ve
   * burada saklanır ki uygulama doğru renklerle, titremeden açılsın (bkz. game/biome.ts).
   */
  biome: Biome;
  /** Çöle varış kutlaması gösterildi. */
  desertWelcomed: boolean;

  setLanguage: (language: LanguagePreference) => void;
  setTheme: (theme: ThemePreference) => void;
  setGraphics: (graphics: GraphicsPreference) => void;
  toggle: (key: 'music' | 'sfx' | 'haptics' | 'largeSymbols') => void;
  markIntroSeen: (mechanic: string) => void;
  /** Bütün tanıtımları yeniden gösterilecek hâle getirir (geliştirici aracı). */
  resetIntros: () => void;
  markFirstRunDone: () => void;
  markTourDone: () => void;
  /** İlk açılış zamanını bir kez kaydeder. */
  stampFirstRun: (now: number) => void;
  countDuelMatch: () => void;
  setReminders: (on: boolean) => void;
  /** Kapı muafiyetini bir kez kaydeder. */
  stampGateFree: (levelNumber: number) => void;
  /** ↻ işareti bir kez daha gösterildi. */
  countTurnCue: () => void;
  setBiome: (biome: Biome) => void;
  markDesertWelcomed: () => void;
  /** Bir başarım sayacını bir artırır. */
  bump: (counter: keyof Counters) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      language: 'system',
      theme: 'system',
      graphics: 'system',
      music: true,
      sfx: true,
      haptics: true,
      largeSymbols: false,
      seenIntros: [],
      firstRunDone: false,
      tourDone: false,
      firstRunAt: 0,
      counters: { noUndoWins: 0, duelBlocks: 0, hardCpuWins: 0 },
      duelMatches: 0,
      reminders: false,
      gateFreeUntil: -1,
      turnCuesShown: 0,
      biome: 'ice',
      desertWelcomed: false,

      setLanguage: (language) => set({ language }),
      setTheme: (theme) => set({ theme }),
      setGraphics: (graphics) => set({ graphics }),
      toggle: (key) => set((s) => ({ [key]: !s[key] })),
      markIntroSeen: (mechanic) =>
        set((s) => (s.seenIntros.includes(mechanic) ? s : { seenIntros: [...s.seenIntros, mechanic] })),
      resetIntros: () => set({ seenIntros: [] }),
      markFirstRunDone: () => set({ firstRunDone: true }),
      markTourDone: () => set({ tourDone: true }),
      stampFirstRun: (now) => set((s) => (s.firstRunAt > 0 ? s : { firstRunAt: now })),
      countDuelMatch: () => set((s) => ({ duelMatches: s.duelMatches + 1 })),
      setReminders: (reminders) => set({ reminders }),
      stampGateFree: (levelNumber) => set((s) => (s.gateFreeUntil >= 0 ? s : { gateFreeUntil: levelNumber })),
      countTurnCue: () => set((s) => ({ turnCuesShown: s.turnCuesShown + 1 })),
      setBiome: (biome) => set((s) => (s.biome === biome ? s : { biome })),
      markDesertWelcomed: () => set({ desertWelcomed: true }),
      bump: (counter) => set((s) => ({ counters: { ...s.counters, [counter]: s.counters[counter] + 1 } })),
    }),
    {
      name: 'settings.v1',
      storage: createJSONStorage(() => zustandKvStorage),
      // Yalnızca veriyi sakla; fonksiyonlar her açılışta yeniden kurulur.
      partialize: ({ language, theme, graphics, music, sfx, haptics, largeSymbols, seenIntros, firstRunDone, tourDone, firstRunAt, counters, duelMatches, reminders, gateFreeUntil, turnCuesShown, biome, desertWelcomed }) => ({
        language,
        theme,
        graphics,
        music,
        sfx,
        haptics,
        largeSymbols,
        seenIntros,
        firstRunDone,
        tourDone,
        firstRunAt,
        counters,
        duelMatches,
        reminders,
        gateFreeUntil,
        turnCuesShown,
        biome,
        desertWelcomed,
      }),
    },
  ),
);
