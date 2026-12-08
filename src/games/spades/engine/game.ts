import { MAX_BID, PLAYER_COUNT, TRICKS_PER_HAND } from './config';
import { computeTotals, getOutcome } from './scoring';
import type { BidKind, GameContext, HandInput, HandRecord, SpadesConfig } from './types';

export class InvalidHandError extends Error {
  readonly errors: string[];

  constructor(errors: string[]) {
    super(errors.join('; '));
    this.name = 'InvalidHandError';
    this.errors = [...errors];
  }
}

export const ERROR_HAND_LENGTH = `A hand must have exactly ${PLAYER_COUNT} player entries.`;
export const ERROR_BID_KIND = 'Each bid kind must be Bid, Nil, or Blind Nil.';
export const ERROR_BID_RANGE = `A numeric bid must be a whole number from 1 to ${MAX_BID}.`;
export const ERROR_NIL_BID = 'Nil and Blind Nil bids must have a bid value of 0.';
export const ERROR_BLIND_NIL_DISABLED = 'Blind Nil is not enabled for this game.';
export const ERROR_TRICKS_RANGE = `Tricks must be a whole number from 0 to ${TRICKS_PER_HAND}.`;
export const ERROR_TRICKS_SUM_PREFIX = `The ${PLAYER_COUNT} trick counts must total ${TRICKS_PER_HAND}; current total is `;

function isBidKind(kind: unknown): kind is BidKind {
  return kind === 'bid' || kind === 'nil' || kind === 'blindNil';
}

/** Returns every problem with the input; an empty array means the hand is valid. */
export function validateHand(input: HandInput, config: SpadesConfig): string[] {
  const errors: string[] = [];
  const entries: readonly unknown[] = Array.isArray(input) ? input : [];

  if (entries.length !== PLAYER_COUNT) errors.push(ERROR_HAND_LENGTH);

  const tricks: number[] = [];
  for (const entry of entries) {
    const player = entry as { kind?: unknown; bid?: unknown; tricks?: unknown } | null;
    const kind = player?.kind;

    if (!isBidKind(kind)) {
      errors.push(ERROR_BID_KIND);
    } else {
      if (kind === 'bid') {
        if (
          !Number.isInteger(player?.bid) ||
          (player?.bid as number) < 1 ||
          (player?.bid as number) > MAX_BID
        ) {
          errors.push(ERROR_BID_RANGE);
        }
      } else if (player?.bid !== 0) {
        errors.push(ERROR_NIL_BID);
      }

      if (kind === 'blindNil' && !config.blindNilEnabled) {
        errors.push(ERROR_BLIND_NIL_DISABLED);
      }
    }

    const tricksValid =
      Number.isInteger(player?.tricks) &&
      (player?.tricks as number) >= 0 &&
      (player?.tricks as number) <= TRICKS_PER_HAND;
    if (!tricksValid) {
      errors.push(ERROR_TRICKS_RANGE);
    }
    if (Number.isInteger(player?.tricks)) {
      tricks.push(player?.tricks as number);
    }
  }

  if (entries.length === PLAYER_COUNT && tricks.length === PLAYER_COUNT) {
    const sum = tricks.reduce((total, value) => total + value, 0);
    if (sum !== TRICKS_PER_HAND) errors.push(`${ERROR_TRICKS_SUM_PREFIX}${sum}.`);
  }

  return errors;
}

/** Validates and wraps a hand for persistence. */
export function createHandRecord(
  id: string,
  number: number,
  input: HandInput,
  config: SpadesConfig,
): HandRecord {
  const errors = validateHand(input, config);
  if (errors.length > 0) throw new InvalidHandError(errors);
  return {
    id,
    number,
    input: [{ ...input[0] }, { ...input[1] }, { ...input[2] }, { ...input[3] }],
  };
}

/** Replays entries in order, renumbering them and stopping after a deciding hand. */
export function rebuildHands(
  entries: readonly Pick<HandRecord, 'id' | 'input'>[],
  ctx: GameContext,
): HandRecord[] {
  const hands: HandRecord[] = [];
  for (const entry of entries) {
    hands.push(createHandRecord(entry.id, hands.length + 1, entry.input, ctx.config));
    if (getOutcome(computeTotals(hands, ctx), ctx.config).winner !== null) break;
  }
  return hands;
}
