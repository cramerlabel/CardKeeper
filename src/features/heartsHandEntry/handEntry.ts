import {
  ERROR_HEARTS_COUNT,
  ERROR_HEARTS_RANGE,
  HEARTS_PER_HAND,
  PLAYER_COUNT,
  errorHeartsSum,
  getOutcome,
  scoreHand,
  validateHand,
  type HandInput,
  type HandRecord,
  type HeartsConfig,
  type PlayerIndex,
} from '@/games/hearts/engine';

const QUEEN_REQUIRED = 'Pick who took the queen of spades';

export type HeartsFormValues = [number | null, number | null, number | null, number | null];

export interface HeartsHandForm {
  hearts: HeartsFormValues;
  queen: PlayerIndex | null;
  /** The index filled by auto-complete, when the fourth value is still only a suggestion. */
  suggested?: PlayerIndex;
}

export interface HeartsFormErrors {
  hearts: [string | null, string | null, string | null, string | null];
  queen: string | null;
  form: string | null;
}

export interface HeartsScorePreview {
  points: [number, number, number, number];
  newTotals: [number, number, number, number];
  shooter: PlayerIndex | null;
  isMoon: boolean;
  endsGame: boolean;
  winner: PlayerIndex | null;
}

const emptyErrors = (): HeartsFormErrors => ({
  hearts: [null, null, null, null],
  queen: null,
  form: null,
});

const isPlayerIndex = (value: number | null): value is PlayerIndex =>
  Number.isInteger(value) && value !== null && value >= 0 && value < PLAYER_COUNT;

const isHeartValue = (value: number | null): value is number =>
  Number.isInteger(value) && value !== null && value >= 0 && value <= HEARTS_PER_HAND;

export function initEmpty(): HeartsHandForm {
  return { hearts: [null, null, null, null], queen: null };
}

export function initFromHand(record: HandRecord): HeartsHandForm {
  return {
    hearts: [...record.input.hearts] as HeartsFormValues,
    queen: record.input.queen,
  };
}

function completeFourth(form: HeartsHandForm): HeartsHandForm {
  const hearts = [...form.hearts] as HeartsFormValues;
  const missing = hearts.reduce<PlayerIndex[]>((result, value, player) => {
    if (value === null) result.push(player as PlayerIndex);
    return result;
  }, []);
  if (missing.length !== 1) {
    return { hearts, queen: form.queen };
  }

  const sum = hearts.reduce<number>((total, value) => total + (value ?? 0), 0);
  if (sum > HEARTS_PER_HAND) {
    return { hearts, queen: form.queen };
  }

  hearts[missing[0]] = HEARTS_PER_HAND - sum;
  return { hearts, queen: form.queen, suggested: missing[0] };
}

export function setHearts(
  form: HeartsHandForm,
  player: PlayerIndex,
  value: number,
): HeartsHandForm {
  const hearts = [...form.hearts] as HeartsFormValues;

  if (form.suggested !== undefined && form.suggested !== player) {
    hearts[form.suggested] = null;
  }
  hearts[player] = value;

  return completeFourth({ hearts, queen: form.queen });
}

export function setQueen(form: HeartsHandForm, queen: PlayerIndex): HeartsHandForm {
  return { ...form, queen };
}

export function shootMoon(player: PlayerIndex): HeartsHandForm {
  const hearts: HeartsFormValues = [0, 0, 0, 0];
  hearts[player] = HEARTS_PER_HAND;
  return { hearts, queen: player };
}

export function heartsRemaining(form: HeartsHandForm): number {
  const entered = form.hearts.reduce<number>((total, value) => total + (value ?? 0), 0);
  return HEARTS_PER_HAND - entered;
}

export function toHandInput(form: HeartsHandForm): HandInput | null {
  if (!form.hearts.every(isHeartValue) || !isPlayerIndex(form.queen)) return null;
  return {
    hearts: [...form.hearts] as [number, number, number, number],
    queen: form.queen,
  };
}

export function validateForm(form: HeartsHandForm, config: HeartsConfig): HeartsFormErrors {
  const errors = emptyErrors();

  form.hearts.forEach((value, player) => {
    if (value === null) {
      errors.hearts[player] = 'Enter hearts taken.';
    } else if (!isHeartValue(value)) {
      errors.hearts[player] = ERROR_HEARTS_RANGE;
    }
  });

  if (form.hearts.some((value) => value === null)) {
    errors.form = ERROR_HEARTS_COUNT;
  } else if (form.hearts.every(isHeartValue)) {
    const sum = form.hearts.reduce<number>((total, value) => total + (value ?? 0), 0);
    if (sum !== HEARTS_PER_HAND) errors.form = errorHeartsSum(sum);

    const input = toHandInput(form);
    if (input && !errors.form) {
      const engineErrors = validateHand(input, config);
      if (engineErrors.length > 0) errors.form = engineErrors[0];
    }
  }

  if (form.queen === null || !isPlayerIndex(form.queen)) errors.queen = QUEEN_REQUIRED;
  return errors;
}

export function canScore(form: HeartsHandForm): boolean {
  const input = toHandInput(form);
  return (
    input !== null &&
    input.hearts.reduce<number>((total, value) => total + value, 0) === HEARTS_PER_HAND
  );
}

export function previewScores(
  form: HeartsHandForm,
  config: HeartsConfig,
  previousTotals: readonly [number, number, number, number],
): HeartsScorePreview | null {
  const input = toHandInput(form);
  if (!input || !canScore(form)) return null;

  const score = scoreHand(input, config);
  const newTotals = score.points.map((points, player) => points + previousTotals[player]) as [
    number,
    number,
    number,
    number,
  ];
  const outcome = getOutcome(newTotals, config);

  return {
    points: score.points,
    newTotals,
    shooter: score.shooter,
    isMoon: score.shooter !== null,
    endsGame: outcome.over,
    winner: outcome.winner,
  };
}
