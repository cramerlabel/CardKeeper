import {
  ERROR_COMBINED_CARD_POINTS,
  ERROR_FINISH,
  ERROR_HAND_SIDES,
  ERROR_RED_THREE_TOTAL,
  ERROR_TWO_PLAYER_OUT_REMAINING,
  WARNING_INITIAL_MELD,
  errorCanastaLimit,
  errorCanastaMeldPoints,
  errorCanastasToGoOut,
  errorInvalidField,
  errorInvalidSide,
  errorRedThreeRange,
  errorSideCardPoints,
  getConfig,
  initialMeldWarnings,
  scoreHand,
  validateHand,
} from './index';
import type { GameContext, HandInput, SideHandInput, TeamIndex } from './index';

function side(overrides: Partial<SideHandInput> = {}): SideHandInput {
  return {
    meldedCardPoints: 100,
    naturalCanastas: 0,
    mixedCanastas: 0,
    redThrees: 0,
    cardsRemainingPoints: 0,
    ...overrides,
  };
}

function hand(
  side0: SideHandInput = side(),
  side1: SideHandInput = side(),
  finish: HandInput['finish'] = { kind: 'stockExhausted' },
): HandInput {
  return { sides: [side0, side1], finish };
}

function context(mode: GameContext['config']['mode'] = 'fourPlayerTeams'): GameContext {
  return { firstDealer: 0, config: getConfig(mode) };
}

function replaceSide(
  input: HandInput,
  index: TeamIndex,
  changes: Partial<SideHandInput>,
): HandInput {
  const sides = [{ ...input.sides[0] }, { ...input.sides[1] }] as [SideHandInput, SideHandInput];
  sides[index] = { ...sides[index], ...changes };
  return { ...input, sides };
}

describe('validateHand structure and numeric fields', () => {
  it('accepts a plausible two-sided hand', () => {
    expect(validateHand(hand(), context())).toEqual([]);
  });

  it('reports an exact side-count error and missing side input', () => {
    const invalid = {
      sides: [side()],
      finish: { kind: 'stockExhausted' },
    } as unknown as HandInput;

    expect(validateHand(invalid, context())).toEqual([ERROR_HAND_SIDES, errorInvalidSide(1)]);
  });

  it.each([
    null,
    {},
    { kind: 'out', side: 2, concealed: false },
    { kind: 'out', side: 0, concealed: 1 },
    { kind: 'regular', side: 0 },
  ])('rejects malformed finish value %p', (finish) => {
    const invalid = { ...hand(), finish } as unknown as HandInput;
    expect(validateHand(invalid, context())).toEqual([ERROR_FINISH]);
  });

  it.each([
    ['meldedCardPoints', -1],
    ['naturalCanastas', 1.5],
    ['mixedCanastas', Number.NaN],
    ['redThrees', Number.POSITIVE_INFINITY],
    ['cardsRemainingPoints', Number.MAX_SAFE_INTEGER + 1],
  ] as const)('rejects invalid %s value %p', (field, value) => {
    const invalid = replaceSide(hand(), 0, { [field]: value });
    expect(validateHand(invalid, context())).toContain(errorInvalidField(0, field));
  });

  it('collects every field error in a side without cascading into arithmetic checks', () => {
    const invalid = replaceSide(hand(), 1, {
      meldedCardPoints: -1,
      naturalCanastas: -2,
      mixedCanastas: 0.5,
      redThrees: Number.NaN,
      cardsRemainingPoints: Number.POSITIVE_INFINITY,
    });

    expect(validateHand(invalid, context())).toEqual([
      errorInvalidField(1, 'meldedCardPoints'),
      errorInvalidField(1, 'naturalCanastas'),
      errorInvalidField(1, 'mixedCanastas'),
      errorInvalidField(1, 'redThrees'),
      errorInvalidField(1, 'cardsRemainingPoints'),
    ]);
  });
});

describe('validateHand plausibility', () => {
  it('limits red threes to four per side and four across both sides', () => {
    expect(validateHand(hand(side({ redThrees: 5 })), context())).toContain(errorRedThreeRange(0));
    expect(validateHand(hand(side({ redThrees: 3 }), side({ redThrees: 2 })), context())).toContain(
      ERROR_RED_THREE_TOTAL,
    );
  });

  it('limits natural plus mixed canastas to 15 per side', () => {
    const invalid = hand(side({ meldedCardPoints: 800, naturalCanastas: 8, mixedCanastas: 8 }));
    expect(validateHand(invalid, context())).toContain(errorCanastaLimit(0));
  });

  it.each([
    [1, 34, 35],
    [2, 69, 70],
    [15, 524, 525],
  ] as const)('requires %i meld points per canasta: %i is below %i', (count, melded, required) => {
    const invalid = hand(side({ meldedCardPoints: melded, naturalCanastas: count }));
    expect(validateHand(invalid, context())).toContain(errorCanastaMeldPoints(0, required));
  });

  it('accepts exactly 35 melded card points per canasta', () => {
    expect(
      validateHand(
        hand(side({ meldedCardPoints: 525, naturalCanastas: 8, mixedCanastas: 7 })),
        context(),
      ),
    ).toEqual([]);
  });

  it('caps melded plus remaining points per side at 1,180', () => {
    const invalid = hand(side({ meldedCardPoints: 1000, cardsRemainingPoints: 181 }));
    expect(validateHand(invalid, context())).toEqual(
      expect.arrayContaining([errorSideCardPoints(0), ERROR_COMBINED_CARD_POINTS]),
    );
  });

  it('caps melded plus remaining points across both sides at 1,180', () => {
    const invalid = hand(side({ meldedCardPoints: 600 }), side({ meldedCardPoints: 600 }));
    expect(validateHand(invalid, context())).toEqual([ERROR_COMBINED_CARD_POINTS]);
  });

  it.each([
    ['twoPlayer', 0, 0, 2],
    ['twoPlayer', 1, 1, 2],
    ['fourPlayerTeams', 0, 0, 1],
    ['fourPlayerTeams', 1, 0, 1],
  ] as const)(
    'enforces the %s out-side canasta minimum for side %i',
    (mode, outSide, naturalCanastas, required) => {
      const finish = { kind: 'out', side: outSide, concealed: false } as const;
      const input = hand(
        side({ naturalCanastas: outSide === 0 ? naturalCanastas : 1 }),
        side({ naturalCanastas: outSide === 1 ? naturalCanastas : 1 }),
        finish,
      );
      const invalidSide = naturalCanastas < required ? outSide : null;

      if (invalidSide === null) {
        expect(validateHand(input, context(mode))).toEqual([]);
      } else {
        expect(validateHand(input, context(mode))).toContain(
          errorCanastasToGoOut(invalidSide, required),
        );
      }
    },
  );

  it('enforces out-side canastas for concealed outs too', () => {
    const input = hand(side(), side(), { kind: 'out', side: 0, concealed: true });
    expect(validateHand(input, context('twoPlayer'))).toContain(errorCanastasToGoOut(0, 2));
  });

  it('requires the two-player out side to have no cards remaining', () => {
    const input = hand(side({ naturalCanastas: 2, cardsRemainingPoints: 5 }), side(), {
      kind: 'out',
      side: 0,
      concealed: false,
    });
    expect(validateHand(input, context('twoPlayer'))).toContain(ERROR_TWO_PLAYER_OUT_REMAINING);
  });

  it('allows remaining partner cards for a four-player out side', () => {
    const input = hand(side({ naturalCanastas: 1, cardsRemainingPoints: 5 }), side(), {
      kind: 'out',
      side: 0,
      concealed: false,
    });
    expect(validateHand(input, context('fourPlayerTeams'))).toEqual([]);
  });

  it('collects multiple independent plausibility errors in stable order', () => {
    const input = hand(
      side({
        meldedCardPoints: 34,
        naturalCanastas: 16,
        redThrees: 5,
        cardsRemainingPoints: 1180,
      }),
      side({ redThrees: 1 }),
      { kind: 'out', side: 0, concealed: false },
    );

    expect(validateHand(input, context())).toEqual([
      errorRedThreeRange(0),
      errorCanastaLimit(0),
      errorCanastaMeldPoints(0, 560),
      errorSideCardPoints(0),
      ERROR_RED_THREE_TOTAL,
      ERROR_COMBINED_CARD_POINTS,
    ]);
  });
});

describe('initialMeldWarnings', () => {
  it.each([
    [49, 0, true],
    [50, 0, false],
    [51, 0, false],
    [14, -1, true],
    [15, -1, false],
    [49, 1495, true],
    [90, 1500, false],
    [89, 2995, true],
    [120, 3000, false],
  ] as const)(
    'returns a warning for %i melded points at pre-hand total %i: %p',
    (melded, total, warned) => {
      const warnings = initialMeldWarnings(
        hand(side({ meldedCardPoints: melded }), side()),
        context(),
        [total, 0],
      );
      expect(warnings.length).toBe(warned ? 1 : 0);
    },
  );

  it('does not warn when a side has no meld', () => {
    expect(
      initialMeldWarnings(
        hand(side({ meldedCardPoints: 0 }), side({ meldedCardPoints: 0 })),
        context(),
        [5000, 5000],
      ),
    ).toEqual([]);
  });

  it('exempts only a side that went out concealed', () => {
    const warnings = initialMeldWarnings(
      hand(side({ meldedCardPoints: 10 }), side({ meldedCardPoints: 10 }), {
        kind: 'out',
        side: 0,
        concealed: true,
      }),
      context(),
      [0, 0],
    );

    expect(warnings).toEqual([
      {
        side: 1,
        required: 50,
        melded: 10,
        message: WARNING_INITIAL_MELD,
      },
    ]);
  });

  it('warns each side independently using that side’s own pre-hand total', () => {
    expect(
      initialMeldWarnings(
        hand(side({ meldedCardPoints: 49 }), side({ meldedCardPoints: 89 })),
        context(),
        [0, 1500],
      ),
    ).toEqual([
      { side: 0, required: 50, melded: 49, message: WARNING_INITIAL_MELD },
      { side: 1, required: 90, melded: 89, message: WARNING_INITIAL_MELD },
    ]);
  });
});

describe('scoreHand', () => {
  it('returns the complete natural and mixed canasta breakdown for both sides', () => {
    const input = hand(
      side({
        meldedCardPoints: 200,
        naturalCanastas: 2,
        mixedCanastas: 1,
        redThrees: 2,
        cardsRemainingPoints: 30,
      }),
      side({ meldedCardPoints: 250, naturalCanastas: 1, cardsRemainingPoints: 10 }),
      { kind: 'out', side: 0, concealed: false },
    );

    expect(scoreHand(input, context())).toEqual([
      {
        side: 0,
        meldedCardPoints: 200,
        naturalCanastaPoints: 1000,
        mixedCanastaPoints: 300,
        redThreePoints: 200,
        outPoints: 100,
        cardsRemainingPoints: 30,
        points: 1770,
      },
      {
        side: 1,
        meldedCardPoints: 250,
        naturalCanastaPoints: 500,
        mixedCanastaPoints: 0,
        redThreePoints: 0,
        outPoints: 0,
        cardsRemainingPoints: 10,
        points: 740,
      },
    ]);
  });

  it.each([
    [{ kind: 'out', side: 0, concealed: false } as const, 100],
    [{ kind: 'out', side: 0, concealed: true } as const, 200],
    [{ kind: 'stockExhausted' } as const, 0],
  ])('scores finish %p with %i out points', (finish, expected) => {
    const scores = scoreHand(hand(side(), side(), finish), context());
    expect(scores[0].outPoints).toBe(expected);
  });

  it('awards the out bonus to side 1 when side 1 goes out', () => {
    const scores = scoreHand(
      hand(side(), side({ naturalCanastas: 1 }), {
        kind: 'out',
        side: 1,
        concealed: false,
      }),
      context(),
    );

    expect(scores.map(({ outPoints }) => outPoints)).toEqual([0, 100]);
  });

  it.each([
    [side({ meldedCardPoints: 100, redThrees: 4 }), 800],
    [side({ meldedCardPoints: 0, redThrees: 4 }), -800],
    [side({ meldedCardPoints: 100, redThrees: 2 }), 200],
    [side({ meldedCardPoints: 0, redThrees: 2 }), -200],
  ] as const)('scores red threes as %i points for %p', (sideInput, expected) => {
    expect(scoreHand(hand(sideInput), context())[0].redThreePoints).toBe(expected);
  });

  it('scores split red threes independently on melded and unmelded sides', () => {
    const scores = scoreHand(
      hand(
        side({ meldedCardPoints: 100, redThrees: 2 }),
        side({ meldedCardPoints: 0, redThrees: 2 }),
      ),
      context(),
    );

    expect(scores.map(({ redThreePoints }) => redThreePoints)).toEqual([200, -200]);
  });

  it('deducts entered cards-remaining points after all bonuses', () => {
    const score = scoreHand(
      hand(side({ meldedCardPoints: 100, cardsRemainingPoints: 45 })),
      context(),
    )[0];
    expect(score.cardsRemainingPoints).toBe(45);
    expect(score.points).toBe(55);
  });

  it('does not mutate the hand while scoring', () => {
    const input = hand(
      side({ meldedCardPoints: 200, naturalCanastas: 1, redThrees: 1 }),
      side({ meldedCardPoints: 150, mixedCanastas: 1 }),
    );
    const before = structuredClone(input);

    scoreHand(input, context());

    expect(input).toEqual(before);
  });
});
