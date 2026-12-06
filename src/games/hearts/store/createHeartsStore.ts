import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

import { createSafeStorage } from '@/storage/safeStorage';

import {
  InvalidHandError,
  PLAYER_COUNT,
  createHandRecord,
  rebuildHands,
  type HandInput,
  type PlayerIndex,
} from '../engine';
import {
  MAX_HISTORY,
  STORAGE_KEY,
  STORAGE_VERSION,
  buildContext,
  deriveStatus,
  migrateState,
  sanitizePersistedState,
} from './persistence';
import type { ActionResult, HeartsGame, HeartsState, HeartsStore } from './types';

const OK: ActionResult = { ok: true };
const fail = (...errors: string[]): ActionResult => ({ ok: false, errors });

let idCounter = 0;
const newId = (): string =>
  `${Date.now().toString(36)}-${(idCounter++).toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const defaultName = (name: string, index: number): string => name.trim() || `Player ${index + 1}`;

/** Keeps history in sync with the game: present (newest first) only while the game is finished. */
function withHistory(history: HeartsGame[], game: HeartsGame | null): HeartsGame[] {
  if (!game) return history;
  const rest = history.filter((item) => item.id !== game.id);
  return game.status === 'finished' ? [game, ...rest].slice(0, MAX_HISTORY) : rest;
}

function toErrors(error: unknown): string[] {
  return error instanceof InvalidHandError ? error.errors : ['Could not score this hand.'];
}

export function createHeartsStore(storage: StateStorage) {
  return create<HeartsStore>()(
    persist(
      (set, get) => {
        /** Applies a new hand list to the current game, re-deriving status and history. */
        const commit = (game: HeartsGame, hands: HeartsGame['hands'], requested = game.status) => {
          const next: HeartsGame = {
            ...game,
            hands,
            status: deriveStatus(hands, buildContext(game), requested),
          };
          set((state) => ({ currentGame: next, history: withHistory(state.history, next) }));
        };

        /** Rebuilds all hands (renumbering, truncating after a deciding hand) from edited entries. */
        const rebuild = (game: HeartsGame, entries: { id: string; input: HandInput }[]) => {
          try {
            commit(game, rebuildHands(entries, buildContext(game)), 'inProgress');
            return OK;
          } catch (error) {
            return fail(...toErrors(error));
          }
        };

        return {
          currentGame: null,
          history: [],

          startGame: ({ names, target, moonRule, firstDealer }) => {
            if (!Array.isArray(names) || names.length !== PLAYER_COUNT) {
              return fail('Hearts needs 4 players.');
            }
            if (target !== 50 && target !== 100 && target !== 150) {
              return fail('Choose a target of 50, 100 or 150.');
            }
            if (moonRule !== 'othersAdd' && moonRule !== 'shooterSubtracts') {
              return fail('Choose how shooting the moon is scored.');
            }
            if (!Number.isInteger(firstDealer) || firstDealer < 0 || firstDealer >= PLAYER_COUNT) {
              return fail('Choose a valid first dealer.');
            }
            set({
              currentGame: {
                id: newId(),
                startedAt: Date.now(),
                players: [
                  defaultName(names[0], 0),
                  defaultName(names[1], 1),
                  defaultName(names[2], 2),
                  defaultName(names[3], 3),
                ],
                target,
                moonRule,
                firstDealer: firstDealer as PlayerIndex,
                hands: [],
                status: 'inProgress',
              },
            });
            return OK;
          },

          addHand: (input) => {
            const game = get().currentGame;
            if (!game) return fail('No game in progress.');
            if (game.status === 'finished') return fail('The game is already over.');
            try {
              const record = createHandRecord(
                newId(),
                game.hands.length + 1,
                input,
                buildContext(game).config,
              );
              commit(game, [...game.hands, record]);
              return OK;
            } catch (error) {
              return fail(...toErrors(error));
            }
          },

          updateHand: (id, input) => {
            const game = get().currentGame;
            if (!game) return fail('No game in progress.');
            if (!game.hands.some((hand) => hand.id === id)) return fail('Hand not found.');
            const entries = game.hands.map((hand) => ({
              id: hand.id,
              input: hand.id === id ? input : hand.input,
            }));
            return rebuild(game, entries);
          },

          undoLastHand: () => {
            const game = get().currentGame;
            if (!game) return fail('No game in progress.');
            if (game.hands.length === 0) return fail('No hands to undo.');
            return rebuild(
              game,
              game.hands.slice(0, -1).map((hand) => ({ id: hand.id, input: hand.input })),
            );
          },

          finishGame: () => {
            const game = get().currentGame;
            if (!game) return fail('No game in progress.');
            if (game.hands.length === 0) return fail('Play at least one hand first.');
            commit(game, game.hands, 'finished');
            return OK;
          },

          abandonGame: () => set({ currentGame: null }),

          clear: () => set({ currentGame: null, history: [] }),
        };
      },
      {
        name: STORAGE_KEY,
        version: STORAGE_VERSION,
        storage: createJSONStorage(() => createSafeStorage(storage)),
        partialize: (state): HeartsState => ({
          currentGame: state.currentGame,
          history: state.history,
        }),
        migrate: (persisted, version) => migrateState(persisted, version),
        // Always validate hydrated data so corrupt or hand-edited storage cannot crash the app.
        merge: (persisted, current) => ({ ...current, ...sanitizePersistedState(persisted) }),
      },
    ),
  );
}

export type HeartsStoreApi = ReturnType<typeof createHeartsStore>;
