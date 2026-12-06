import {
  ERROR_HEARTS_COUNT,
  ERROR_HEARTS_RANGE,
  ERROR_QUEEN_RANGE,
  errorHeartsSum,
  getConfig,
  isMoon,
  scoreHand,
  validateHand,
} from './index';
import type { HandInput, HeartsConfig, MoonRule, PlayerIndex } from './index';

const config = (moonRule: MoonRule = 'othersAdd'): HeartsConfig => getConfig(100, moonRule);

function input(hearts: [number, number, number, number], queen: PlayerIndex): HandInput {
  return { hearts, queen };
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
