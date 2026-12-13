import { initialMeldRequirement } from './config';
import { dealerOf } from './players';
import { initialMeldWarnings, scoreHand, validateHand } from './scoring';
import type {
  CanastaConfig,
  GameContext,
  GameResult,
  GameStats,
  HandInput,
  HandRecord,
  HandResult,
  Outcome,
  SideHandResult,
  SideStats,
  TeamIndex,
} from './types';

export class InvalidHandError extends Error {
  readonly errors: string[];

  constructor(errors: readonly string[]) {
    super(errors.join('; '));
    this.name = 'InvalidHandError';
    this.errors = [...errors];
  }
}

function copyInput(input: HandInput): HandInput {
  return {
    sides: [{ ...input.sides[0] }, { ...input.sides[1] }],
    finish: { ...input.finish },
  };
}

/** Validates and copies a hand input into a numbered, persistable record. */
export function createHandRecord(
  id: string,
  number: number,
  input: HandInput,
  context: GameContext,
): HandRecord {
  const errors = validateHand(input, context);
  if (errors.length > 0) throw new InvalidHandError(errors);
  return { id, number, input: copyInput(input) };
}

function pairFrom(value: number): [number, number] {
  return [value, value];
}

export function computeHandResults(
  hands: readonly HandRecord[],
  context: GameContext,
): HandResult[] {
  const totals = pairFrom(0);

  return hands.map((hand) => {
    const totalBefore = [...totals] as [number, number];
    const scores = scoreHand(hand.input, context);
    const sides = scores.map((score, index) => {
      const side = index as TeamIndex;
      totals[side] += score.points;
      return {
        ...score,
        totalBefore: totalBefore[side],
        totalAfter: totals[side],
        initialMeldRequired: initialMeldRequirement(totalBefore[side]),
      };
    }) as [SideHandResult, SideHandResult];

    return {
      id: hand.id,
      number: hand.number,
      dealer: dealerOf(hand.number, context.firstDealer, context.config.mode),
      input: hand.input,
      sides,
      warnings: initialMeldWarnings(hand.input, context, totalBefore),
    };
  });
}

/** Replays every hand's score, returning the final totals in seating-side order. */
export function computeTotals(
  hands: readonly HandRecord[],
  context: GameContext,
): readonly [number, number] {
  const totals = pairFrom(0);
  for (const hand of hands) {
    const scores = scoreHand(hand.input, context);
    totals[0] += scores[0].points;
    totals[1] += scores[1].points;
  }
  return totals;
}

/** Resolves the game once a side reaches target with a strictly higher total. */
export function getOutcome(totals: readonly [number, number], config: CanastaConfig): Outcome {
  if (totals[0] === totals[1]) return { winner: null };
  const winner: TeamIndex = totals[0] > totals[1] ? 0 : 1;
  return totals[winner] >= config.target ? { winner } : { winner: null };
}

/**
 * Validates and replays entries in order. A deciding hand truncates the replay, so
 * subsequent entries are neither validated nor retained.
 */
export function rebuildHands(
  entries: readonly Pick<HandRecord, 'id' | 'input'>[],
  context: GameContext,
): HandRecord[] {
  const hands: HandRecord[] = [];
  const totals = pairFrom(0);

  for (const entry of entries) {
    const hand = createHandRecord(entry.id, hands.length + 1, entry.input, context);
    hands.push(hand);
    const scores = scoreHand(hand.input, context);
    totals[0] += scores[0].points;
    totals[1] += scores[1].points;
    if (getOutcome(totals, context.config).winner !== null) break;
  }

  return hands;
}

export function isGameOver(hands: readonly HandRecord[], context: GameContext): boolean {
  return getOutcome(computeTotals(hands, context), context.config).winner !== null;
}

function emptyStats(): SideStats {
  return {
    naturalCanastas: 0,
    mixedCanastas: 0,
    redThrees: 0,
    timesOut: 0,
    concealedOuts: 0,
    bestHand: null,
    worstHand: null,
  };
}

/** Full summary for an engine-decided or manually finished game. */
export function computeResult(hands: readonly HandRecord[], context: GameContext): GameResult {
  const results = computeHandResults(hands, context);
  const last = results.at(-1);
  const totals: readonly [number, number] = last
    ? [last.sides[0].totalAfter, last.sides[1].totalAfter]
    : [0, 0];
  const outcome = getOutcome(totals, context.config);
  const stats: GameStats = [emptyStats(), emptyStats()];

  for (const hand of hands) {
    hand.input.sides.forEach((side, index) => {
      stats[index].naturalCanastas += side.naturalCanastas;
      stats[index].mixedCanastas += side.mixedCanastas;
      stats[index].redThrees += side.redThrees;
    });

    if (hand.input.finish.kind === 'out') {
      const side = hand.input.finish.side;
      stats[side].timesOut += 1;
      if (hand.input.finish.concealed) stats[side].concealedOuts += 1;
    }
  }

  for (const result of results) {
    result.sides.forEach((side, index) => {
      const sideStats = stats[index];
      sideStats.bestHand =
        sideStats.bestHand === null ? side.points : Math.max(sideStats.bestHand, side.points);
      sideStats.worstHand =
        sideStats.worstHand === null ? side.points : Math.min(sideStats.worstHand, side.points);
    });
  }

  const margin =
    outcome.winner === null ? 0 : totals[outcome.winner] - totals[outcome.winner === 0 ? 1 : 0];

  return {
    winner: outcome.winner,
    totals,
    margin,
    handsPlayed: hands.length,
    stats,
  };
}
