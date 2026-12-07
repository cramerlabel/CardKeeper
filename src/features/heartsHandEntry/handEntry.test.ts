import {
  ERROR_HEARTS_COUNT,
  ERROR_HEARTS_RANGE,
  computeHandResults,
  createHandRecord,
  errorHeartsSum,
  getConfig,
} from '@/games/hearts/engine';

import {
  canScore,
  heartsRemaining,
  initEmpty,
  initFromHand,
  previewScores,
  setHearts,
  setQueen,
  shootMoon,
  toHandInput,
  validateForm,
  type HeartsHandForm,
} from './handEntry';

const config = getConfig(100, 'othersAdd');
const record = (hearts: [number, number, number, number], queen: 0 | 1 | 2 | 3) =>
  createHandRecord('hand-1', 1, { hearts, queen }, config);

describe('Hearts hand form', () => {
  it('initializes empty and from an existing hand without suggestions', () => {
    expect(initEmpty()).toEqual({ hearts: [null, null, null, null], queen: null });
    expect(initFromHand(record([4, 3, 2, 4], 1))).toEqual({
      hearts: [4, 3, 2, 4],
      queen: 1,
    });
  });

  it('auto-completes the fourth value and keeps it visibly suggested', () => {
    let form = initEmpty();
    form = setHearts(form, 0, 2);
    form = setHearts(form, 1, 4);
    form = setHearts(form, 3, 1);

    expect(form).toEqual({
      hearts: [2, 4, 6, 1],
      queen: null,
      suggested: 2,
    });
    expect(heartsRemaining(form)).toBe(0);
  });

  it('updates a suggestion as another value changes and clears it when overridden', () => {
    let form = setHearts(setHearts(setHearts(initEmpty(), 0, 2), 1, 4), 3, 1);
    form = setHearts(form, 0, 3);
    expect(form).toMatchObject({ hearts: [3, 4, 5, 1], suggested: 2 });

    form = setHearts(form, 2, 8);
    expect(form).toEqual({ hearts: [3, 4, 8, 1], queen: null });
    expect(heartsRemaining(form)).toBe(-3);
  });

  it('does not auto-complete when the entered total already exceeds 13', () => {
    const form = setHearts(setHearts(setHearts(initEmpty(), 0, 5), 1, 5), 2, 5);
    expect(form).toEqual({ hearts: [5, 5, 5, null], queen: null });
  });

  it('shoots the moon for exactly the selected player', () => {
    expect(shootMoon(2)).toEqual({
      hearts: [0, 0, 13, 0],
      queen: 2,
    });
  });

  it('selects the queen without changing any heart values', () => {
    const form = setHearts(initEmpty(), 0, 3);
    expect(setQueen(form, 1)).toEqual({ ...form, queen: 1 });
  });
});

describe('Hearts form validation', () => {
  const withHearts = (hearts: HeartsHandForm['hearts']): HeartsHandForm => ({
    hearts,
    queen: 0,
  });

  it('reports each empty heart field plus the form-level and queen errors', () => {
    expect(validateForm(initEmpty(), config)).toEqual({
      hearts: [
        'Enter hearts taken.',
        'Enter hearts taken.',
        'Enter hearts taken.',
        'Enter hearts taken.',
      ],
      queen: 'Pick who took the queen of spades',
      form: ERROR_HEARTS_COUNT,
    });
  });

  it('reports the precise total when all hearts are entered', () => {
    const errors = validateForm(withHearts([3, 4, 2, 2]), config);
    expect(errors.form).toBe(errorHeartsSum(11));
    expect(canScore(withHearts([3, 4, 2, 2]))).toBe(false);
  });

  it('reports out-of-range and fractional heart values inline', () => {
    const errors = validateForm(withHearts([14, 1.5, 1, 10.5]), config);
    expect(errors.hearts).toEqual([
      ERROR_HEARTS_RANGE,
      ERROR_HEARTS_RANGE,
      null,
      ERROR_HEARTS_RANGE,
    ]);
  });

  it('requires an explicit queen selection', () => {
    const errors = validateForm({ hearts: [3, 4, 2, 4], queen: null }, config);
    expect(errors.queen).toBe('Pick who took the queen of spades');
  });

  it('converts only structurally complete inputs and scores a valid form', () => {
    expect(toHandInput(initEmpty())).toBeNull();
    const form = withHearts([3, 4, 2, 4]);
    expect(toHandInput(form)).toEqual({ hearts: [3, 4, 2, 4], queen: 0 });
    expect(canScore(form)).toBe(true);
  });
});

describe('previewScores', () => {
  it('previews a normal hand and matches computeHandResults', () => {
    const form = setQueen({ hearts: [3, 4, 2, 4], queen: null }, 1);
    const input = toHandInput(form)!;
    const previousTotals: [number, number, number, number] = [10, 20, 30, 40];
    const preview = previewScores(form, config, previousTotals);
    const handResults = computeHandResults([createHandRecord('hand-2', 2, input, config)], {
      firstDealer: 0,
      config,
    });

    expect(preview).toEqual({
      points: [3, 17, 2, 4],
      newTotals: [13, 37, 32, 44],
      shooter: null,
      isMoon: false,
      endsGame: false,
      winner: null,
    });
    expect(preview?.points).toEqual(handResults[0].points);
    expect(preview?.newTotals.map((total, player) => total - previousTotals[player])).toEqual(
      handResults[0].points,
    );
  });

  it('previews moons under both scoring rules', () => {
    const moon = shootMoon(2);
    expect(previewScores(moon, getConfig(100, 'othersAdd'), [0, 0, 0, 0])).toMatchObject({
      points: [26, 26, 0, 26],
      shooter: 2,
      isMoon: true,
    });
    expect(previewScores(moon, getConfig(100, 'shooterSubtracts'), [5, 4, 3, 2])).toMatchObject({
      points: [0, 0, -26, 0],
      newTotals: [5, 4, -23, 2],
      shooter: 2,
      isMoon: true,
    });
  });

  it('detects a hand that ends the game and preserves a tied-lowest continuation', () => {
    const normal = { hearts: [3, 3, 3, 4], queen: 2 } satisfies HeartsHandForm;
    expect(previewScores(normal, config, [0, 98, 5, 0])).toMatchObject({
      endsGame: true,
      winner: 0,
    });

    const tiedMoonVictims = previewScores(shootMoon(0), config, [80, 80, 10, 10]);
    expect(tiedMoonVictims).toMatchObject({
      endsGame: false,
      winner: null,
      newTotals: [80, 106, 36, 36],
    });
  });

  it('returns null until the entry is scoreable', () => {
    expect(previewScores(initEmpty(), config, [0, 0, 0, 0])).toBeNull();
  });
});
