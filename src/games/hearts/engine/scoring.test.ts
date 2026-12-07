import {
  ERROR_HEARTS_COUNT,
  ERROR_HEARTS_RANGE,
  ERROR_QUEEN_RANGE,
  computeHandResults,
  computeResult,
  computeTotals,
  errorHeartsSum,
  getConfig,
  getOutcome,
  isGameOver,
  isMoon,
  scoreHand,
  validateHand,
} from './index';
import type {
  GameContext,
  HandInput,
  HandRecord,
  HeartsConfig,
  MoonRule,
  PlayerIndex,
  TargetScore,
} from './index';

const config = (moonRule: MoonRule = 'othersAdd'): HeartsConfig => getConfig(100, moonRule);

function input(hearts: [number, number, number, number], queen: PlayerIndex): HandInput {
  return { hearts, queen };
}

function ctx(
  firstDealer: PlayerIndex = 0,
  target: TargetScore = 100,
  moonRule: MoonRule = 'othersAdd',
): GameContext {
  return { firstDealer, config: getConfig(target, moonRule) };
}

/** Numbers the inputs 1..n like the store does. */
function records(...inputs: HandInput[]): HandRecord[] {
  return inputs.map((handInput, index) => ({
    id: `h${index + 1}`,
    number: index + 1,
    input: handInput,
  }));
}

describe('validateHand', () => {
  it('accepts a valid hand', () => {
    expect(validateHand(input([5, 4, 3, 1], 2), config())).toEqual([]);
    expect(validateHand(input([13, 0, 0, 0], 1), config())).toEqual([]);
  });

  it('rejects the wrong number of hearts entries', () => {
    const errors = validateHand({ hearts: [5, 4, 3] as never, queen: 0 }, config());
    expect(errors).toEqual([ERROR_HEARTS_COUNT]);
  });

  it('rejects out-of-range hearts values', () => {
    expect(validateHand(input([14, 0, 0, -1], 0), config())).toEqual([ERROR_HEARTS_RANGE]);
    expect(validateHand(input([1.5, 4, 3, 1], 0), config())).toEqual([ERROR_HEARTS_RANGE]);
    expect(validateHand(input([NaN, 4, 3, 1], 0), config())).toEqual([ERROR_HEARTS_RANGE]);
  });

  it('reports the current sum when hearts do not add to 13', () => {
    expect(validateHand(input([5, 4, 3, 0], 0), config())).toEqual([errorHeartsSum(12)]);
    expect(validateHand(input([5, 4, 3, 2], 0), config())).toEqual([errorHeartsSum(14)]);
  });

  it('rejects an out-of-range queen', () => {
    expect(validateHand(input([5, 4, 3, 1], 4 as never), config())).toEqual([ERROR_QUEEN_RANGE]);
    expect(validateHand(input([5, 4, 3, 1], 1.5 as never), config())).toEqual([ERROR_QUEEN_RANGE]);
  });

  it('collects every error at once', () => {
    expect(validateHand(input([14, 0, 0, -1], 9 as never), config())).toEqual([
      ERROR_HEARTS_RANGE,
      ERROR_QUEEN_RANGE,
    ]);
    expect(validateHand(input([5, 4, 3, 0], 9 as never), config())).toEqual([
      errorHeartsSum(12),
      ERROR_QUEEN_RANGE,
    ]);
    expect(validateHand({ hearts: [5, 4, 3] as never, queen: 9 as never }, config())).toEqual([
      ERROR_HEARTS_COUNT,
      ERROR_QUEEN_RANGE,
    ]);
  });
});

describe('isMoon', () => {
  it('detects the moon only when one player has all 13 hearts and the queen', () => {
    expect(isMoon(input([13, 0, 0, 0], 0))).toBe(0);
    expect(isMoon(input([13, 0, 0, 0], 1))).toBeNull();
    expect(isMoon(input([5, 4, 3, 1], 2))).toBeNull();
  });
});

describe('scoreHand', () => {
  it('scores a normal hand: hearts plus 13 for the queen holder', () => {
    // Hearts 5/4/3/1, queen on player 2 -> raw 5/4/16/1, sums to 26.
    const result = scoreHand(input([5, 4, 3, 1], 2), config());
    expect(result.raw).toEqual([5, 4, 16, 1]);
    expect(result.points).toEqual([5, 4, 16, 1]);
    expect(result.shooter).toBeNull();
  });

  it('scores a queen holder with 0 hearts', () => {
    const result = scoreHand(input([5, 4, 4, 0], 3), config());
    expect(result.raw).toEqual([5, 4, 4, 13]);
    expect(result.points).toEqual([5, 4, 4, 13]);
  });

  it('does not treat 13 hearts without the queen as a moon', () => {
    // Player 0 took all hearts but player 1 holds the queen: 13 to player 0, 13 to player 1.
    const result = scoreHand(input([13, 0, 0, 0], 1), config());
    expect(result.raw).toEqual([13, 13, 0, 0]);
    expect(result.points).toEqual([13, 13, 0, 0]);
    expect(result.shooter).toBeNull();
  });

  it('does not treat the queen holder with 12 hearts as a moon', () => {
    const result = scoreHand(input([0, 12, 1, 0], 1), config());
    expect(result.raw).toEqual([0, 25, 1, 0]);
    expect(result.points).toEqual([0, 25, 1, 0]);
    expect(result.shooter).toBeNull();
  });

  it('applies the othersAdd moon rule: shooter 0, everyone else +26', () => {
    const result = scoreHand(input([13, 0, 0, 0], 0), config('othersAdd'));
    expect(result.raw).toEqual([26, 0, 0, 0]);
    expect(result.points).toEqual([0, 26, 26, 26]);
    expect(result.shooter).toBe(0);
  });

  it('applies the shooterSubtracts moon rule: shooter -26, everyone else 0', () => {
    const result = scoreHand(input([13, 0, 0, 0], 0), config('shooterSubtracts'));
    expect(result.raw).toEqual([26, 0, 0, 0]);
    expect(result.points).toEqual([-26, 0, 0, 0]);
    expect(result.shooter).toBe(0);
  });

  it('applies the moon rule to whichever player shoots', () => {
    // Player 3 takes all 13 hearts and the queen.
    const hand = input([0, 0, 0, 13], 3);
    expect(scoreHand(hand, config('othersAdd')).points).toEqual([26, 26, 26, 0]);
    expect(scoreHand(hand, config('shooterSubtracts')).points).toEqual([0, 0, 0, -26]);
    expect(scoreHand(hand, config()).shooter).toBe(3);
  });

  it('returns independent raw and points arrays', () => {
    const result = scoreHand(input([5, 4, 3, 1], 2), config());
    expect(result.points).not.toBe(result.raw);
  });

  it('always totals 26 for non-moon hands', () => {
    // No case gives one player all 13 hearts, so none is a moon.
    const cases: [number, number, number, number][] = [
      [12, 1, 0, 0],
      [0, 12, 1, 0],
      [6, 3, 2, 2],
      [4, 4, 4, 1],
    ];
    for (const hearts of cases) {
      for (const queen of [0, 1, 2, 3] as PlayerIndex[]) {
        const result = scoreHand(input(hearts, queen), config());
        const total = result.points.reduce((a, b) => a + b, 0);
        expect(total).toBe(26);
      }
    }
  });
});

describe('computeHandResults', () => {
  it('returns an empty list for no hands', () => {
    expect(computeHandResults([], ctx())).toEqual([]);
  });

  it('rotates dealer and pass direction per hand', () => {
    const hands = records(...Array.from({ length: 5 }, () => input([5, 4, 3, 1], 2)));
    const results = computeHandResults(hands, ctx(0));
    expect(results.map((r) => r.dealer)).toEqual([0, 1, 2, 3, 0]);
    expect(results.map((r) => r.pass)).toEqual(['left', 'right', 'across', 'hold', 'left']);
    expect(results.map((r) => r.number)).toEqual([1, 2, 3, 4, 5]);
    expect(results.map((r) => r.id)).toEqual(['h1', 'h2', 'h3', 'h4', 'h5']);
    expect(computeHandResults(hands, ctx(2)).map((r) => r.dealer)).toEqual([2, 3, 0, 1, 2]);
  });

  it('keeps running totals, including a moon hand', () => {
    // Hand 2: player 3 takes all 13 hearts and the queen.
    const hands = records(input([5, 4, 3, 1], 2), input([0, 0, 0, 13], 3));
    const [first, second] = computeHandResults(hands, ctx());
    expect(first.queen).toBe(2);
    expect(first.raw).toEqual([5, 4, 16, 1]);
    expect(first.points).toEqual([5, 4, 16, 1]);
    expect(first.shooter).toBeNull();
    expect(first.totalsAfter).toEqual([5, 4, 16, 1]);
    expect(second.raw).toEqual([0, 0, 0, 26]);
    expect(second.queen).toBe(3);
    expect(second.points).toEqual([26, 26, 26, 0]);
    expect(second.shooter).toBe(3);
    expect(second.totalsAfter).toEqual([31, 30, 42, 1]);
  });

  it('applies the configured moon rule, so totals can go negative', () => {
    const hands = records(input([5, 4, 3, 1], 2), input([0, 0, 0, 13], 3));
    const [, second] = computeHandResults(hands, ctx(0, 100, 'shooterSubtracts'));
    expect(second.points).toEqual([0, 0, 0, -26]);
    expect(second.totalsAfter).toEqual([5, 4, 16, -25]);
  });
});

describe('computeTotals', () => {
  it('returns zeros for no hands', () => {
    expect(computeTotals([], ctx())).toEqual([0, 0, 0, 0]);
  });

  it('sums points across hands and matches the last running total', () => {
    const hands = records(input([5, 4, 3, 1], 2), input([4, 5, 3, 1], 2));
    expect(computeTotals(hands, ctx())).toEqual([9, 9, 32, 2]);
    expect(computeHandResults(hands, ctx()).at(-1)?.totalsAfter).toEqual([9, 9, 32, 2]);
  });
});

describe('getOutcome', () => {
  const target100 = getConfig(100);
  const over = (winner: PlayerIndex) => ({ over: true, winner });
  const notOver = { over: false, winner: null };

  it('is not over while nobody has reached the target', () => {
    expect(getOutcome([0, 0, 0, 0], target100)).toEqual(notOver);
    expect(getOutcome([99, 0, 50, 60], target100)).toEqual(notOver);
  });

  it('ends with the unique lowest once one player is over the target', () => {
    expect(getOutcome([101, 10, 5, 0], target100)).toEqual(over(3));
    expect(getOutcome([0, 120, 20, 30], target100)).toEqual(over(0));
  });

  it('ends when a player is exactly at the target', () => {
    expect(getOutcome([100, 50, 25, 0], target100)).toEqual(over(3));
  });

  it('names the lowest even when several players are over the target', () => {
    expect(getOutcome([105, 110, 20, 40], target100)).toEqual(over(2));
    expect(getOutcome([105, 110, 100, 130], target100)).toEqual(over(2));
  });

  it('keeps playing when the lowest total is tied and someone is over the target', () => {
    expect(getOutcome([100, 0, 0, 50], target100)).toEqual(notOver);
    expect(getOutcome([100, 0, 100, 0], target100)).toEqual(notOver);
  });

  it('is not over when the lowest is tied and nobody has reached the target', () => {
    expect(getOutcome([0, 0, 30, 30], target100)).toEqual(notOver);
  });

  it('handles negative totals under shooterSubtracts', () => {
    const subtract = getConfig(100, 'shooterSubtracts');
    expect(getOutcome([0, 0, -26, 0], subtract)).toEqual(notOver);
    expect(getOutcome([100, 0, -26, 5], subtract)).toEqual(over(2));
    expect(getOutcome([-26, 100, -26, 5], subtract)).toEqual(notOver);
  });

  it('ends when one moon pushes three players over at once (target 50)', () => {
    // Player 2 shoots the moon twice: everyone else gains 26 each time.
    const hands = records(input([0, 0, 13, 0], 2), input([0, 0, 13, 0], 2));
    const context = ctx(0, 50);
    expect(getOutcome(computeTotals(hands.slice(0, 1), context), context.config)).toEqual(notOver);
    const totals = computeTotals(hands, context);
    expect(totals).toEqual([52, 52, 0, 52]);
    expect(getOutcome(totals, context.config)).toEqual(over(2));
  });
});

describe('isGameOver', () => {
  it('reflects the outcome rule over real hands', () => {
    const moon = input([0, 0, 13, 0], 2); // player 2 shoots: 26/26/0/26
    expect(isGameOver([], ctx(0, 50))).toBe(false);
    expect(isGameOver(records(moon), ctx(0, 50))).toBe(false);
    expect(isGameOver(records(moon, moon), ctx(0, 50))).toBe(true); // 52/52/0/52
  });

  it('stays open while the lowest is tied, then ends once it is unique (target 50)', () => {
    const tied = records(input([13, 0, 0, 0], 0), input([0, 13, 0, 0], 1));
    // Moons by p0 then p1 -> 26/26/52/52: over target, but p0 and p1 tie for lowest.
    expect(computeTotals(tied, ctx(0, 50))).toEqual([26, 26, 52, 52]);
    expect(isGameOver(tied, ctx(0, 50))).toBe(false);

    // Hand 3: p1 takes 5 hearts and the queen (raw 0/18/4/4) -> 26/44/56/56; p0 uniquely lowest.
    const broken = records(
      input([13, 0, 0, 0], 0),
      input([0, 13, 0, 0], 1),
      input([0, 5, 4, 4], 1),
    );
    expect(isGameOver(broken, ctx(0, 50))).toBe(true);
  });
});

describe('computeResult', () => {
  const emptyStats = {
    moons: 0,
    queens: 0,
    heartsTaken: 0,
    cleanHands: 0,
    bestHand: null,
    worstHand: null,
  };

  it('handles an empty game', () => {
    expect(computeResult([], ctx())).toEqual({
      winner: null,
      ranking: [
        { player: 0, total: 0, rank: 1 },
        { player: 1, total: 0, rank: 1 },
        { player: 2, total: 0, rank: 1 },
        { player: 3, total: 0, rank: 1 },
      ],
      totals: [0, 0, 0, 0],
      margin: 0,
      handsPlayed: 0,
      stats: [emptyStats, emptyStats, emptyStats, emptyStats],
    });
  });

  it('reports no winner while in progress and gives tied players the same rank', () => {
    const result = computeResult(records(input([5, 4, 3, 1], 2), input([4, 5, 3, 1], 2)), ctx());
    expect(result.winner).toBeNull();
    expect(result.handsPlayed).toBe(2);
    expect(result.totals).toEqual([9, 9, 32, 2]);
    expect(result.ranking).toEqual([
      { player: 3, total: 2, rank: 1 },
      { player: 0, total: 9, rank: 2 },
      { player: 1, total: 9, rank: 2 },
      { player: 2, total: 32, rank: 4 },
    ]);
    expect(result.margin).toBe(0);
  });

  it('names the winner and margin once the game is decided (target 50)', () => {
    // Moon by p2 -> 26/26/0/26; then raw 18/4/3/1 -> 44/30/3/27; then raw 17/4/4/1 -> 61/34/7/28.
    const hands = records(input([0, 0, 13, 0], 2), input([5, 4, 3, 1], 0), input([4, 4, 4, 1], 0));
    const result = computeResult(hands, ctx(0, 50));
    expect(result.totals).toEqual([61, 34, 7, 28]);
    expect(result.winner).toBe(2);
    expect(result.ranking).toEqual([
      { player: 2, total: 7, rank: 1 },
      { player: 3, total: 28, rank: 2 },
      { player: 1, total: 34, rank: 3 },
      { player: 0, total: 61, rank: 4 },
    ]);
    expect(result.margin).toBe(21);
    expect(result.handsPlayed).toBe(3);
  });

  it('has no winner for an early finish with a tied leader', () => {
    // Moons by p0 then p1 -> 26/26/52/52: over target but p0 and p1 tie for lowest.
    const hands = records(input([13, 0, 0, 0], 0), input([0, 13, 0, 0], 1));
    const result = computeResult(hands, ctx(0, 50));
    expect(result.winner).toBeNull();
    expect(result.margin).toBe(0);
    expect(result.ranking).toEqual([
      { player: 0, total: 26, rank: 1 },
      { player: 1, total: 26, rank: 1 },
      { player: 2, total: 52, rank: 3 },
      { player: 3, total: 52, rank: 3 },
    ]);
  });

  describe('stats', () => {
    // Per-hand raw: 13/0/0/0 (+13 on p0), 0/13/0/0 (+13 on p1), 4/4/4/14, 0/0/19/7.
    const hands = records(
      input([13, 0, 0, 0], 0), // p0 shoots the moon
      input([0, 13, 0, 0], 1), // p1 shoots the moon
      input([4, 4, 4, 1], 3),
      input([0, 0, 6, 7], 2),
    );

    it('counts moons, queens, hearts and hand extremes under "Others +26"', () => {
      // Points: 0/26/26/26, 26/0/26/26, 4/4/4/14, 0/0/19/7.
      const result = computeResult(hands, ctx(0, 150, 'othersAdd'));
      expect(result.totals).toEqual([30, 30, 75, 73]);
      expect(result.winner).toBeNull();
      expect(result.stats.map((s) => s.moons)).toEqual([1, 1, 0, 0]);
      expect(result.stats.map((s) => s.queens)).toEqual([1, 1, 1, 1]);
      expect(result.stats.map((s) => s.heartsTaken)).toEqual([17, 17, 10, 8]);
      expect(result.stats.map((s) => s.cleanHands)).toEqual([2, 2, 0, 0]);
      expect(result.stats.map((s) => s.bestHand)).toEqual([0, 0, 4, 7]);
      // A moon victim's 26 is every player's worst hand here.
      expect(result.stats.map((s) => s.worstHand)).toEqual([26, 26, 26, 26]);
    });

    it('counts a negative moon score as clean and as the best hand under "Shooter −26"', () => {
      // Points: -26/0/0/0, 0/-26/0/0, 4/4/4/14, 0/0/19/7.
      const result = computeResult(hands, ctx(0, 150, 'shooterSubtracts'));
      expect(result.stats.map((s) => s.moons)).toEqual([1, 1, 0, 0]);
      expect(result.stats.map((s) => s.cleanHands)).toEqual([3, 3, 2, 2]);
      expect(result.stats.map((s) => s.bestHand)).toEqual([-26, -26, 0, 0]);
      expect(result.stats.map((s) => s.worstHand)).toEqual([4, 4, 19, 14]);
    });
  });
});
