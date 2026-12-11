import { getConfig, type GameResult } from '@/games/spades/engine';

import { buildSpadesSummary } from './summary';

const PLAYERS = ['Alice', 'Bob', 'Carol', 'Dave'] as const;

function result(overrides: Partial<GameResult> = {}): GameResult {
  return {
    winner: null,
    reason: null,
    totals: [0, 0],
    bags: [0, 0],
    margin: 0,
    handsPlayed: 1,
    nil: [
      { attempted: 0, made: 0, blindAttempted: 0, blindMade: 0 },
      { attempted: 0, made: 0, blindAttempted: 0, blindMade: 0 },
      { attempted: 0, made: 0, blindAttempted: 0, blindMade: 0 },
      { attempted: 0, made: 0, blindAttempted: 0, blindMade: 0 },
    ],
    bagPenalties: [0, 0],
    ...overrides,
  };
}

describe('buildSpadesSummary', () => {
  it('celebrates a team reaching the target with the margin and hand count', () => {
    const summary = buildSpadesSummary(
      result({
        winner: 0,
        reason: 'target',
        totals: [540, 420],
        margin: 120,
        handsPlayed: 5,
        bags: [4, 7],
        bagPenalties: [100, 200],
      }),
      PLAYERS,
      getConfig(500, true),
    );

    expect(summary.headline).toBe('Alice & Carol win!');
    expect(summary.hasChampion).toBe(true);
    expect(summary.subline).toBe('Alice & Carol reached 500. Won by 120 points after 5 hands.');
    expect(summary.rows).toEqual([
      expect.objectContaining({
        label: 'Alice & Carol',
        score: 540,
        bags: 4,
        bagPenalties: 100,
        winner: true,
        emphasis: true,
      }),
      expect.objectContaining({
        label: 'Bob & Dave',
        score: 420,
        bags: 7,
        bagPenalties: 200,
        winner: false,
        emphasis: false,
      }),
    ]);
  });

  it('celebrates a win when the opposing team falls to the floor', () => {
    const summary = buildSpadesSummary(
      result({
        winner: 0,
        reason: 'floor',
        totals: [180, -220],
        margin: 400,
        handsPlayed: 4,
      }),
      PLAYERS,
      getConfig(500, true),
    );

    expect(summary.headline).toBe('Alice & Carol win!');
    expect(summary.subline).toBe(
      'Bob & Dave fell to −200. Alice & Carol won by 400 points after 4 hands.',
    );
  });

  it('uses the higher score when both teams reach the target', () => {
    const summary = buildSpadesSummary(
      result({
        winner: 1,
        reason: 'target',
        totals: [510, 530],
        margin: 20,
        handsPlayed: 6,
      }),
      PLAYERS,
      getConfig(500, true),
    );

    expect(summary.headline).toBe('Bob & Dave win!');
    expect(summary.subline).toBe('Both teams reached 500. Won by 20 points after 6 hands.');
  });

  it('keeps an exact target tie continuing as a tie summary with no champion', () => {
    const summary = buildSpadesSummary(
      result({ totals: [500, 500], handsPlayed: 7 }),
      PLAYERS,
      getConfig(500, true),
    );

    expect(summary.winner).toBeNull();
    expect(summary.leaders).toEqual([0, 1]);
    expect(summary.hasChampion).toBe(false);
    expect(summary.headline).toBe("It's a tie!");
    expect(summary.subline).toBe('Game ended early after 7 hands with both teams level on 500.');
    expect(summary.rows.map((row) => row.emphasis)).toEqual([false, false]);
  });

  it('shows the points leader without inventing a winner when the game ends early', () => {
    const summary = buildSpadesSummary(
      result({ totals: [420, 365], handsPlayed: 3 }),
      PLAYERS,
      getConfig(500, true),
    );

    expect(summary.headline).toBe('Game ended early');
    expect(summary.winner).toBeNull();
    expect(summary.subline).toBe('Alice & Carol led by 55 points after 3 hands.');
    expect(summary.rows.map((row) => row.emphasis)).toEqual([true, false]);
  });

  it.each([300, 200] as const)('uses the selected %i target and floor', (target) => {
    const config = getConfig(target, true);
    const targetSummary = buildSpadesSummary(
      result({ winner: 0, reason: 'target', totals: [target, target - 10], margin: 10 }),
      PLAYERS,
      config,
    );
    const floorSummary = buildSpadesSummary(
      result({
        winner: 1,
        reason: 'floor',
        totals: [config.floor, config.floor + 20],
        margin: 20,
      }),
      PLAYERS,
      config,
    );

    expect(targetSummary.subline).toContain(`reached ${target}`);
    expect(floorSummary.subline).toContain(`fell to ${String(config.floor).replace('-', '−')}`);
  });

  it('summarises regular Nil and both Blind Nil outcomes per player', () => {
    const summary = buildSpadesSummary(
      result({
        nil: [
          { attempted: 4, made: 3, blindAttempted: 0, blindMade: 0 },
          { attempted: 0, made: 0, blindAttempted: 2, blindMade: 2 },
          { attempted: 0, made: 0, blindAttempted: 1, blindMade: 0 },
          { attempted: 0, made: 0, blindAttempted: 3, blindMade: 1 },
        ],
      }),
      PLAYERS,
      getConfig(500, true),
    );

    expect(summary.highlights.map((highlight) => highlight.text)).toEqual([
      'Nil made 3/4 — Alice',
      'Blind Nil made 2/2 — Bob',
      'Blind Nil failed 1/1 — Carol',
      'Blind Nil made 1/3 — Dave',
      'Blind Nil failed 2/3 — Dave',
    ]);
    expect(summary.highlights.map((highlight) => highlight.status)).toEqual([
      'mixed',
      'made',
      'failed',
      'mixed',
      'mixed',
    ]);
  });

  it('describes an entirely failed regular Nil attempt as a failure', () => {
    const summary = buildSpadesSummary(
      result({
        nil: [
          { attempted: 1, made: 0, blindAttempted: 0, blindMade: 0 },
          { attempted: 0, made: 0, blindAttempted: 0, blindMade: 0 },
          { attempted: 0, made: 0, blindAttempted: 0, blindMade: 0 },
          { attempted: 0, made: 0, blindAttempted: 0, blindMade: 0 },
        ],
      }),
      PLAYERS,
      getConfig(500, true),
    );

    expect(summary.highlights).toEqual([
      { key: 'nil-0', text: 'Nil failed 1/1 — Alice', status: 'failed' },
    ]);
  });

  it('omits highlights when nobody attempted Nil or Blind Nil', () => {
    const summary = buildSpadesSummary(result(), PLAYERS, getConfig(500, true));
    expect(summary.highlights).toEqual([]);
  });
});
