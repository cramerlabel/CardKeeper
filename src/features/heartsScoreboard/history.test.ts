import {
  computeHandResults,
  getConfig,
  type GameContext,
  type HandRecord,
} from '@/games/hearts/engine';

import { buildHeartsHistory, dangerLevel, rankPlayers } from './history';

const PLAYERS = ['Alice', 'Bob', 'Cara', 'Dee'] as const;

function context(moonRule: 'othersAdd' | 'shooterSubtracts' = 'othersAdd'): GameContext {
  return { firstDealer: 2, config: getConfig(100, moonRule) };
}

function record(
  number: number,
  hearts: readonly [number, number, number, number],
  queen: 0 | 1 | 2 | 3,
): HandRecord {
  return { id: `hand-${number}`, number, input: { hearts, queen } };
}

describe('buildHeartsHistory', () => {
  it('builds newest-first rows with dealer, pass, queen and running scores', () => {
    const results = computeHandResults(
      [record(1, [5, 4, 3, 1], 2), record(2, [2, 2, 4, 5], 3)],
      context(),
    );

    expect(buildHeartsHistory(results, PLAYERS)).toEqual([
      {
        id: 'hand-2',
        handNumber: 2,
        dealer: 3,
        dealerName: 'Dee',
        pass: 'right',
        passLabel: 'Pass right',
        queen: 3,
        queenTakerName: 'Dee',
        scores: [
          { points: 2, total: 7 },
          { points: 2, total: 6 },
          { points: 4, total: 20 },
          { points: 18, total: 19 },
        ],
        cleanPlayers: [],
      },
      {
        id: 'hand-1',
        handNumber: 1,
        dealer: 2,
        dealerName: 'Cara',
        pass: 'left',
        passLabel: 'Pass left',
        queen: 2,
        queenTakerName: 'Cara',
        scores: [
          { points: 5, total: 5 },
          { points: 4, total: 4 },
          { points: 16, total: 16 },
          { points: 1, total: 1 },
        ],
        cleanPlayers: [],
      },
    ]);
  });

  it('marks the shooter and only the shooter clean with Others +26', () => {
    const [row] = buildHeartsHistory(
      computeHandResults([record(1, [13, 0, 0, 0], 0)], context()),
      PLAYERS,
    );

    expect(row.shooter).toBe(0);
    expect(row.cleanPlayers).toEqual([0]);
    expect(row.scores.map(({ points }) => points)).toEqual([0, 26, 26, 26]);
  });

  it('marks every player clean and keeps negative moon totals with Shooter -26', () => {
    const [row] = buildHeartsHistory(
      computeHandResults([record(1, [13, 0, 0, 0], 0)], context('shooterSubtracts')),
      PLAYERS,
    );

    expect(row.shooter).toBe(0);
    expect(row.cleanPlayers).toEqual([0, 1, 2, 3]);
    expect(row.scores).toEqual([
      { points: -26, total: -26 },
      { points: 0, total: 0 },
      { points: 0, total: 0 },
      { points: 0, total: 0 },
    ]);
  });

  it('returns no history rows for an empty game', () => {
    expect(buildHeartsHistory([], PLAYERS)).toEqual([]);
  });
});

describe('rankPlayers', () => {
  it('ranks the lowest total first using competition ranks', () => {
    expect(rankPlayers([10, 5, 8, 20])).toEqual([
      { rank: 3, leading: false, tiedLeader: false },
      { rank: 1, leading: true, tiedLeader: false },
      { rank: 2, leading: false, tiedLeader: false },
      { rank: 4, leading: false, tiedLeader: false },
    ]);
  });

  it('gives every tied lowest player the lead flag and shared rank', () => {
    expect(rankPlayers([5, 10, 5, 20])).toEqual([
      { rank: 1, leading: true, tiedLeader: true },
      { rank: 3, leading: false, tiedLeader: false },
      { rank: 1, leading: true, tiedLeader: true },
      { rank: 4, leading: false, tiedLeader: false },
    ]);
  });

  it('returns no ranks for an empty list', () => {
    expect(rankPlayers([])).toEqual([]);
  });
});

describe('dangerLevel', () => {
  it.each([
    [50, 37, 'none'],
    [50, 38, 'warning'],
    [50, 44, 'warning'],
    [50, 45, 'danger'],
    [100, 74, 'none'],
    [100, 75, 'warning'],
    [100, 89, 'warning'],
    [100, 90, 'danger'],
    [150, 112, 'none'],
    [150, 113, 'warning'],
    [150, 134, 'warning'],
    [150, 135, 'danger'],
  ] as const)('classifies %i at %i points as %s', (target, total, expected) => {
    expect(dangerLevel(total, target)).toBe(expected);
  });

  it('never marks a negative total as dangerous', () => {
    expect(dangerLevel(-26, 50)).toBe('none');
  });
});
