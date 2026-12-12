/**
 * Günlük yardım hakları: ücretsiz ipucu ve geri alma. Haklar bölüme değil güne
 * bağlıdır; her yerel gün yeniden dolar. Bitince coin ya da ödüllü videoyla
 * yenisi alınır (bkz. game/offers.ts).
 *
 * Coin ya da videoyla alınan geri alma hakları (`paidUndos`) güne bağlı değildir:
 * bedeli ödendiği için kullanılana kadar durur.
 *
 * Cihaza özeldir, iCloud'a gitmez (MMKV).
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { economy } from '@/economy/economy.config';
import { todayKey } from '@/services/clock';
import { zustandKvStorage } from '@/services/storage';

export interface HelpsData {
  /** Sayaçların ait olduğu yerel gün (YYYY-AA-GG). */
  date: string;
  /** O gün kullanılan ücretsiz ipucu ve geri alma sayısı. */
  hintsUsed: number;
  undosUsed: number;
  /** Satın alınmış, henüz kullanılmamış geri alma hakları. */
  paidUndos: number;
}

export const EMPTY_HELPS: HelpsData = { date: '', hintsUsed: 0, undosUsed: 0, paidUndos: 0 };

// --- Saf hesaplar ---

/** Gün değiştiyse günlük sayaçları sıfırlar (satın alınan haklar kalır). */
export function rollover(data: HelpsData, today: string): HelpsData {
  return data.date === today ? data : { date: today, hintsUsed: 0, undosUsed: 0, paidUndos: data.paidUndos };
}

export function freeHintsLeft(data: HelpsData, today: string): number {
  return Math.max(0, economy.dailyFree.hints - rollover(data, today).hintsUsed);
}

/** Kalan geri alma hakkı: günün ücretsizleri + satın alınanlar. */
export function undosLeft(data: HelpsData, today: string): number {
  const now = rollover(data, today);
  return Math.max(0, economy.dailyFree.undos - now.undosUsed) + now.paidUndos;
}

/** Bir ücretsiz ipucu harcar; hak yoksa `null`. */
export function spendHint(data: HelpsData, today: string): HelpsData | null {
  const now = rollover(data, today);
  return now.hintsUsed < economy.dailyFree.hints ? { ...now, hintsUsed: now.hintsUsed + 1 } : null;
}

/** Bir geri alma hakkı harcar (önce günün ücretsizleri, sonra satın alınanlar); hak yoksa `null`. */
export function spendUndo(data: HelpsData, today: string): HelpsData | null {
  const now = rollover(data, today);
  if (now.undosUsed < economy.dailyFree.undos) return { ...now, undosUsed: now.undosUsed + 1 };
  if (now.paidUndos > 0) return { ...now, paidUndos: now.paidUndos - 1 };
  return null;
}

// --- Kalıcı depo ---

interface HelpsState extends HelpsData {
  /** Bir ücretsiz ipucu kullanır; kullanıldıysa `true`. */
  useHint: () => boolean;
  /** Bir geri alma hakkı kullanır; kullanıldıysa `true`. */
  useUndo: () => boolean;
  /** Coin ya da videoyla alınan geri alma haklarını ekler. */
  addUndos: (count: number) => void;
}

export const useHelps = create<HelpsState>()(
  persist(
    (set, get) => ({
      ...EMPTY_HELPS,
      useHint: () => {
        const next = spendHint(get(), todayKey());
        if (next) set(next);
        return next !== null;
      },
      useUndo: () => {
        const next = spendUndo(get(), todayKey());
        if (next) set(next);
        return next !== null;
      },
      addUndos: (count) => set((s) => ({ ...rollover(s, todayKey()), paidUndos: s.paidUndos + Math.max(0, count) })),
    }),
    {
      name: 'helps.v1',
      storage: createJSONStorage(() => zustandKvStorage),
      partialize: ({ date, hintsUsed, undosUsed, paidUndos }) => ({ date, hintsUsed, undosUsed, paidUndos }),
    },
  ),
);
