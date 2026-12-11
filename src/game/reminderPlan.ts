/**
 * Günlük bulmaca hatırlatmalarının planı (saf hesap; bildirimi services/reminders.ts kurar).
 *
 * Kural: her akşam REMINDER_HOUR'da, o günün bulmacası çözülmediyse bir
 * hatırlatma. Plan, uygulama her açıldığında ve bulmaca her çözüldüğünde
 * baştan kurulur; bu yüzden yalnızca birkaç gün ilerisi planlanır:
 *
 *   bugün   — çözülmediyse ve saat geçmediyse. Seri varsa "serini bozma".
 *   yarın   — bugün çözüldüyse seri yarına taşınır: "serini bozma".
 *             Çözülmediyse seri yarın zaten bozulmuş olur; genel hatırlatma.
 *   sonrası — oyuncu hiç açmazsa birkaç gün daha genel hatırlatma, sonra susar.
 *
 * Seri sayısı yalnızca doğru olacağı bilinen günlere yazılır: oyuncu bir gün
 * atlarsa ertesi akşam "5 günlük serin var" gibi yanlış bir sayı gitmez.
 */
import { dailyPuzzleKey } from '@/economy/rewards';
import { todayKey } from '@/services/clock';

import { puzzleStreak } from './daily';

/** Hatırlatma saati (yerel). */
export const REMINDER_HOUR = 19;
/** Bugün dahil kaç gün ilerisi planlanır (oyuncu hiç açmazsa sonra susulur). */
export const REMINDER_DAYS = 4;

export interface PlannedReminder {
  at: Date;
  /** streak: seriyi koru · puzzle: günün bulmacası hazır · comeback: bir süredir yoksun. */
  kind: 'streak' | 'puzzle' | 'comeback';
  /** `streak` türünde hatırlatılacak seri. */
  streak: number;
}

export function planReminders(claims: readonly string[], now: Date): PlannedReminder[] {
  const today = todayKey(now);
  const solvedToday = claims.includes(dailyPuzzleKey(today));
  // Bugün çözülmediyse dünle biten seri; çözüldüyse bugün dahil.
  const streak = puzzleStreak(claims, today);
  const plan: PlannedReminder[] = [];

  for (let day = 0; day < REMINDER_DAYS; day++) {
    if (day === 0 && solvedToday) continue;
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, REMINDER_HOUR, 0, 0, 0);
    if (at.getTime() <= now.getTime()) continue;

    const streakAlive = streak > 0 && (day === 0 || (day === 1 && solvedToday));
    if (streakAlive) plan.push({ at, kind: 'streak', streak });
    else if (day <= 1) plan.push({ at, kind: 'puzzle', streak: 0 });
    else plan.push({ at, kind: 'comeback', streak: 0 });
  }
  return plan;
}
