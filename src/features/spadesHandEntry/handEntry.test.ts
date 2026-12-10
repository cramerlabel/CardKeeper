import {
  ERROR_BID_RANGE,
  ERROR_BLIND_NIL_DISABLED,
  ERROR_NIL_BID,
  ERROR_TRICKS_RANGE,
  computeHandResults,
  createHandRecord,
  getConfig,
  type HandInput,
} from '@/games/spades/engine';

import {
  canSaveBids,
  canScore,
  initFromDraft,
  initFromHand,
  previewScores,
  setBid,
  setTricks,
  toHandInput,
  validateForm,
  type SpadesHandForm,
} from './handEntry';

const config = getConfig(500, true);
const input: HandInput = [
  { kind: 'bid', bid: 3, tricks: 4 },
  { kind: 'nil', bid: 0, tricks: 0 },
  { kind: 'blindNil', bid: 0, tricks: 2 },
  { kind: 'bid', bid: 7, tricks: 7 },
];

describe('Spades hand form', () => {
  it('initializes from saved draft bids and an existing hand', () => {
    expect(
      initFromDraft([
        { kind: 'bid', bid: 4 },
        null,
        { kind: 'nil', bid: 0 },
        { kind: 'blindNil', bid: 0 },
      ]),
    ).toEqual({
      bids: [{ kind: 'bid', bid: 4 }, null, { kind: 'nil', bid: 0 }, { kind: 'blindNil', bid: 0 }],
      tricks: [null, null, null, null],
    });
    expect(initFromDraft(null)).toEqual({
      bids: [null, null, null, null],
      tricks: [null, null, null, null],
    });
    expect(initFromHand(createHandRecord('hand-1', 1, input, config))).toEqual({
      bids: [
        { kind: 'bid', bid: 3 },
        { kind: 'nil', bid: 0 },
        { kind: 'blindNil', bid: 0 },
        { kind: 'bid', bid: 7 },
      ],
      tricks: [4, 0, 2, 7],
    });
  });

  it('auto-completes the fourth tricks value and keeps it suggested', () => {
    let form = initFromDraft(null);
    form = setTricks(form, 0, 2);
    form = setTricks(form, 1, 4);
    form = setTricks(form, 3, 1);

    expect(form.tricks).toEqual([2, 4, 6, 1]);
    expect(form.suggested).toBe(2);
  });

  it('recomputes a suggestion after another value changes and clears it when overridden', () => {
    let form = setTricks(setTricks(setTricks(initFromDraft(null), 0, 2), 1, 4), 3, 1);
    form = setTricks(form, 0, 3);
    expect(form).toMatchObject({ tricks: [3, 4, 5, 1], suggested: 2 });

    form = setTricks(form, 2, 6);
    expect(form).toEqual({
      bids: [null, null, null, null],
      tricks: [3, 4, 6, 1],
    });
  });

  it('does not auto-complete when three entered values already exceed 13', () => {
    const form = setTricks(setTricks(setTricks(initFromDraft(null), 0, 5), 1, 5), 2, 4);
    expect(form.tricks).toEqual([5, 5, 4, null]);
    expect(form.suggested).toBeUndefined();
  });

  it('sets a bid without disturbing tricks or other choices', () => {
    const form = setTricks(initFromDraft(null), 0, 2);
    expect(setBid(form, 2, { kind: 'nil', bid: 0 })).toEqual({
      ...form,
      bids: [null, null, { kind: 'nil', bid: 0 }, null],
    });
  });
});

describe('Spades form validation', () => {
  const withValues = (
    bids: SpadesHandForm['bids'] = [
      { kind: 'bid', bid: 3 },
      { kind: 'bid', bid: 3 },
      { kind: 'bid', bid: 3 },
      { kind: 'bid', bid: 4 },
    ],
    tricks: SpadesHandForm['tricks'] = [3, 3, 3, 4],
  ): SpadesHandForm => ({ bids, tricks });

  it('reports missing bids and tricks inline and at form level', () => {
    expect(validateForm(initFromDraft(null), config)).toEqual({
      bids: ['Choose a bid.', 'Choose a bid.', 'Choose a bid.', 'Choose a bid.'],
      tricks: [
        'Enter tricks taken.',
        'Enter tricks taken.',
        'Enter tricks taken.',
        'Enter tricks taken.',
      ],
      form: 'Enter tricks for all four players.',
    });
  });

  it('reports the precise tricks total when all values are entered', () => {
    const errors = validateForm(withValues(undefined, [2, 3, 3, 3]), config);
    expect(errors.form).toBe('Tricks must add up to 13 — currently 11');
  });

  it('reports invalid numeric bids, nil bid values, trick ranges, and disabled Blind Nil', () => {
    const errors = validateForm(
      withValues(
        [
          { kind: 'bid', bid: 0 },
          { kind: 'nil', bid: 1 },
          { kind: 'blindNil', bid: 0 },
          { kind: 'bid', bid: 4 },
        ],
        [14, 3, -1, 1.5],
      ),
      getConfig(500, false),
    );

    expect(errors.bids).toEqual([ERROR_BID_RANGE, ERROR_NIL_BID, ERROR_BLIND_NIL_DISABLED, null]);
    expect(errors.tricks).toEqual([
      ERROR_TRICKS_RANGE,
      null,
      ERROR_TRICKS_RANGE,
      ERROR_TRICKS_RANGE,
    ]);
  });

  it('rejects an unknown bid kind without converting it to input', () => {
    const form = withValues();
    form.bids[0] = { kind: 'other' as never, bid: 2 };

    expect(validateForm(form, config).bids[0]).toBe('Choose a valid bid.');
    expect(toHandInput(form)).toBeNull();
    expect(canScore(form)).toBe(false);
  });

  it('requires every bid before saving bids and a complete valid trick total before scoring', () => {
    const draft = initFromDraft([{ kind: 'bid', bid: 4 }, null, null, null]);
    expect(canSaveBids(draft)).toBe(false);
    expect(toHandInput(draft)).toBeNull();

    const completeBids = {
      bids: [
        { kind: 'bid', bid: 4 },
        { kind: 'nil', bid: 0 },
        { kind: 'bid', bid: 3 },
        { kind: 'bid', bid: 2 },
      ],
    } as Pick<SpadesHandForm, 'bids'>;
    const incomplete = { ...completeBids, tricks: [3, 0, 5, null] } satisfies SpadesHandForm;
    const invalidTotal = { ...completeBids, tricks: [3, 0, 5, 4] } satisfies SpadesHandForm;
    expect(canSaveBids(incomplete)).toBe(true);
    expect(canScore(incomplete)).toBe(false);
    expect(canScore(invalidTotal)).toBe(false);
  });

  it('converts a complete form into per-player hand input', () => {
    expect(toHandInput(initFromHand(createHandRecord('hand-1', 1, input, config)))).toEqual(input);
  });
});

describe('previewScores', () => {
  it('uses scoreHand and the shared bag carry rule without a penalty', () => {
    const form = initFromHand(createHandRecord('hand-1', 1, input, config));
    const preview = previewScores(form, config, [2, 3]);
    expect(preview?.teams).toEqual([
      expect.objectContaining({
        contractBid: 3,
        contractTricks: 4,
        bidPoints: 30,
        bagPoints: 3,
        nilPoints: -200,
        bagPenalty: 0,
        bagsAfter: 5,
        pointsWithPenalty: -167,
      }),
      expect.objectContaining({
        contractBid: 7,
        contractTricks: 7,
        bidPoints: 70,
        bagsAdded: 0,
        nilPoints: 100,
        bagPenalty: 0,
        bagsAfter: 3,
        pointsWithPenalty: 170,
      }),
    ]);
  });

  it('includes every crossing of the bag limit', () => {
    const doublePenaltyInput: HandInput = [
      { kind: 'nil', bid: 0, tricks: 7 },
      { kind: 'bid', bid: 1, tricks: 0 },
      { kind: 'nil', bid: 0, tricks: 6 },
      { kind: 'bid', bid: 1, tricks: 0 },
    ];
    const preview = previewScores(
      initFromHand(createHandRecord('hand-1', 1, doublePenaltyInput, config)),
      config,
      [9, 0],
    );
    expect(preview?.teams[0]).toMatchObject({
      bagsAdded: 13,
      bagsAfter: 2,
      bagPenalty: 200,
      pointsWithPenalty: -387,
    });
  });

  it('matches computeHandResults for the same hand and previous bag state', () => {
    const form = initFromHand(createHandRecord('hand-2', 2, input, config));
    const previousInput: HandInput = [
      { kind: 'bid', bid: 2, tricks: 4 },
      { kind: 'bid', bid: 2, tricks: 4 },
      { kind: 'bid', bid: 2, tricks: 3 },
      { kind: 'bid', bid: 2, tricks: 2 },
    ];
    const previous = createHandRecord('hand-1', 1, previousInput, config);
    const current = createHandRecord('hand-2', 2, toHandInput(form)!, config);
    const results = computeHandResults([previous, current], {
      firstDealer: 0,
      config,
    });
    const previousBags = [results[0].teams[0].bagsAfter, results[0].teams[1].bagsAfter] as const;
    const preview = previewScores(form, config, previousBags);

    const { totalAfter: _total0, ...actual0 } = results[1].teams[0];
    const { totalAfter: _total1, ...actual1 } = results[1].teams[1];
    expect(preview?.teams[0]).toEqual(actual0);
    expect(preview?.teams[1]).toEqual(actual1);
  });

  it('returns null until the entry is scoreable', () => {
    expect(previewScores(initFromDraft(null), config, [0, 0])).toBeNull();
  });
});
