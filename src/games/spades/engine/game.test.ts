import {
  ERROR_BID_KIND,
  ERROR_BID_RANGE,
  ERROR_BLIND_NIL_DISABLED,
  ERROR_HAND_LENGTH,
  ERROR_NIL_BID,
  ERROR_TRICKS_RANGE,
  ERROR_TRICKS_SUM_PREFIX,
  InvalidHandError,
  getConfig,
  scoreHand,
  validateHand,
} from './index';
import type { HandInput, PlayerHand, SpadesConfig } from './index';

const config = getConfig(500, true);
const valid: HandInput = [
  { kind: 'bid', bid: 3, tricks: 3 },
  { kind: 'bid', bid: 3, tricks: 3 },
  { kind: 'bid', bid: 4, tricks: 4 },
  { kind: 'bid', bid: 3, tricks: 3 },
];

function replace(index: number, changes: Partial<PlayerHand>, input: HandInput = valid): HandInput {
  const entries = input.map((entry) => ({ ...entry })) as unknown as [
    PlayerHand,
    PlayerHand,
    PlayerHand,
    PlayerHand,
  ];
  entries[index as 0 | 1 | 2 | 3] = { ...entries[index as 0 | 1 | 2 | 3], ...changes };
  return entries;
}

describe('validateHand', () => {
  it('accepts a valid hand', () => {
    expect(validateHand(valid, config)).toEqual([]);
  });

  it('requires exactly four player entries', () => {
    expect(validateHand(valid.slice(0, 3) as unknown as HandInput, config)).toContain(
      ERROR_HAND_LENGTH,
    );
    expect(validateHand([...valid, valid[0]] as unknown as HandInput, config)).toContain(
      ERROR_HAND_LENGTH,
    );
  });

  it.each(['', 'trump', 'Bid'])('rejects unknown bid kind %p', (kind) => {
    expect(validateHand(replace(0, { kind: kind as PlayerHand['kind'] }), config)).toContain(
      ERROR_BID_KIND,
    );
  });

  it.each([0, -1, 14, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects numeric bid %p',
    (bid) => {
      expect(validateHand(replace(0, { bid }), config)).toContain(ERROR_BID_RANGE);
    },
  );

  it.each([
    ['nil', 1],
    ['nil', -1],
    ['blindNil', 2],
    ['blindNil', 0.5],
  ] as const)('requires %s bid to be zero, not %p', (kind, bid) => {
    expect(validateHand(replace(0, { kind, bid }), config)).toContain(ERROR_NIL_BID);
  });

  it('rejects Blind Nil when it is disabled', () => {
    const hand = replace(0, { kind: 'blindNil', bid: 0 });
    expect(validateHand(hand, getConfig(500, false))).toContain(ERROR_BLIND_NIL_DISABLED);
  });

  it.each([-1, 14, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects invalid tricks %p',
    (tricks) => {
      expect(validateHand(replace(0, { tricks }), config)).toContain(ERROR_TRICKS_RANGE);
    },
  );

  it.each([
    [12, 2],
    [14, 4],
  ])('reports a tricks sum of %i with the current total', (sum, lastTricks) => {
    const hand = replace(3, { tricks: lastTricks });
    expect(validateHand(hand, config)).toContain(`${ERROR_TRICKS_SUM_PREFIX}${sum}.`);
  });

  it('collects every independent validation error', () => {
    const hand = [
      { kind: 'unknown', bid: 0, tricks: 14 },
      { kind: 'bid', bid: 0, tricks: -1 },
      { kind: 'blindNil', bid: 1, tricks: 6 },
      { kind: 'nil', bid: 2, tricks: 8 },
    ] as unknown as HandInput;

    expect(validateHand(hand, getConfig(500, false))).toEqual([
      ERROR_BID_KIND,
      ERROR_TRICKS_RANGE,
      ERROR_BID_RANGE,
      ERROR_TRICKS_RANGE,
      ERROR_NIL_BID,
      ERROR_BLIND_NIL_DISABLED,
      ERROR_NIL_BID,
      `${ERROR_TRICKS_SUM_PREFIX}27.`,
    ]);
  });
});

describe('InvalidHandError', () => {
  it('carries all messages and throws from scoreHand', () => {
    const hand = replace(0, { bid: 0 });
    try {
      scoreHand(hand, config);
      throw new Error('expected scoreHand to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(InvalidHandError);
      expect((error as InvalidHandError).errors).toEqual([ERROR_BID_RANGE]);
      expect((error as InvalidHandError).message).toContain(ERROR_BID_RANGE);
    }
  });
});

describe('custom validation config', () => {
  it('uses the passed scoring config instead of a global setting', () => {
    const custom: SpadesConfig = { ...config, blindNilEnabled: false };
    expect(validateHand(replace(0, { kind: 'blindNil', bid: 0 }), custom)).toEqual([
      ERROR_BLIND_NIL_DISABLED,
    ]);
  });
});
