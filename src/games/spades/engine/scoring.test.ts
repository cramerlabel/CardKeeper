import { getConfig, scoreHand } from './index';
import type { HandInput, PlayerHand, SpadesConfig, TeamHandScore } from './index';

const config = getConfig(500, true);

function player(kind: PlayerHand['kind'], bid: number, tricks: number): PlayerHand {
  return { kind, bid, tricks };
}

function team0(input: HandInput, customConfig: SpadesConfig = config): TeamHandScore {
  return scoreHand(input, customConfig)[0];
}

describe('scoreHand contracts', () => {
  it('scores a contract made exactly: each point in the bid is worth 10', () => {
    const score = team0([
      player('bid', 3, 3),
      player('bid', 3, 3),
      player('bid', 4, 4),
      player('bid', 3, 3),
    ]);

    expect(score).toEqual({
      team: 0,
      contractBid: 7,
      contractTricks: 7,
      madeContract: true,
      bidPoints: 70,
      bagsAdded: 0,
      bagPoints: 0,
      nilPoints: 0,
      points: 70,
    });
  });

  it('scores made contract overtricks as bags', () => {
    const score = team0([
      player('bid', 2, 3),
      player('bid', 3, 3),
      player('bid', 3, 4),
      player('bid', 3, 3),
    ]);
    expect(score).toMatchObject({ bidPoints: 50, bagsAdded: 2, bagPoints: 2, points: 52 });
  });

  it('deducts 10 per bid and awards no bags when a contract is missed', () => {
    const score = team0([
      player('bid', 3, 2),
      player('bid', 4, 4),
      player('bid', 4, 3),
      player('bid', 4, 4),
    ]);
    expect(score).toMatchObject({
      contractBid: 7,
      contractTricks: 5,
      madeContract: false,
      bidPoints: -70,
      bagsAdded: 0,
      points: -70,
    });
  });

  it('supports the minimum bid of 1', () => {
    const score = team0([
      player('bid', 1, 1),
      player('bid', 12, 12),
      player('nil', 0, 0),
      player('nil', 0, 0),
    ]);
    expect(score).toMatchObject({ contractBid: 1, bidPoints: 10, points: 110 });
  });

  it('supports the maximum bid of 13', () => {
    const score = team0([
      player('bid', 13, 13),
      player('nil', 0, 0),
      player('nil', 0, 0),
      player('nil', 0, 0),
    ]);
    expect(score).toMatchObject({
      contractBid: 13,
      contractTricks: 13,
      bidPoints: 130,
      bagsAdded: 0,
      points: 230,
    });
  });

  it('scores a team that takes zero total tricks as a missed contract', () => {
    const score = team0([
      player('bid', 3, 0),
      player('bid', 6, 6),
      player('bid', 4, 0),
      player('bid', 7, 7),
    ]);
    expect(score).toMatchObject({
      contractTricks: 0,
      madeContract: false,
      bidPoints: -70,
      bagsAdded: 0,
      points: -70,
    });
  });
});

describe('scoreHand nil bids', () => {
  it('awards +100 for a Nil made alongside a successful partner contract', () => {
    const score = team0([
      player('nil', 0, 0),
      player('bid', 5, 5),
      player('bid', 8, 8),
      player('nil', 0, 0),
    ]);
    expect(score).toMatchObject({ bidPoints: 80, nilPoints: 100, points: 180 });
  });

  it('deducts -100 for a failed Nil and counts its tricks as bags', () => {
    const score = team0([
      player('nil', 0, 2),
      player('bid', 3, 3),
      player('bid', 5, 5),
      player('bid', 3, 3),
    ]);
    expect(score).toMatchObject({
      contractBid: 5,
      contractTricks: 5,
      bidPoints: 50,
      bagsAdded: 2,
      nilPoints: -100,
      points: -48,
    });
  });

  it('awards +200 for Blind Nil made', () => {
    const score = team0([
      player('blindNil', 0, 0),
      player('bid', 5, 5),
      player('bid', 8, 8),
      player('nil', 0, 0),
    ]);
    expect(score).toMatchObject({ bidPoints: 80, nilPoints: 200, points: 280 });
  });

  it('deducts -200 for Blind Nil failed and keeps those tricks out of the contract', () => {
    const score = team0([
      player('blindNil', 0, 2),
      player('bid', 3, 3),
      player('bid', 5, 5),
      player('bid', 3, 3),
    ]);
    expect(score).toMatchObject({
      contractBid: 5,
      contractTricks: 5,
      bagsAdded: 2,
      nilPoints: -200,
      points: -148,
    });
  });

  it('penalizes the partner contract separately when a Nil bidder takes bags', () => {
    const score = team0([
      player('nil', 0, 2),
      player('bid', 3, 3),
      player('bid', 7, 5),
      player('bid', 3, 3),
    ]);
    expect(score).toMatchObject({
      contractBid: 7,
      contractTricks: 5,
      madeContract: false,
      bidPoints: -70,
      bagsAdded: 2,
      nilPoints: -100,
      points: -168,
    });
  });

  it('does not let Nil tricks satisfy a partner bid made exactly', () => {
    const score = team0([
      player('nil', 0, 2),
      player('bid', 3, 3),
      player('bid', 5, 5),
      player('bid', 3, 3),
    ]);
    expect(score).toMatchObject({
      contractBid: 5,
      contractTricks: 5,
      madeContract: true,
      bidPoints: 50,
      bagsAdded: 2,
      points: -48,
    });
  });

  it.each([
    {
      name: 'both made',
      teamPlayers: [player('nil', 0, 0), player('nil', 0, 0)],
      opponentPlayers: [player('bid', 13, 13), player('nil', 0, 0)],
      nilPoints: 200,
      points: 200,
      bagsAdded: 0,
    },
    {
      name: 'one failed',
      teamPlayers: [player('nil', 0, 1), player('nil', 0, 0)],
      opponentPlayers: [player('bid', 12, 12), player('nil', 0, 0)],
      nilPoints: 0,
      points: 1,
      bagsAdded: 1,
    },
    {
      name: 'both failed',
      teamPlayers: [player('nil', 0, 6), player('nil', 0, 1)],
      opponentPlayers: [player('bid', 6, 6), player('nil', 0, 0)],
      nilPoints: -200,
      points: -193,
      bagsAdded: 7,
    },
  ])(
    'scores a both-Nil team when $name',
    ({ teamPlayers, opponentPlayers, nilPoints, points, bagsAdded }) => {
      const score = team0([teamPlayers[0], opponentPlayers[0], teamPlayers[1], opponentPlayers[1]]);
      expect(score).toEqual({
        team: 0,
        contractBid: 0,
        contractTricks: 0,
        madeContract: true,
        bidPoints: 0,
        bagsAdded,
        bagPoints: bagsAdded,
        nilPoints,
        points,
      });
    },
  );
});

describe('scoreHand configuration', () => {
  const nilTricksHand: HandInput = [
    player('nil', 0, 2),
    player('bid', 3, 3),
    player('bid', 5, 5),
    player('bid', 3, 3),
  ];

  it('uses the configured value for each bag point', () => {
    const score = team0(nilTricksHand, { ...config, bagPoint: 5 });
    expect(score).toMatchObject({ bagsAdded: 2, bagPoints: 10, points: -40 });
  });

  it('can exclude Nil bidder tricks from the bag count', () => {
    const score = team0(nilTricksHand, { ...config, nilTricksCountAsBags: false });
    expect(score).toMatchObject({ bagsAdded: 0, bagPoints: 0, points: -50 });
  });
});

describe('scoreHand teams', () => {
  it('returns team 0 and team 1 scores in a stable tuple', () => {
    const scores = scoreHand(
      [player('bid', 3, 3), player('bid', 2, 2), player('bid', 4, 4), player('bid', 4, 4)],
      config,
    );
    expect(scores.map(({ team }) => team)).toEqual([0, 1]);
    expect(scores.map(({ points }) => points)).toEqual([70, 60]);
  });
});
