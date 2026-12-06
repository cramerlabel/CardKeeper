import { PASS_LABELS, dealerOf, nextPlayer, passDirectionOf } from './index';
import type { PassDirection, PlayerIndex } from './index';

describe('dealerOf', () => {
  it('rotates clockwise from the first dealer', () => {
    expect(dealerOf(1, 0)).toBe(0);
    expect(dealerOf(2, 0)).toBe(1);
    expect(dealerOf(3, 0)).toBe(2);
    expect(dealerOf(4, 0)).toBe(3);
  });

  it('wraps around after 4 hands', () => {
    expect(dealerOf(5, 0)).toBe(0);
    expect(dealerOf(8, 0)).toBe(3);
    expect(dealerOf(9, 0)).toBe(0);
  });

  it('works for every first dealer', () => {
    for (const first of [0, 1, 2, 3] as PlayerIndex[]) {
      expect(dealerOf(1, first)).toBe(first);
      expect(dealerOf(2, first)).toBe(((first + 1) % 4) as PlayerIndex);
      expect(dealerOf(6, first)).toBe(((first + 1) % 4) as PlayerIndex);
    }
  });
});

describe('nextPlayer', () => {
  it('advances clockwise and wraps', () => {
    expect(nextPlayer(0)).toBe(1);
    expect(nextPlayer(1)).toBe(2);
    expect(nextPlayer(2)).toBe(3);
    expect(nextPlayer(3)).toBe(0);
  });
});

describe('passDirectionOf', () => {
  it('cycles left, right, across, hold', () => {
    const expected: PassDirection[] = ['left', 'right', 'across', 'hold'];
    for (let hand = 1; hand <= 9; hand++) {
      expect(passDirectionOf(hand)).toBe(expected[(hand - 1) % 4]);
    }
  });

  it('repeats the cycle from hand 5', () => {
    expect(passDirectionOf(5)).toBe('left');
    expect(passDirectionOf(8)).toBe('hold');
    expect(passDirectionOf(9)).toBe('left');
  });
});

describe('PASS_LABELS', () => {
  it('labels every direction', () => {
    expect(PASS_LABELS).toEqual({
      left: 'Pass left',
      right: 'Pass right',
      across: 'Pass across',
      hold: 'No pass',
    });
  });
});
