import {
  computeResult,
  createHandRecord,
  getConfig,
  type HandInput,
  type HandRecord,
  type MoonRule,
  type TargetScore,
} from '@/games/hearts/engine';

import { buildHeartsSummary } from './summary';

const PLAYERS = ['Alice', 'Bob', 'Carol', 'Dee'] as const;

function hand(
  number: number,
  hearts: [number, number, number, number],
  queen: 0 | 1 | 2 | 3,
  moonRule: MoonRule = 'othersAdd',
): HandRecord {
  return createHandRecord(
    `hand-${number}`,
    number,
    { hearts, queen } satisfies HandInput,
    getConfig(50, moonRule),
  );
}

function summary(hands: HandRecord[], target: TargetScore = 50, moonRule: MoonRule = 'othersAdd') {
  const config = getConfig(target, moonRule);
  return buildHeartsSummary(computeResult(hands, { firstDealer: 0, config }), PLAYERS, config);
}

describe('buildHeartsSummary', () => {
  it('celebrates a normal winner with the player who crossed the target and the margin', () => {
    const hands = [hand(1, [2, 7, 3, 1], 1), hand(2, [2, 7, 3, 1], 1)];
    const decided = [...hands, hand(3, [2, 7, 3, 1], 1)];
    const built = summary(decided);

    expect(built.headline).toBe('Dee wins!');
    expect(built.hasChampion).toBe(true);
    expect(built.subline).toBe(
      'Bob reached 50 — lowest score wins. Dee won by 3 points after 3 hands.',
    );
    expect(built.rows.map((row) => [row.rank, row.name, row.total])).toEqual([
      [1, 'Dee', 3],
      [2, 'Alice', 6],
      [3, 'Carol', 9],
      [4, 'Bob', 60],
    ]);
    expect(built.rows.map((row) => row.emphasis)).toEqual([true, false, false, false]);
  });

  it('reports a winner who did not reach the target', () => {
    const built = summary(
      Array.from({ length: 3 }, (_, index) => hand(index + 1, [2, 7, 3, 1], 1)),
    );

    expect(built.winner).toBe(3);
    expect(built.rows[0]).toMatchObject({ name: 'Dee', total: 3, winner: true });
    expect(built.subline).toContain('Bob reached 50');
  });

  it('supports the shooterSubtracts rule and a negative winning total', () => {
    const moon = hand(1, [13, 0, 0, 0], 0, 'shooterSubtracts');
    const regular = [
      hand(2, [1, 12, 0, 0], 1, 'shooterSubtracts'),
      hand(3, [1, 12, 0, 0], 1, 'shooterSubtracts'),
      hand(4, [1, 12, 0, 0], 1, 'shooterSubtracts'),
    ];
    const built = summary([moon, ...regular], 50, 'shooterSubtracts');

    expect(built.headline).toBe('Alice wins!');
    expect(built.rows[0]).toMatchObject({ name: 'Alice', total: -23, emphasis: true });
    expect(built.highlights).toContainEqual({
      key: 'moons',
      label: 'Moons shot',
      detail: 'Alice',
    });
  });

  it('includes the moon highlight when a moon ends the game', () => {
    const built = summary([hand(1, [13, 0, 0, 0], 0), hand(2, [13, 0, 0, 0], 0)]);

    expect(built.headline).toBe('Alice wins!');
    expect(built.subline).toContain('Bob, Carol, and Dee reached 50');
    expect(built.highlights).toContainEqual({
      key: 'moons',
      label: 'Moons shot',
      detail: 'Alice (2 times)',
    });
  });

  it('shows a unique lowest-score leader when the game ends early', () => {
    const built = summary([hand(1, [2, 7, 3, 1], 1)], 100);

    expect(built.headline).toBe('Game ended early');
    expect(built.winner).toBeNull();
    expect(built.hasChampion).toBe(false);
    expect(built.leaders).toEqual([3]);
    expect(built.subline).toBe('After 1 hand, Dee led by 1 point at 1. Lowest score wins.');
    expect(built.rows.find((row) => row.name === 'Dee')).toMatchObject({
      rank: 1,
      emphasis: false,
      cleanHands: 0,
    });
  });

  it('shows every tied leader when the game ends early', () => {
    const built = summary([hand(1, [3, 3, 3, 4], 3)], 100);

    expect(built.headline).toBe('Alice, Bob, and Carol are tied');
    expect(built.hasChampion).toBe(false);
    expect(built.leaders).toEqual([0, 1, 2]);
    expect(built.rows.slice(0, 3).map((row) => row.rank)).toEqual([1, 1, 1]);
    expect(built.subline).toContain(
      'Game ended early after 1 hand with Alice, Bob, and Carol level at 3',
    );
  });

  it.each([
    [50, 3],
    [150, 8],
  ] as const)('uses the %i target when the target-crossing hand is reached', (target, count) => {
    const hands = Array.from({ length: count }, (_, index) => hand(index + 1, [2, 7, 3, 1], 1));
    expect(summary(hands, target).subline).toContain(`Bob reached ${target}`);
  });

  it('omits the moon section when nobody shot the moon and includes other hand highlights', () => {
    const built = summary([hand(1, [2, 7, 3, 1], 1)], 100);

    expect(built.highlights.map((item) => item.key)).toEqual(['queens', 'bestHand', 'worstHand']);
    expect(built.highlights.find((item) => item.key === 'bestHand')?.detail).toBe('Dee: 1 point');
    expect(built.highlights.find((item) => item.key === 'worstHand')?.detail).toBe(
      'Bob: 20 points',
    );
  });
});
