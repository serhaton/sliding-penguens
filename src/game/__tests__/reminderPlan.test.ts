/** Günlük bulmaca hatırlatmalarının planı. */
import { dailyPuzzleKey } from '@/economy/rewards';

import { planReminders, REMINDER_DAYS, REMINDER_HOUR } from '../reminderPlan';

const at = (day: number, hour: number) => new Date(2026, 11, day, hour, 0, 0, 0);
const solved = (...days: number[]) => days.map((d) => dailyPuzzleKey(`2026-12-${String(d).padStart(2, '0')}`));

describe('günlük hatırlatma planı', () => {
  it('bugün çözülmediyse bugün akşam seriyi hatırlatır', () => {
    const plan = planReminders(solved(9, 10), at(11, 10));
    expect(plan[0]).toEqual({ at: at(11, REMINDER_HOUR), kind: 'streak', streak: 2 });
    expect(plan).toHaveLength(REMINDER_DAYS);
    // Seri yarına kadar bozulmuş olabilir: yarından sonra sayı yazılmaz.
    expect(plan.slice(1).every((p) => p.kind !== 'streak')).toBe(true);
  });

  it('bugün çözüldüyse bugün hatırlatmaz, yarın bugün dahil seriyi söyler', () => {
    const plan = planReminders(solved(10, 11), at(11, 10));
    expect(plan[0]).toEqual({ at: at(12, REMINDER_HOUR), kind: 'streak', streak: 2 });
    expect(plan).toHaveLength(REMINDER_DAYS - 1);
  });

  it('saat geçtiyse bugüne kurmaz', () => {
    const plan = planReminders(solved(10), at(11, 20));
    expect(plan[0]!.at).toEqual(at(12, REMINDER_HOUR));
    expect(plan[0]!.kind).toBe('puzzle');
  });

  it('serisi olmayana günün bulmacasını, sonra genel hatırlatmayı gönderir', () => {
    const plan = planReminders([], at(11, 9));
    expect(plan.map((p) => p.kind)).toEqual(['puzzle', 'puzzle', 'comeback', 'comeback']);
  });

  it('ay sonunu doğru geçer', () => {
    const plan = planReminders([], new Date(2026, 11, 31, 22, 0));
    expect(plan[0]!.at).toEqual(new Date(2027, 0, 1, REMINDER_HOUR, 0, 0, 0));
  });
});
