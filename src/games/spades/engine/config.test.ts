import {
  BID_KIND_LABELS,
  MAX_BID,
  PLAYER_COUNT,
  TARGET_OPTIONS,
  TRICKS_PER_HAND,
  getConfig,
} from './index';

describe('Spades config', () => {
  it.each([
    [500, -200],
    [300, -150],
    [200, -100],
  ] as const)('builds the %i-point config with floor %i', (target, floor) => {
    expect(getConfig(target, true)).toEqual({
      target,
      floor,
      blindNilEnabled: true,
      pointsPerBid: 10,
      bagPoint: 1,
      bagLimit: 10,
      bagPenalty: 100,
      nilBonus: 100,
      blindNilBonus: 200,
      nilTricksCountAsBags: true,
    });
  });

  it('reflects whether Blind Nil is enabled', () => {
    expect(getConfig(500, false).blindNilEnabled).toBe(false);
  });

  it('exposes the game boundaries and UI metadata', () => {
    expect({ TRICKS_PER_HAND, MAX_BID, PLAYER_COUNT }).toEqual({
      TRICKS_PER_HAND: 13,
      MAX_BID: 13,
      PLAYER_COUNT: 4,
    });
    expect(TARGET_OPTIONS.map(({ value }) => value)).toEqual([500, 300, 200]);
    expect(TARGET_OPTIONS.every(({ label, floorCaption }) => label && floorCaption)).toBe(true);
    expect(BID_KIND_LABELS).toEqual({ bid: 'Bid', nil: 'Nil', blindNil: 'Blind Nil' });
  });
});
