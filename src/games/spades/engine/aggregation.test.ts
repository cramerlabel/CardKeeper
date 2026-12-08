import {
  InvalidHandError,
  computeBags,
  computeHandResults,
  computeResult,
  computeTotals,
  createHandRecord,
  getConfig,
  getOutcome,
  isGameOver,
  rebuildHands,
} from './index';
import type { GameContext, HandInput, HandRecord, PlayerHand, SpadesConfig } from './index';

const player = (kind: PlayerHand['kind'], bid: number, tricks: number): PlayerHand => ({
  kind,
  bid,
  tricks,
});

const exactContract: HandInput = [
  player('bid', 3, 3),
  player('bid', 3, 3),
  player('bid', 4, 4),
  player('bid', 3, 3),
];

const nineBagHand: HandInput = [
  player('bid', 1, 6),
  player('bid', 1, 1),
  player('bid', 1, 5),
  player('bid', 1, 1),
];

const oneBagHand: HandInput = [
  player('bid', 3, 4),
  player('bid', 3, 3),
  player('bid', 3, 3),
  player('bid', 3, 3),
];

function context(
  config: SpadesConfig = getConfig(500, true),
  firstDealer: GameContext['firstDealer'] = 0,
): GameContext {
  return { firstDealer, config };
}

function records(inputs: readonly HandInput[], ctx = context()): HandRecord[] {
  return inputs.map((input, index) =>
    createHandRecord(`h${index + 1}`, index + 1, input, ctx.config),
  );
}

describe('hand records and rebuilding', () => {
  it('creates a validated, independent persistable record', () => {
    const input: HandInput = [
      { ...exactContract[0] },
      { ...exactContract[1] },
      { ...exactContract[2] },
      { ...exactContract[3] },
    ];
    const record = createHandRecord('hand-a', 7, input, getConfig(500, true));

    expect(record).toEqual({ id: 'hand-a', number: 7, input });
    expect(record.input).not.toBe(input);
    expect(record.input[0]).not.toBe(input[0]);
  });

  it('throws InvalidHandError while creating an invalid record', () => {
    const invalid: HandInput = [
      player('bid', 0, 3),
      exactContract[1],
      exactContract[2],
      exactContract[3],
    ];

    expect(() => createHandRecord('bad', 1, invalid, getConfig(500, true))).toThrow(
      InvalidHandError,
    );
  });

  it('renumbers from one and truncates immediately after the deciding hand', () => {
    const ctx = context(getConfig(200, true));
    const decisive: HandInput = [
      player('blindNil', 0, 0),
      player('bid', 13, 13),
      player('blindNil', 0, 0),
      player('nil', 0, 0),
    ];
    const rebuilt = rebuildHands(
      [
        { id: 'a', input: exactContract },
        { id: 'b', input: exactContract },
        { id: 'c', input: decisive },
        { id: 'd', input: exactContract },
      ],
      ctx,
    );

    expect(rebuilt.map(({ id, number }) => ({ id, number }))).toEqual([
      { id: 'a', number: 1 },
      { id: 'b', number: 2 },
      { id: 'c', number: 3 },
    ]);
    expect(isGameOver(rebuilt, ctx)).toBe(true);
  });

  it('throws on an invalid entry that is reached during replay', () => {
    const invalid: HandInput = [
      player('bid', 3, 12),
      exactContract[1],
      exactContract[2],
      exactContract[3],
    ];

    expect(() =>
      rebuildHands(
        [
          { id: 'valid', input: exactContract },
          { id: 'invalid', input: invalid },
        ],
        context(),
      ),
    ).toThrow(InvalidHandError);
  });

  it('does not validate entries after the game has already been decided', () => {
    const ctx = context(getConfig(200, true));
    const decisive: HandInput = [
      player('blindNil', 0, 0),
      player('bid', 13, 13),
      player('blindNil', 0, 0),
      player('nil', 0, 0),
    ];
    const invalid = { id: 'ignored', input: exactContract.slice(0, 3) as unknown as HandInput };

    expect(
      rebuildHands([{ id: 'winner', input: decisive }, invalid], ctx).map(({ id }) => id),
    ).toEqual(['winner']);
  });
});

describe('bag aggregation', () => {
  it('takes one penalty and carries zero bags at exactly ten', () => {
    const hand: HandInput = [
      player('bid', 1, 6),
      player('bid', 1, 0),
      player('bid', 2, 7),
      player('bid', 1, 0),
    ];
    const [result] = computeHandResults(records([hand]), context());

    expect(result.teams[0]).toMatchObject({
      bagsAdded: 10,
      bagPenalty: 100,
      bagsAfter: 0,
      points: 40,
      pointsWithPenalty: -60,
      totalAfter: -60,
    });
  });

  it('carries nine bags and applies the penalty after the next bag', () => {
    const results = computeHandResults(records([nineBagHand, oneBagHand]), context());

    expect(results[0].teams[0]).toMatchObject({
      bagsAfter: 9,
      bagPenalty: 0,
      totalAfter: 29,
    });
    expect(results[1].teams[0]).toMatchObject({
      bagsAdded: 1,
      bagPenalty: 100,
      bagsAfter: 0,
      points: 61,
      pointsWithPenalty: -39,
      totalAfter: -10,
    });
  });

  it('loops when one hand crosses the bag limit twice', () => {
    const thirteenBags: HandInput = [
      player('nil', 0, 6),
      player('bid', 1, 0),
      player('nil', 0, 7),
      player('bid', 1, 0),
    ];
    const [, result] = computeHandResults(records([nineBagHand, thirteenBags]), context());

    expect(result.teams[0]).toMatchObject({
      bagsAdded: 13,
      bagPenalty: 200,
      bagsAfter: 2,
      points: -187,
      pointsWithPenalty: -387,
      totalAfter: -358,
    });
  });

  it('can apply a bag penalty that takes a previously safe score below the floor', () => {
    const ctx = context(getConfig(200, true));
    const nilBag: HandInput = [
      player('nil', 0, 1),
      player('bid', 3, 3),
      player('bid', 5, 5),
      player('bid', 4, 4),
    ];
    const results = computeHandResults(records([nineBagHand, nilBag], ctx), ctx);

    expect(results[1].teams[0]).toMatchObject({
      bagPenalty: 100,
      points: -49,
      totalAfter: -120,
    });
    expect(results[1].teams[0].pointsWithPenalty).toBe(-149);
    expect(results[1].teams[0].totalAfter).toBeLessThanOrEqual(ctx.config.floor);
  });

  it('tracks running totals and both teams independently over several hands', () => {
    const handResults = computeHandResults(
      records([exactContract, oneBagHand, exactContract]),
      context(),
    );

    expect(handResults.map(({ teams }) => teams.map(({ totalAfter }) => totalAfter))).toEqual([
      [70, 60],
      [131, 120],
      [201, 180],
    ]);
    expect(computeTotals(records([exactContract, oneBagHand]), context())).toEqual([131, 120]);
    expect(computeBags(records([nineBagHand, oneBagHand]), context())).toEqual([0, 0]);
  });

  it('returns zero totals and bags for an empty hand list', () => {
    expect(computeTotals([], context())).toEqual([0, 0]);
    expect(computeBags([], context())).toEqual([0, 0]);
  });

  it('reports the configured dealer for each hand number', () => {
    const handRecords = records(Array.from({ length: 5 }, () => exactContract));
    const results = computeHandResults(handRecords, context(getConfig(500, true), 3));

    expect(results.map(({ id, dealer }) => ({ id, dealer }))).toEqual([
      { id: 'h1', dealer: 3 },
      { id: 'h2', dealer: 0 },
      { id: 'h3', dealer: 1 },
      { id: 'h4', dealer: 2 },
      { id: 'h5', dealer: 3 },
    ]);
    expect(results[0].input).toBe(handRecords[0].input);
  });
});

describe('outcomes', () => {
  const config = getConfig(200, true);

  it.each([
    { totals: [199, 100], winner: null, reason: null },
    { totals: [200, 199], winner: 0, reason: 'target' },
    { totals: [100, 230], winner: 1, reason: 'target' },
    { totals: [-100, -50], winner: 1, reason: 'floor' },
    { totals: [10, -100], winner: 0, reason: 'floor' },
    { totals: [240, 230], winner: 0, reason: 'target' },
    { totals: [210, 240], winner: 1, reason: 'target' },
    { totals: [230, 230], winner: null, reason: null },
    { totals: [200, -100], winner: 0, reason: 'target' },
    { totals: [-100, 200], winner: 1, reason: 'target' },
  ] as const)('$totals produces winner $winner by $reason', ({ totals, winner, reason }) => {
    expect(getOutcome(totals, config)).toEqual({ winner, reason });
  });

  it('handles both teams below the floor without choosing a tied loser', () => {
    expect(getOutcome([-150, -140], config)).toEqual({ winner: 1, reason: 'floor' });
    expect(getOutcome([-150, -150], config)).toEqual({ winner: null, reason: null });
  });

  it('uses the final aggregate outcome for isGameOver', () => {
    const decisive: HandInput = [
      player('nil', 0, 0),
      player('nil', 0, 0),
      player('bid', 10, 10),
      player('bid', 3, 3),
    ];
    const decisiveRecords = records([decisive], context(config));

    expect(isGameOver(decisiveRecords, context(config))).toBe(true);
    expect(isGameOver([], context(config))).toBe(false);
  });
});

describe('editing and deterministic replay', () => {
  const config = getConfig(200, true);
  const ctx = context(config);
  const originalCarry: HandInput = [
    player('bid', 1, 6),
    player('bid', 1, 1),
    player('bid', 1, 5),
    player('bid', 1, 1),
  ];
  const editedCarry: HandInput = [
    player('bid', 1, 6),
    player('bid', 1, 1),
    player('bid', 2, 5),
    player('bid', 1, 1),
  ];
  const decidingHand: HandInput = [
    player('nil', 0, 0),
    player('nil', 0, 0),
    player('bid', 10, 10),
    player('bid', 3, 3),
  ];
  const entries = [
    { id: 'carry', input: originalCarry },
    { id: 'penalty', input: oneBagHand },
    { id: 'finish', input: decidingHand },
  ];

  it('recomputes later bag penalties and can change the winner after an earlier edit', () => {
    const before = computeResult(rebuildHands(entries, ctx), ctx);
    const after = computeResult(
      rebuildHands([{ ...entries[0], input: editedCarry }, ...entries.slice(1)], ctx),
      ctx,
    );

    expect(before).toMatchObject({ winner: 1, reason: 'target', totals: [190, 210] });
    expect(after).toMatchObject({ winner: 0, reason: 'target', totals: [299, 210] });
    expect(before.bagPenalties).toEqual([100, 0]);
    expect(after.bagPenalties).toEqual([0, 0]);
  });

  function generatedHand(seed: number): HandInput {
    let state = seed >>> 0;
    const next = () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state;
    };
    const tricks = [0, 0, 0, 0];
    for (let trick = 0; trick < 13; trick += 1) tricks[next() % 4] += 1;
    return [
      player('bid', (next() % 5) + 1, tricks[0]),
      player('bid', (next() % 5) + 1, tricks[1]),
      player('bid', (next() % 5) + 1, tricks[2]),
      player('bid', (next() % 5) + 1, tricks[3]),
    ];
  }

  it.each(Array.from({ length: 12 }, (_, index) => index))(
    'matches a fresh deterministic replay after editing generated game %i',
    (seed) => {
      const generated = Array.from({ length: 8 }, (_, hand) =>
        generatedHand(1000 + seed * 100 + hand),
      );
      const edited = generated.map((input, index) =>
        index === 3 ? generatedHand(9000 + seed) : input,
      );
      const editedEntries = edited.map((input, index) => ({ id: `r${index}`, input }));
      const rebuilt = rebuildHands(editedEntries, context(getConfig(500, true)));
      const direct = edited.map((input, index) =>
        createHandRecord(`r${index}`, index + 1, input, getConfig(500, true)),
      );
      let cutoff = direct.length;
      for (let index = 0; index < direct.length; index += 1) {
        if (isGameOver(direct.slice(0, index + 1), context(getConfig(500, true)))) {
          cutoff = index + 1;
          break;
        }
      }
      const replayed = direct.slice(0, cutoff);

      expect(computeHandResults(rebuilt, context())).toEqual(
        computeHandResults(replayed, context()),
      );
    },
  );
});

describe('result summaries and stats', () => {
  it('returns a complete empty summary for an unplayed game', () => {
    expect(computeResult([], context())).toEqual({
      winner: null,
      reason: null,
      totals: [0, 0],
      bags: [0, 0],
      margin: 0,
      handsPlayed: 0,
      nil: [
        { attempted: 0, made: 0, blindAttempted: 0, blindMade: 0 },
        { attempted: 0, made: 0, blindAttempted: 0, blindMade: 0 },
        { attempted: 0, made: 0, blindAttempted: 0, blindMade: 0 },
        { attempted: 0, made: 0, blindAttempted: 0, blindMade: 0 },
      ],
      bagPenalties: [0, 0],
    });
  });

  it('keeps winner and reason null for an in-progress or early-finished game', () => {
    const result = computeResult(records([exactContract]), context(getConfig(200, true)));

    expect(result).toMatchObject({
      winner: null,
      reason: null,
      totals: [70, 60],
      margin: 0,
      handsPlayed: 1,
    });
  });

  it('reports a target win and the winning margin', () => {
    const input: HandInput = [
      player('nil', 0, 0),
      player('nil', 0, 0),
      player('bid', 10, 10),
      player('bid', 3, 3),
    ];
    const result = computeResult(records([input]), context(getConfig(200, true)));

    expect(result).toMatchObject({
      winner: 0,
      reason: 'target',
      totals: [200, 130],
      margin: 70,
    });
  });

  it('reports the opponent as winner when a team reaches the floor', () => {
    const input: HandInput = [
      player('nil', 0, 6),
      player('bid', 1, 0),
      player('nil', 0, 7),
      player('bid', 1, 0),
    ];
    const result = computeResult(records([input]), context(getConfig(200, true)));

    expect(result).toMatchObject({
      winner: 1,
      reason: 'floor',
      totals: [-287, -20],
      margin: 267,
      bagPenalties: [100, 0],
    });
  });

  it('counts regular and blind Nil attempts and makes per player', () => {
    const hands = records([
      [player('nil', 0, 0), player('blindNil', 0, 0), player('bid', 7, 7), player('bid', 6, 6)],
      [player('bid', 4, 4), player('nil', 0, 2), player('bid', 7, 7), player('nil', 0, 0)],
      [player('blindNil', 0, 1), player('bid', 6, 6), player('nil', 0, 0), player('bid', 6, 6)],
    ]);

    expect(computeResult(hands, context()).nil).toEqual([
      { attempted: 1, made: 1, blindAttempted: 1, blindMade: 0 },
      { attempted: 1, made: 0, blindAttempted: 1, blindMade: 1 },
      { attempted: 1, made: 1, blindAttempted: 0, blindMade: 0 },
      { attempted: 1, made: 1, blindAttempted: 0, blindMade: 0 },
    ]);
  });
});
