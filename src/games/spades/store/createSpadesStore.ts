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
  validateDraftBids,
} from './persistence';
import type { ActionResult, SpadesGame, SpadesState, SpadesStore } from './types';

const OK: ActionResult = { ok: true };
const fail = (...errors: string[]): ActionResult => ({ ok: false, errors });

let idCounter = 0;
const newId = (): string =>
  `${Date.now().toString(36)}-${(idCounter++).toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const defaultName = (name: string, index: number): string => name.trim() || `Player ${index + 1}`;

/** Keeps history in sync with the game: present (newest first) only while the game is finished. */
function withHistory(history: SpadesGame[], game: SpadesGame | null): SpadesGame[] {
  if (!game) return history;
  const rest = history.filter((item) => item.id !== game.id);
  return game.status === 'finished' ? [game, ...rest].slice(0, MAX_HISTORY) : rest;
}

function toErrors(error: unknown): string[] {
  return error instanceof InvalidHandError ? error.errors : ['Could not score this hand.'];
}

export function createSpadesStore(storage: StateStorage) {
  return create<SpadesStore>()(
    persist(
      (set, get) => {
        const commit = (
          game: SpadesGame,
          hands: SpadesGame['hands'],
          requested = game.status,
          draftBids = game.draftBids,
        ) => {
          const next: SpadesGame = {
            ...game,
            hands,
            draftBids,
            status: deriveStatus(hands, buildContext(game), requested),
          };
          set((state) => ({ currentGame: next, history: withHistory(state.history, next) }));
        };

        const rebuild = (game: SpadesGame, entries: { id: string; input: HandInput }[]) => {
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

          startGame: ({ names, target, blindNil, firstDealer }) => {
            if (
              !Array.isArray(names) ||
              names.length !== PLAYER_COUNT ||
              !names.every((name) => typeof name === 'string')
            ) {
              return fail('Spades needs 4 players.');
            }
            if (target !== 500 && target !== 300 && target !== 200) {
              return fail('Choose a target of 500, 300 or 200.');
            }
            if (typeof blindNil !== 'boolean') return fail('Choose whether Blind Nil is enabled.');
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
                blindNil,
                firstDealer: firstDealer as PlayerIndex,
                hands: [],
                draftBids: null,
                status: 'inProgress',
              },
            });
            return OK;
          },

          saveDraftBids: (bids) => {
            const game = get().currentGame;
            if (!game) return fail('No game in progress.');
            if (game.status === 'finished') return fail('The game is already over.');
            const result = validateDraftBids(bids, game.blindNil);
            if (result.errors.length > 0) return fail(...result.errors);
            set({ currentGame: { ...game, draftBids: result.value } });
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
              commit(game, [...game.hands, record], game.status, null);
              return OK;
            } catch (error) {
              return fail(...toErrors(error));
            }
          },

          updateHand: (id, input) => {
            const game = get().currentGame;
            if (!game) return fail('No game in progress.');
            if (!game.hands.some((hand) => hand.id === id)) return fail('Hand not found.');
            return rebuild(
              game,
              game.hands.map((hand) => ({
                id: hand.id,
                input: hand.id === id ? input : hand.input,
              })),
            );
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
        partialize: (state): SpadesState => ({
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

export type SpadesStoreApi = ReturnType<typeof createSpadesStore>;
