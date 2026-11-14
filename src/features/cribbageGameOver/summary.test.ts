import {
  SHORT_CONFIG,
  STANDARD_CONFIG,
  computeResult,
  type CribbageConfig,
  type GameContext,
  type PlayerCount,
  type PlayerIndex,
  type ScoreEvent,
} from '@/games/cribbage/engine';

import { buildCribbageSummary, type CribbageSummary } from './summary';

const NAMES = ['Alice', 'Bob', 'Cy'];

/** Builds events for the given final totals; the winner (if any) scores last so nobody else passes the target. */
function summarize(
  totals: number[],
  {
    winner,
    config = STANDARD_CONFIG,
    deals = 6,
  }: { winner?: PlayerIndex; config?: CribbageConfig; deals?: number },
): CribbageSummary {
  const ctx: GameContext = {
    playerCount: totals.length as PlayerCount,
    firstDealer: 0,
    config,
  };
  const events: ScoreEvent[] = [];
  const order = totals
    .map((_, i) => i as PlayerIndex)
    .sort((a, b) => Number(a === winner) - Number(b === winner));
  for (const player of order) {
    let left = totals[player];
    while (left > 0) {
      const points = Math.min(left, 29);
      events.push({
        id: `e${events.length + 1}`,
        number: events.length + 1,
        player,
        kind: 'other',
        points,
        deal: 1,
      });
      left -= points;
    }
  }
  const players = NAMES.slice(0, totals.length);
  return buildCribbageSummary(computeResult(events, ctx), players, config.target as 121 | 61, {
    eventCount: events.length,
    deals,
  });
}

const row = (s: CribbageSummary, name: string) => s.rows.find((r) => r.name === name)!;

describe('buildCribbageSummary', () => {
  it('summarises a normal win', () => {
    const s = summarize([121, 100], { winner: 0, deals: 8 });
    expect(s.headline).toBe('Alice wins!');
    expect(s.subline).toBe('Won by 21 points over Bob after 8 deals (9 scores).');
    expect(s.winner).toBe(0);
    expect(s.leaders).toEqual([0]);
    expect(s.hasChampion).toBe(true);
    expect(s.skunkNotes).toEqual([]);
    expect(s.rows.map((r) => [r.name, r.points, r.place])).toEqual([
      ['Alice', 121, 1],
      ['Bob', 100, 2],
    ]);
    expect(row(s, 'Alice')).toMatchObject({ winner: true, emphasis: true, skunkLabel: null });
    expect(row(s, 'Bob')).toMatchObject({
      winner: false,
      emphasis: false,
      skunk: 'none',
      skunkLabel: null,
    });
  });

  it('puts the winner first even when listed second', () => {
    const s = summarize([95, 121], { winner: 1 });
    expect(s.headline).toBe('Bob wins!');
    expect(s.rows.map((r) => r.name)).toEqual(['Bob', 'Alice']);
  });

  it('uses singular words for one point and one deal', () => {
    const s = summarize([120, 121], { winner: 1, deals: 1 });
    expect(s.subline).toBe('Won by 1 point over Alice after 1 deal (10 scores).');
  });

  it('flags a skunk below 91 and not at 91', () => {
    const skunked = summarize([121, 90], { winner: 0 });
    expect(row(skunked, 'Bob')).toMatchObject({ skunk: 'skunk', skunkLabel: 'Skunked!' });
    expect(skunked.skunkNotes).toEqual(['Bob was skunked, finishing below 91.']);

    const safe = summarize([121, 91], { winner: 0 });
    expect(row(safe, 'Bob')).toMatchObject({ skunk: 'none', skunkLabel: null });
    expect(safe.skunkNotes).toEqual([]);
  });

  it('flags a double skunk below 61', () => {
    const s = summarize([121, 40], { winner: 0 });
    expect(row(s, 'Bob')).toMatchObject({ skunk: 'doubleSkunk', skunkLabel: 'Double skunk!' });
    expect(s.skunkNotes).toEqual(['Bob was double skunked, finishing below 61.']);
    expect(row(s, 'Alice').skunkLabel).toBeNull();
    expect(s.headline).toBe('Alice wins!');
  });

  it('uses the 31 skunk line and no double skunk in a 61 game', () => {
    const skunk = summarize([61, 30], { winner: 0, config: SHORT_CONFIG });
    expect(row(skunk, 'Bob').skunkLabel).toBe('Skunked!');
    expect(skunk.skunkNotes).toEqual(['Bob was skunked, finishing below 31.']);

    const nearly = summarize([61, 31], { winner: 0, config: SHORT_CONFIG });
    expect(row(nearly, 'Bob').skunkLabel).toBeNull();

    const zero = summarize([61, 5], { winner: 0, config: SHORT_CONFIG });
    expect(row(zero, 'Bob').skunk).toBe('skunk');
  });

  it('evaluates each loser separately in a 3-player game', () => {
    const s = summarize([121, 80, 50], { winner: 0 });
    expect(s.headline).toBe('Alice wins!');
    expect(s.subline).toBe('Won by 41 points over Bob after 6 deals (10 scores).');
    expect(row(s, 'Bob')).toMatchObject({ skunk: 'skunk', place: 2 });
    expect(row(s, 'Cy')).toMatchObject({ skunk: 'doubleSkunk', place: 3 });
    expect(s.rows.map((r) => r.name)).toEqual(['Alice', 'Bob', 'Cy']);
    expect(s.skunkNotes).toEqual([
      'Bob was skunked, finishing below 91.',
      'Cy was double skunked, finishing below 61.',
    ]);
  });

  it('only skunks the trailing player in a 3-player game', () => {
    const s = summarize([100, 121, 70], { winner: 1 });
    expect(row(s, 'Alice').skunk).toBe('none');
    expect(row(s, 'Cy').skunk).toBe('skunk');
    expect(s.skunkNotes).toEqual(['Cy was skunked, finishing below 91.']);
    expect(s.rows.map((r) => r.name)).toEqual(['Bob', 'Alice', 'Cy']);
  });

  it('names the best opponent as the runner-up in a 3-player game', () => {
    const s = summarize([40, 121, 85], { winner: 1 });
    expect(s.subline).toBe('Won by 36 points over Cy after 6 deals (10 scores).');
  });

  it('has no winner and no skunk when ended early', () => {
    const s = summarize([87, 30], {});
    expect(s.winner).toBeNull();
    expect(s.leaders).toEqual([0]);
    expect(s.hasChampion).toBe(true);
    expect(s.headline).toBe('Game ended early');
    expect(s.subline).toBe(
      'Alice leads by 57 points when the game ended in deal 6. Nobody reached 121, so no skunk applies.',
    );
    expect(s.skunkNotes).toEqual([]);
    expect(s.rows.map((r) => [r.name, r.winner, r.emphasis, r.skunk])).toEqual([
      ['Alice', false, true, 'none'],
      ['Bob', false, false, 'none'],
    ]);
  });

  it('names the deal in progress instead of claiming it was completed when ended early', () => {
    expect(summarize([12, 5], { deals: 1 }).subline).toContain('when the game ended in deal 1.');
    expect(summarize([8, 8], { deals: 1 }).subline).toContain('Game ended early in deal 1 with');
  });

  it('does not skunk a trailing player when a 61 game ends early', () => {
    const s = summarize([50, 5], { config: SHORT_CONFIG });
    expect(s.headline).toBe('Game ended early');
    expect(s.subline).toContain('Nobody reached 61');
    expect(row(s, 'Bob').skunkLabel).toBeNull();
  });

  it('compares the leader with the best of the others in a 3-player early finish', () => {
    const s = summarize([30, 70, 65], {});
    expect(s.headline).toBe('Game ended early');
    expect(s.subline).toMatch(/^Bob leads by 5 points/);
    expect(s.rows.map((r) => r.name)).toEqual(['Bob', 'Cy', 'Alice']);
  });

  it('reports a tie when the game ends early on level points', () => {
    const s = summarize([60, 60], {});
    expect(s.winner).toBeNull();
    expect(s.leaders).toEqual([0, 1]);
    expect(s.hasChampion).toBe(false);
    expect(s.headline).toBe("It's a tie!");
    expect(s.subline).toBe(
      'Game ended early in deal 6 with Alice and Bob level on 60. Nobody reached 121, so no skunk applies.',
    );
    expect(s.rows.map((r) => [r.name, r.place, r.emphasis])).toEqual([
      ['Alice', 1, true],
      ['Bob', 1, true],
    ]);
  });

  it('shares the lead between two of three players', () => {
    const s = summarize([50, 20, 50], {});
    expect(s.leaders).toEqual([0, 2]);
    expect(s.hasChampion).toBe(false);
    expect(s.subline).toContain('Alice and Cy level on 50');
    expect(s.rows.map((r) => [r.name, r.place])).toEqual([
      ['Alice', 1],
      ['Cy', 1],
      ['Bob', 3],
    ]);
  });

  it('lists three names in a three-way tie', () => {
    const s = summarize([30, 30, 30], {});
    expect(s.subline).toContain('Alice, Bob and Cy level on 30');
  });
});
