/** Play Games kimlik tablosu, oyunun bütün başarım ve liderlik tablolarını kapsamalı. */
import { achievementIds, gameCenterAchievementId, leaderboards } from '@/game/achievements';
import { playGamesIds } from '@/services/playGames.config';

describe('playGamesIds', () => {
  it('her başarım ve liderlik tablosu için bir satır var', () => {
    const expected = [...Object.values(leaderboards), ...achievementIds.map(gameCenterAchievementId)].sort();
    expect(Object.keys(playGamesIds).sort()).toEqual(expected);
  });

  it('doldurulan kimlikler birbirinden farklı', () => {
    const filled = Object.values(playGamesIds).filter(Boolean);
    expect(new Set(filled).size).toBe(filled.length);
  });
});
