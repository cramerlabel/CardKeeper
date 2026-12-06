import { getOutcome, scoreHand, validateHand } from './scoring';
import type { GameContext, HandInput, HandRecord, HeartsConfig } from './types';

export class InvalidHandError extends Error {
  readonly errors: string[];

  constructor(errors: string[]) {
    super(errors.join(' '));
    this.name = 'InvalidHandError';
    this.errors = errors;
  }
}

export interface HandEntry {
  id: string;
  input: HandInput;
}

/** Validates the input and wraps it as a numbered hand record. Throws `InvalidHandError`. */
export function createHandRecord(
  id: string,
  number: number,
  input: HandInput,
  config: HeartsConfig,
): HandRecord {
  const errors = validateHand(input, config);
  if (errors.length > 0) throw new InvalidHandError(errors);
  return { id, number, input: { hearts: [...input.hearts], queen: input.queen } };
}

/**
 * Recomputes hands from entries in order, renumbering from 1. Stops after the hand that
 * decides the game (lowest total is unique and at least one player is over target), dropping
 * anything later. Throws `InvalidHandError` on an invalid entry — the store must catch it.
 */
export function rebuildHands(entries: readonly HandEntry[], ctx: GameContext): HandRecord[] {
  const hands: HandRecord[] = [];
  const totals: [number, number, number, number] = [0, 0, 0, 0];
  for (const entry of entries) {
    const record = createHandRecord(entry.id, hands.length + 1, entry.input, ctx.config);
    hands.push(record);
    const points = scoreHand(record.input, ctx.config).points;
    for (let player = 0; player < totals.length; player++) totals[player] += points[player];
    if (getOutcome(totals, ctx.config).over) break;
  }
  return hands;
}
