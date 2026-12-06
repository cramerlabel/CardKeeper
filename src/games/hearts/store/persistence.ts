import {
  getConfig,
  isGameOver,
  rebuildHands,
  type GameContext,
  type HandEntry,
  type HandInput,
  type HandRecord,
  type MoonRule,
  type PlayerIndex,
  type TargetScore,
} from '../engine';
import type { GameStatus, HeartsGame, HeartsState } from './types';

export const STORAGE_KEY = 'card-keeper/hearts';
export const STORAGE_VERSION = 1;
export const MAX_HISTORY = 20;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const contextCache = new Map<string, GameContext>();

/** Returns the same context object for the same game setup. */
export function buildContext(
  game: Pick<HeartsGame, 'target' | 'moonRule' | 'firstDealer'>,
): GameContext {
  const key = `${game.target}:${game.moonRule}:${game.firstDealer}`;
  let ctx = contextCache.get(key);
  if (!ctx) {
    ctx = {
      firstDealer: game.firstDealer,
      config: getConfig(game.target, game.moonRule),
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

function isTarget(value: unknown): value is TargetScore {
  return value === 50 || value === 100 || value === 150;
}

function isMoonRule(value: unknown): value is MoonRule {
  return value === 'othersAdd' || value === 'shooterSubtracts';
}

function parseEntries(raw: unknown[]): HandEntry[] | null {
  const entries: HandEntry[] = [];
  for (const item of raw) {
    if (!isObject(item) || typeof item.id !== 'string' || item.id === '') return null;
    if (!isObject(item.input)) return null;
    entries.push({ id: item.id, input: item.input as unknown as HandInput });
  }
  return entries;
}

function parseGame(raw: unknown): HeartsGame | null {
  if (!isObject(raw)) return null;
  const { id, startedAt, players, target, moonRule, firstDealer, hands, status } = raw;
  if (typeof id !== 'string' || id === '') return null;
  if (typeof startedAt !== 'number' || !Number.isFinite(startedAt)) return null;
  if (!Array.isArray(players) || players.length !== 4) return null;
  if (!players.every((player) => typeof player === 'string')) return null;
  if (!isTarget(target)) return null;
  if (!isMoonRule(moonRule)) return null;
  if (!Number.isInteger(firstDealer) || (firstDealer as number) < 0) return null;
  if ((firstDealer as number) > 3) return null;
  if (!Array.isArray(hands)) return null;

  const entries = parseEntries(hands);
  if (!entries) return null;

  const base: Pick<HeartsGame, 'players' | 'target' | 'moonRule' | 'firstDealer'> = {
    players: [players[0], players[1], players[2], players[3]],
    target,
    moonRule,
    firstDealer: firstDealer as PlayerIndex,
  };
  const ctx = buildContext(base);
  try {
    const rebuilt = rebuildHands(entries, ctx);
    return {
      id,
      startedAt,
      ...base,
      hands: rebuilt,
      status: deriveStatus(rebuilt, ctx, status === 'finished' ? 'finished' : 'inProgress'),
    };
  } catch {
    return null;
  }
}

/** Validates untrusted persisted data; anything unusable is dropped rather than thrown. */
export function sanitizePersistedState(raw: unknown): HeartsState {
  const empty: HeartsState = { currentGame: null, history: [] };
  if (!isObject(raw)) return empty;

  const history: HeartsGame[] = [];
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
export function migrateState(persisted: unknown, version: number): HeartsState {
  let state: unknown = persisted;
  switch (version) {
    // case 0: state = upgradeV0ToV1(state); falls through
    default:
      break;
  }
  return sanitizePersistedState(state);
}
