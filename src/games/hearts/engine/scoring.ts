import { HEARTS_PER_HAND, PLAYER_COUNT } from './config';
import type { HandInput, HandScore, HeartsConfig, PlayerIndex } from './types';

export const ERROR_HEARTS_COUNT = `Enter hearts taken for all ${PLAYER_COUNT} players.`;
export const ERROR_HEARTS_RANGE = `Hearts taken must be a whole number from 0 to ${HEARTS_PER_HAND}.`;
export const ERROR_QUEEN_RANGE = 'Choose who took the queen of spades.';
export function errorHeartsSum(sum: number): string {
  return `Hearts must add up to ${HEARTS_PER_HAND} — currently ${sum}.`;
}

function isValidHeartCount(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= HEARTS_PER_HAND;
}

/** Returns every problem with the input; an empty array means it is valid. */
export function validateHand(input: HandInput, _config: HeartsConfig): string[] {
  const errors: string[] = [];
  const { hearts, queen } = input;

  if (!Array.isArray(hearts) || hearts.length !== PLAYER_COUNT) {
    errors.push(ERROR_HEARTS_COUNT);
  } else if (!hearts.every(isValidHeartCount)) {
    errors.push(ERROR_HEARTS_RANGE);
  } else {
    // Only meaningful once every entry is a valid count.
    const sum = hearts.reduce((total, value) => total + value, 0);
    if (sum !== HEARTS_PER_HAND) errors.push(errorHeartsSum(sum));
  }

  if (!Number.isInteger(queen) || queen < 0 || queen >= PLAYER_COUNT) {
    errors.push(ERROR_QUEEN_RANGE);
  }
  return errors;
}

/** The player who shot the moon (all 13 hearts and the queen), or null. */
export function isMoon(input: HandInput): PlayerIndex | null {
  const { hearts, queen } = input;
  if (hearts[queen] === HEARTS_PER_HAND) return queen;
  return null;
}

/**
 * Scores one hand. `raw` is hearts + 13 for the queen holder (always sums to 26);
 * `points` applies the moon rule when someone took all 13 hearts and the queen.
 * Assumes the input is valid (see `validateHand`).
 */
export function scoreHand(input: HandInput, config: HeartsConfig): HandScore {
  const { hearts, queen } = input;
  const raw = [...hearts] as [number, number, number, number];
  raw[queen] += config.queenPoints;

  const shooter = isMoon(input);
  if (shooter === null) {
    return { raw, points: [...raw], shooter: null };
  }

  const points = raw.map(() => 0) as [number, number, number, number];
  if (config.moonRule === 'othersAdd') {
    for (let player = 0; player < PLAYER_COUNT; player++) {
      if (player !== shooter) points[player] = config.handPoints;
    }
  } else {
    points[shooter] = -config.handPoints;
  }
  return { raw, points, shooter };
}
