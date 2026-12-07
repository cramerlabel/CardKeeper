import { HEARTS_PER_HAND, PLAYER_COUNT } from './config';
import { dealerOf, passDirectionOf } from './players';
import type {
  GameContext,
  GameResult,
  HandInput,
  HandRecord,
  HandResult,
  HandScore,
  HeartsConfig,
  Outcome,
  PlayerIndex,
  PlayerStats,
  RankingEntry,
} from './types';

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

/** Per-hand aggregation: dealer, pass, raw, points, shooter and running totals after each hand. */
export function computeHandResults(hands: readonly HandRecord[], ctx: GameContext): HandResult[] {
  const totals: [number, number, number, number] = [0, 0, 0, 0];
  return hands.map((hand) => {
    const { raw, points, shooter } = scoreHand(hand.input, ctx.config);
    for (let player = 0; player < PLAYER_COUNT; player++) totals[player] += points[player];
    return {
      id: hand.id,
      number: hand.number,
      dealer: dealerOf(hand.number, ctx.firstDealer),
      pass: passDirectionOf(hand.number),
      queen: hand.input.queen,
      raw,
      points,
      shooter,
      totalsAfter: [...totals] as [number, number, number, number],
    };
  });
}

/** Running totals across all hands; `[0, 0, 0, 0]` when there are no hands. */
export function computeTotals(
  hands: readonly HandRecord[],
  ctx: GameContext,
): [number, number, number, number] {
  const totals: [number, number, number, number] = [0, 0, 0, 0];
  for (const hand of hands) {
    const { points } = scoreHand(hand.input, ctx.config);
    for (let player = 0; player < PLAYER_COUNT; player++) totals[player] += points[player];
  }
  return totals;
}

/**
 * Hearts is lowest-score-wins: the game is over once at least one player is over target
 * AND the lowest total is held by exactly one player. A tie for lowest keeps the game alive
 * even when someone is over target.
 */
export function getOutcome(totals: readonly number[], config: HeartsConfig): Outcome {
  const min = Math.min(...totals);
  const max = Math.max(...totals);
  if (max < config.target) return { over: false, winner: null };
  let lowestCount = 0;
  for (const total of totals) if (total === min) lowestCount++;
  if (lowestCount !== 1) return { over: false, winner: null };
  return { over: true, winner: totals.indexOf(min) as PlayerIndex };
}

export function isGameOver(hands: readonly HandRecord[], ctx: GameContext): boolean {
  return getOutcome(computeTotals(hands, ctx), ctx.config).over;
}

function emptyStats(): PlayerStats {
  return { moons: 0, queens: 0, heartsTaken: 0, cleanHands: 0, bestHand: null, worstHand: null };
}

/**
 * Full game summary. `winner` is null until some hand has decided the game (someone over
 * target with a unique lowest total); callers present an early finish as "leader by lowest
 * score", which may itself be tied — `ranking` carries the competition ranks for that case.
 */
export function computeResult(hands: readonly HandRecord[], ctx: GameContext): GameResult {
  const results = computeHandResults(hands, ctx);
  const totals = computeTotals(hands, ctx);
  const outcome = getOutcome(totals, ctx.config);

  const stats: PlayerStats[] = Array.from({ length: PLAYER_COUNT }, emptyStats);
  for (const hand of hands) {
    for (let player = 0; player < PLAYER_COUNT; player++) {
      stats[player].heartsTaken += hand.input.hearts[player];
      if (hand.input.queen === player) stats[player].queens += 1;
    }
  }
  for (const result of results) {
    if (result.shooter !== null) stats[result.shooter].moons += 1;
    for (let player = 0; player < PLAYER_COUNT; player++) {
      const s = stats[player];
      const points = result.points[player];
      if (points <= 0) s.cleanHands += 1;
      s.bestHand = s.bestHand === null ? points : Math.min(s.bestHand, points);
      s.worstHand = s.worstHand === null ? points : Math.max(s.worstHand, points);
    }
  }

  const sorted = totals
    .map((total, player) => ({ player: player as PlayerIndex, total }))
    .sort((a, b) => a.total - b.total);
  const ranking: RankingEntry[] = [];
  for (const [index, entry] of sorted.entries()) {
    // Competition ranking: tied totals share the lower rank (1, 2, 2, 4).
    const rank =
      index > 0 && ranking[index - 1].total === entry.total ? ranking[index - 1].rank : index + 1;
    ranking.push({ ...entry, rank });
  }
  // A decided game has a unique lowest total, so ranking[0] is the winner and ranking[1] the runner-up.
  const margin = outcome.winner === null ? 0 : ranking[1].total - ranking[0].total;

  return { winner: outcome.winner, ranking, totals, margin, handsPlayed: hands.length, stats };
}
