import {
  ERROR_BID_KIND,
  ERROR_BID_RANGE,
  ERROR_BLIND_NIL_DISABLED,
  ERROR_NIL_BID,
  MAX_BID,
  getConfig,
  isGameOver,
  rebuildHands,
  type BidKind,
  type GameContext,
  type HandInput,
  type HandRecord,
  type PlayerIndex,
  type SpadesTarget,
} from '../engine';
import type { DraftBid, GameStatus, SpadesGame, SpadesState } from './types';

export const STORAGE_KEY = 'card-keeper/spades';
export const STORAGE_VERSION = 1;
export const MAX_HISTORY = 20;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const contextCache = new Map<string, GameContext>();

/** Returns the same context object for the same game setup. */
export function buildContext(
  game: Pick<SpadesGame, 'target' | 'blindNil' | 'firstDealer'>,
): GameContext {
  const key = `${game.target}:${game.blindNil}:${game.firstDealer}`;
  let ctx = contextCache.get(key);
  if (!ctx) {
    ctx = {
      firstDealer: game.firstDealer,
      config: getConfig(game.target, game.blindNil),
    };
    contextCache.set(key, ctx);
  }
  return ctx;
}

export function deriveStatus(
  hands: readonly HandRecord[],
  ctx: GameContext,
  requested: GameStatus = 'inProgress',
): GameStatus {
  if (isGameOver(hands, ctx)) return 'finished';
  return requested === 'finished' && hands.length > 0 ? 'finished' : 'inProgress';
}

function isTarget(value: unknown): value is SpadesTarget {
  return value === 500 || value === 300 || value === 200;
}

function isBidKind(value: unknown): value is BidKind {
  return value === 'bid' || value === 'nil' || value === 'blindNil';
}

function draftBidErrors(bid: DraftBid, blindNil: boolean): string[] {
  const errors: string[] = [];
  if (!isBidKind(bid.kind)) {
    errors.push(ERROR_BID_KIND);
  } else if (bid.kind === 'bid') {
    if (!Number.isInteger(bid.bid) || bid.bid < 1 || bid.bid > MAX_BID) {
      errors.push(ERROR_BID_RANGE);
    }
  } else if (bid.bid !== 0) {
    errors.push(ERROR_NIL_BID);
  }

  if (bid.kind === 'blindNil' && !blindNil) errors.push(ERROR_BLIND_NIL_DISABLED);
  return errors;
}

/** Validates one or more draft bids for an action or persisted game. */
export function validateDraftBids(
  raw: unknown,
  blindNil: boolean,
): { value: (DraftBid | null)[] | null; errors: string[] } {
  if (raw === null) return { value: null, errors: [] };
  if (!Array.isArray(raw) || raw.length !== 4) {
    return { value: null, errors: ['Save a bid for each of the 4 players.'] };
  }

  const value: (DraftBid | null)[] = [];
  const errors: string[] = [];
  raw.forEach((item, index) => {
    if (item === null) {
      value.push(null);
      return;
    }
    if (!isObject(item)) {
      errors.push(`Player ${index + 1}: ${ERROR_BID_KIND}`);
      return;
    }

    const bid = item as unknown as DraftBid;
    const entryErrors = draftBidErrors(bid, blindNil);
    if (entryErrors.length > 0) {
      errors.push(...entryErrors.map((error) => `Player ${index + 1}: ${error}`));
      return;
    }
    value.push({ kind: bid.kind, bid: bid.bid });
  });
  return errors.length > 0 ? { value: null, errors } : { value, errors };
}

function rebuildPersistedHands(raw: unknown[], ctx: GameContext): HandRecord[] | null {
  const entries: { id: string; input: HandInput }[] = [];
  let rebuilt: HandRecord[] = [];

  for (const item of raw) {
    if (isGameOver(rebuilt, ctx)) break;
    if (!isObject(item) || typeof item.id !== 'string' || item.id === '') return null;
    entries.push({ id: item.id, input: item.input as HandInput });
    try {
      rebuilt = rebuildHands(entries, ctx);
    } catch {
      return null;
    }
  }
  return rebuilt;
}

export function parseGame(raw: unknown): SpadesGame | null {
  if (!isObject(raw)) return null;
  const { id, startedAt, players, target, blindNil, firstDealer, hands, draftBids, status } = raw;
  if (typeof id !== 'string' || id === '') return null;
  if (typeof startedAt !== 'number' || !Number.isFinite(startedAt)) return null;
  if (!Array.isArray(players) || players.length !== 4) return null;
  if (!players.every((player) => typeof player === 'string')) return null;
  if (!isTarget(target)) return null;
  if (typeof blindNil !== 'boolean') return null;
  if (!Number.isInteger(firstDealer) || (firstDealer as number) < 0) return null;
  if ((firstDealer as number) > 3) return null;
  if (!Array.isArray(hands)) return null;

  const base: Pick<SpadesGame, 'players' | 'target' | 'blindNil' | 'firstDealer'> = {
    players: [players[0], players[1], players[2], players[3]],
    target,
    blindNil,
    firstDealer: firstDealer as PlayerIndex,
  };
  const ctx = buildContext(base);
  const rebuilt = rebuildPersistedHands(hands, ctx);
  if (!rebuilt) return null;

  return {
    id,
    startedAt,
    ...base,
    hands: rebuilt,
    draftBids: validateDraftBids(draftBids, blindNil).value,
    status: deriveStatus(rebuilt, ctx, status === 'finished' ? 'finished' : 'inProgress'),
  };
}

/** Validates untrusted persisted data; anything unusable is dropped rather than thrown. */
export function sanitizePersistedState(raw: unknown): SpadesState {
  const empty: SpadesState = { currentGame: null, history: [] };
  if (!isObject(raw)) return empty;

  const history: SpadesGame[] = [];
  if (Array.isArray(raw.history)) {
    for (const item of raw.history) {
      const game = parseGame(item);
      if (game && game.status === 'finished') history.push(game);
      if (history.length >= MAX_HISTORY) break;
    }
  }
  return { currentGame: parseGame(raw.currentGame), history };
}

/** Upgrades persisted data from an older schema version. Add a case per version bump. */
export function migrateState(persisted: unknown, version: number): SpadesState {
  let state: unknown = persisted;
  switch (version) {
    // case 0: state = upgradeV0ToV1(state); falls through
    default:
      break;
  }
  return sanitizePersistedState(state);
}
