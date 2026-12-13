import {
  ERROR_FINISH,
  ERROR_HAND_SIDES,
  InvalidHandError,
  computeHandResults,
  computeResult,
  computeTotals,
  createHandRecord,
  getConfig,
  getOutcome,
  errorInvalidSide,
  isGameOver,
  rebuildHands,
} from './index';
import type {
  CanastaMode,
  GameContext,
  HandInput,
  HandRecord,
  HandResult,
  SideHandInput,
  TeamIndex,
} from './index';

function context(
  mode: CanastaMode = 'fourPlayerTeams',
  firstDealer: GameContext['firstDealer'] = 0,
): GameContext {
  return { firstDealer, config: getConfig(mode) };
}

function side(input: Partial<SideHandInput> = {}): SideHandInput {
  return {
    meldedCardPoints: 0,
    naturalCanastas: 0,
    mixedCanastas: 0,
    redThrees: 0,
    cardsRemainingPoints: 0,
    ...input,
  };
}

function hand(
  side0: SideHandInput = side(),
  side1: SideHandInput = side(),
  finish: HandInput['finish'] = { kind: 'stockExhausted' },
): HandInput {
  return { sides: [side0, side1], finish };
}

function scoringSide(team: TeamIndex, points: 6 | 3210 | 5350): HandInput {
  const scored =
    points === 6
      ? side({ meldedCardPoints: 6 })
      : points === 3210
        ? side({ meldedCardPoints: 210, naturalCanastas: 6 })
        : side({ meldedCardPoints: 350, naturalCanastas: 10 });
  return team === 0 ? hand(scored, side()) : hand(side(), scored);
}

function records(inputs: readonly HandInput[], ctx = context()): HandRecord[] {
  return inputs.map((input, index) => createHandRecord(`h${index + 1}`, index + 1, input, ctx));
}

describe('hand records', () => {
  it('creates an independent record with a stable id and supplied 1-based number', () => {
    const input = hand(side({ meldedCardPoints: 50 }), side());
    const record = createHandRecord('stable-id', 7, input, context());

    expect(record).toEqual({ id: 'stable-id', number: 7, input });
    expect(record.input).not.toBe(input);
    expect(record.input.sides[0]).not.toBe(input.sides[0]);
    expect(record.input.sides[1]).not.toBe(input.sides[1]);
  });

  it('throws InvalidHandError with every structural validation error', () => {
    const invalid = {
      sides: [side(), null],
      finish: { kind: 'unknown' },
    } as unknown as HandInput;

    let thrown: unknown;
    try {
      createHandRecord('bad', 1, invalid, context());
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(Error);
    expect(thrown).toBeInstanceOf(InvalidHandError);
    expect((thrown as InvalidHandError).errors).toEqual([ERROR_FINISH, errorInvalidSide(1)]);
    expect((thrown as InvalidHandError).message).toContain(ERROR_FINISH);
  });
});

describe('rebuildHands', () => {
  it('renumbers records without consuming stored derived data', () => {
    const input = hand(side({ meldedCardPoints: 50 }), side());
    const stored = {
      id: 'persisted',
      number: 99,
      input,
      points: [9999, 9999],
      totalsAfter: [9999, 9999],
    };

    const rebuilt = rebuildHands([stored], context());

    expect(rebuilt).toEqual([{ id: 'persisted', number: 1, input }]);
  });

  it('replays deterministically and ignores entries after the deciding hand', () => {
    const ctx = context();
    const entries = [
      { id: 'winner', input: scoringSide(0, 5350) },
      { id: 'invalid-and-ignored', input: { sides: [] } as unknown as HandInput },
      { id: 'later', input: scoringSide(1, 5350) },
    ];

    const first = rebuildHands(entries, ctx);
    const second = rebuildHands(entries, ctx);

    expect(first).toEqual(second);
    expect(first.map(({ id, number }) => ({ id, number }))).toEqual([{ id: 'winner', number: 1 }]);
    expect(entries.length - first.length).toBe(2);
    expect(isGameOver(first, ctx)).toBe(true);
  });

  it('throws InvalidHandError when a reached entry is invalid', () => {
    const invalid = { sides: [] } as unknown as HandInput;
    expect(() =>
      rebuildHands(
        [
          { id: 'valid', input: hand() },
          { id: 'invalid', input: invalid },
        ],
        context(),
      ),
    ).toThrow(InvalidHandError);

    try {
      rebuildHands([{ id: 'invalid', input: invalid }], context());
    } catch (error) {
      expect((error as InvalidHandError).errors).toContain(ERROR_HAND_SIDES);
    }
  });

  it('keeps playing through an exact tie at or above target', () => {
    const tied = hand(
      side({ meldedCardPoints: 350, naturalCanastas: 10 }),
      side({ meldedCardPoints: 350, naturalCanastas: 10 }),
    );
    const hands = rebuildHands([{ id: 'tied', input: tied }], context());

    expect(computeTotals(hands, context())).toEqual([5350, 5350]);
    expect(isGameOver(hands, context())).toBe(false);
    expect(computeResult(hands, context()).winner).toBeNull();
  });

  it('recalculates a removed winner from edited hand inputs', () => {
    const ctx = context();
    const inputs = [scoringSide(0, 3210), scoringSide(1, 3210), scoringSide(0, 3210)];
    const decided = rebuildHands(
      inputs.map((input, index) => ({ id: `h${index + 1}`, input })),
      ctx,
    );
    expect(computeResult(decided, ctx).winner).toBe(0);

    const edited = inputs.map((input, index) => (index === 2 ? scoringSide(0, 6) : input));
    const replayed = rebuildHands(
      edited.map((input, index) => ({ id: `h${index + 1}`, input })),
      ctx,
    );

    expect(replayed).toHaveLength(3);
    expect(computeTotals(replayed, ctx)).toEqual([3216, 3210]);
    expect(computeResult(replayed, ctx).winner).toBeNull();
  });

  it('changes the winner and truncates a later hand when an edit decides earlier', () => {
    const ctx = context();
    const inputs = [scoringSide(0, 3210), scoringSide(1, 3210), scoringSide(0, 3210)];
    const edited = [scoringSide(1, 3210), ...inputs.slice(1)];
    const replayed = rebuildHands(
      edited.map((input, index) => ({ id: `h${index + 1}`, input })),
      ctx,
    );

    expect(replayed.map(({ id }) => id)).toEqual(['h1', 'h2']);
    expect(computeTotals(replayed, ctx)).toEqual([0, 6420]);
    expect(computeResult(replayed, ctx)).toMatchObject({ winner: 1, margin: 6420 });
    expect(edited.length - replayed.length).toBe(1);
  });
});

describe('outcome and aggregation', () => {
  it.each<CanastaMode>(['fourPlayerTeams', 'twoPlayer'])(
    'finishes at the 5,000 target in %s mode',
    (mode) => {
      const ctx = context(mode);
      const hands = records([scoringSide(0, 5350)], ctx);

      expect(computeTotals(hands, ctx)).toEqual([5350, 0]);
      expect(getOutcome([5350, 0], ctx.config)).toEqual({ winner: 0 });
      expect(isGameOver(hands, ctx)).toBe(true);
    },
  );

  it('declares the unique higher side when the lower side misses target', () => {
    const ctx = context();
    const hands = records(
      [
        hand(
          side({ meldedCardPoints: 350, naturalCanastas: 10 }),
          side({ meldedCardPoints: 400, naturalCanastas: 9 }),
        ),
      ],
      ctx,
    );

    expect(computeTotals(hands, ctx)).toEqual([5350, 4900]);
    expect(computeResult(hands, ctx)).toMatchObject({
      winner: 0,
      margin: 450,
    });
  });

  it('does not declare a winner below target or for an exact tie', () => {
    expect(getOutcome([4999, 4900], getConfig('twoPlayer'))).toEqual({ winner: null });
    expect(getOutcome([5000, 5000], getConfig('fourPlayerTeams'))).toEqual({ winner: null });
  });

  it.each([['fourPlayerTeams', 2, [2, 3]] as const, ['twoPlayer', 1, [1, 0]] as const])(
    'uses mode-specific dealer rotation in %s mode',
    (mode, firstDealer, dealers) => {
      const ctx = context(mode, firstDealer);
      const results = computeHandResults(records([hand(), hand()], ctx), ctx);

      expect(results.map(({ dealer }) => dealer)).toEqual(dealers);
    },
  );

  it('includes scoring, running totals, requirements, and pre-hand warnings per hand', () => {
    const ctx = context('fourPlayerTeams', 2);
    const hands = records(
      [
        hand(side({ meldedCardPoints: 105, naturalCanastas: 3 })),
        hand(side({ meldedCardPoints: 80 })),
      ],
      ctx,
    );
    const results = computeHandResults(hands, ctx);

    expect(results[0].sides[0]).toMatchObject({
      side: 0,
      meldedCardPoints: 105,
      naturalCanastaPoints: 1500,
      mixedCanastaPoints: 0,
      redThreePoints: 0,
      outPoints: 0,
      cardsRemainingPoints: 0,
      points: 1605,
      totalBefore: 0,
      totalAfter: 1605,
      initialMeldRequired: 50,
    });
    expect(results[1]).toMatchObject({
      number: 2,
      dealer: 3,
      input: hands[1].input,
      warnings: [{ side: 0, required: 90, melded: 80 }],
    });
    expect(results[1].sides[0]).toMatchObject({
      points: 80,
      totalBefore: 1605,
      totalAfter: 1685,
      initialMeldRequired: 90,
    });
    expect(results[1].sides[1]).toMatchObject({
      points: 0,
      totalBefore: 0,
      totalAfter: 0,
      initialMeldRequired: 50,
    });
  });

  it('recomputes later warnings after editing an earlier hand', () => {
    const ctx = context();
    const original = [
      { id: 'first', input: hand(side({ meldedCardPoints: 70, naturalCanastas: 2 })) },
      { id: 'second', input: hand(side({ meldedCardPoints: 80 })) },
    ];
    const edited = [
      { id: 'first', input: hand(side({ meldedCardPoints: 105, naturalCanastas: 3 })) },
      original[1],
    ];

    expect(computeHandResults(rebuildHands(original, ctx), ctx)[1].warnings).toEqual([]);

    const replayed = rebuildHands(edited, ctx);
    expect(replayed).toHaveLength(2);
    expect(computeHandResults(replayed, ctx)[1].warnings).toEqual([
      expect.objectContaining({ side: 0, required: 90, melded: 80 }),
    ]);
  });

  it('uses a 15-point requirement after a negative total without rejecting the meld', () => {
    const ctx = context();
    const hands = rebuildHands(
      [
        { id: 'negative', input: hand(side({ cardsRemainingPoints: 20 })) },
        { id: 'small-meld', input: hand(side({ meldedCardPoints: 10 })) },
      ],
      ctx,
    );
    const results = computeHandResults(hands, ctx);

    expect(results[1].sides[0]).toMatchObject({
      totalBefore: -20,
      initialMeldRequired: 15,
    });
    expect(results[1].warnings).toEqual([
      expect.objectContaining({ side: 0, required: 15, melded: 10 }),
    ]);
    expect(computeTotals(hands, ctx)).toEqual([-10, 0]);
  });

  it('computes zero totals and empty stats before any hands', () => {
    const result = computeResult([], context());

    expect(result).toEqual({
      winner: null,
      totals: [0, 0],
      margin: 0,
      handsPlayed: 0,
      stats: [
        {
          naturalCanastas: 0,
          mixedCanastas: 0,
          redThrees: 0,
          timesOut: 0,
          concealedOuts: 0,
          bestHand: null,
          worstHand: null,
        },
        {
          naturalCanastas: 0,
          mixedCanastas: 0,
          redThrees: 0,
          timesOut: 0,
          concealedOuts: 0,
          bestHand: null,
          worstHand: null,
        },
      ],
    });
  });

  it('aggregates every hand-scoring category and per-side game statistic', () => {
    const ctx = context();
    const hands = records(
      [
        hand(
          side({
            meldedCardPoints: 200,
            naturalCanastas: 1,
            mixedCanastas: 1,
            redThrees: 2,
            cardsRemainingPoints: 5,
          }),
          side({ redThrees: 2 }),
        ),
        hand(side({ meldedCardPoints: 70, naturalCanastas: 2 }), side(), {
          kind: 'out',
          side: 0,
          concealed: true,
        }),
        hand(side(), side({ meldedCardPoints: 35, naturalCanastas: 1 }), {
          kind: 'out',
          side: 1,
          concealed: false,
        }),
      ],
      ctx,
    );

    const result = computeResult(hands, ctx);

    expect(
      computeHandResults(hands, ctx).map(({ sides }) => sides.map(({ points }) => points)),
    ).toEqual([
      [1195, -200],
      [1270, 0],
      [0, 635],
    ]);
    expect(result).toEqual({
      winner: null,
      totals: [2465, 435],
      margin: 0,
      handsPlayed: 3,
      stats: [
        {
          naturalCanastas: 3,
          mixedCanastas: 1,
          redThrees: 2,
          timesOut: 1,
          concealedOuts: 1,
          bestHand: 1270,
          worstHand: 0,
        },
        {
          naturalCanastas: 1,
          mixedCanastas: 0,
          redThrees: 2,
          timesOut: 1,
          concealedOuts: 0,
          bestHand: 635,
          worstHand: -200,
        },
      ],
    });
  });

  it('computes margins only for decided games and preserves result tuple shapes', () => {
    const ctx = context();
    const result: ReturnType<typeof computeResult> = computeResult(
      records([scoringSide(0, 5350)], ctx),
      ctx,
    );
    const handResults: HandResult[] = computeHandResults([], ctx);

    expect(result.margin).toBe(5350);
    expect(result.totals).toHaveLength(2);
    expect(result.stats).toHaveLength(2);
    expect(handResults).toEqual([]);
  });
});
