import type { StateStorage } from 'zustand/middleware';

import type { HandInput, PlayerIndex } from '../engine';
import { createHeartsStore } from './createHeartsStore';
import { MAX_HISTORY, STORAGE_KEY, STORAGE_VERSION } from './persistence';
import {
  selectContext,
  selectDealer,
  selectHandNumber,
  selectHandResults,
  selectHasSavedGame,
  selectIsGameOver,
  selectPassDirection,
  selectResult,
  selectTotals,
} from './selectors';
import type { StartGameOptions } from './types';

function memoryStorage(initial: Record<string, string> = {}): StateStorage & {
  data: Record<string, string>;
} {
  const data = { ...initial };
  return {
    data,
    getItem: async (key) => data[key] ?? null,
    setItem: async (key, value) => {
      data[key] = value;
    },
    removeItem: async (key) => {
      delete data[key];
    },
  };
}

const setupOptions: StartGameOptions = {
  names: ['Ann', 'Bob', 'Cy', 'Dee'],
  target: 100,
  moonRule: 'othersAdd',
  firstDealer: 3,
};

const normal: HandInput = { hearts: [5, 4, 3, 1], queen: 2 };

const moon = (shooter: PlayerIndex): HandInput => {
  const hearts: [number, number, number, number] = [0, 0, 0, 0];
  hearts[shooter] = 13;
  return { hearts, queen: shooter };
};

async function setup<S extends StateStorage = ReturnType<typeof memoryStorage>>(
  storage: S = memoryStorage() as unknown as S,
) {
  const store = createHeartsStore(storage);
  await store.persist.rehydrate();
  return { store, storage };
}

describe('heartsStore', () => {
  it('starts a game with four trimmed or defaulted names and validated config', async () => {
    const { store } = await setup();
    expect(
      store.getState().startGame({
        ...setupOptions,
        names: ['  Ann ', ' ', 'Cy', ' Dee '],
        target: 150,
        moonRule: 'shooterSubtracts',
        firstDealer: 2,
      }),
    ).toEqual({ ok: true });

    expect(store.getState().currentGame).toMatchObject({
      players: ['Ann', 'Player 2', 'Cy', 'Dee'],
      target: 150,
      moonRule: 'shooterSubtracts',
      firstDealer: 2,
      hands: [],
      status: 'inProgress',
    });
    expect(selectHasSavedGame(store.getState())).toBe(true);
  });

  it('rejects invalid setups without replacing the current state', async () => {
    const { store } = await setup();
    expect(
      store.getState().startGame({
        ...setupOptions,
        names: ['A', 'B'] as unknown as typeof setupOptions.names,
      }).ok,
    ).toBe(false);
    expect(store.getState().startGame({ ...setupOptions, target: 75 as 100 }).ok).toBe(false);
    expect(
      store.getState().startGame({ ...setupOptions, moonRule: 'nope' as 'othersAdd' }).ok,
    ).toBe(false);
    expect(store.getState().startGame({ ...setupOptions, firstDealer: 4 as 3 }).ok).toBe(false);
    expect(store.getState().currentGame).toBeNull();
  });

  it('adds a hand and derives totals, dealer, hand number and pass direction', async () => {
    const { store } = await setup();
    store.getState().startGame(setupOptions);
    expect(selectDealer(store.getState())).toBe(3);
    expect(selectHandNumber(store.getState())).toBe(1);
    expect(selectPassDirection(store.getState())).toBe('left');

    expect(store.getState().addHand(normal)).toEqual({ ok: true });

    const game = store.getState().currentGame!;
    expect(game.hands.map((hand) => hand.number)).toEqual([1]);
    expect(selectTotals(store.getState())).toEqual([5, 4, 16, 1]);
    expect(selectHandResults(store.getState())).toEqual([
      expect.objectContaining({
        id: game.hands[0].id,
        number: 1,
        dealer: 3,
        pass: 'left',
        queen: 2,
        raw: [5, 4, 16, 1],
        points: [5, 4, 16, 1],
        totalsAfter: [5, 4, 16, 1],
      }),
    ]);
    expect(selectDealer(store.getState())).toBe(0);
    expect(selectHandNumber(store.getState())).toBe(2);
    expect(selectPassDirection(store.getState())).toBe('right');
  });

  it('returns errors for actions without a game, invalid hands and missing hand ids', async () => {
    const { store } = await setup();
    expect(store.getState().addHand(normal).ok).toBe(false);
    expect(store.getState().undoLastHand().ok).toBe(false);
    expect(store.getState().updateHand('missing', normal).ok).toBe(false);
    expect(store.getState().finishGame().ok).toBe(false);

    store.getState().startGame(setupOptions);
    const bad = store.getState().addHand({ hearts: [1, 2, 3, 4], queen: 8 as 0 });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.errors).toHaveLength(2);
    expect(store.getState().currentGame!.hands).toHaveLength(0);
    expect(store.getState().updateHand('missing', normal).ok).toBe(false);
    expect(store.getState().undoLastHand().ok).toBe(false);
    expect(store.getState().finishGame().ok).toBe(false);
  });

  it('edits and undoes hands by rebuilding their inputs', async () => {
    const { store } = await setup();
    store.getState().startGame(setupOptions);
    store.getState().addHand(normal);
    store.getState().addHand(normal);
    const [first, second] = store.getState().currentGame!.hands;

    expect(store.getState().updateHand(first.id, moon(0))).toEqual({ ok: true });
    expect(store.getState().currentGame!.hands.map((hand) => [hand.id, hand.number])).toEqual([
      [first.id, 1],
      [second.id, 2],
    ]);
    expect(selectTotals(store.getState())).toEqual([5, 30, 42, 27]);

    const beforeInvalidEdit = store.getState().currentGame;
    expect(
      store.getState().updateHand(first.id, {
        hearts: [14, 0, 0, 0],
        queen: 0,
      }).ok,
    ).toBe(false);
    expect(store.getState().currentGame).toBe(beforeInvalidEdit);

    expect(store.getState().undoLastHand()).toEqual({ ok: true });
    expect(store.getState().currentGame!.hands.map((hand) => hand.id)).toEqual([first.id]);
    expect(selectTotals(store.getState())).toEqual([0, 26, 26, 26]);
  });

  it('keeps playing on a tied low score, then auto-finishes when the low becomes unique', async () => {
    const { store } = await setup();
    store.getState().startGame({ ...setupOptions, target: 50 });
    store.getState().addHand(moon(0));
    store.getState().addHand(moon(1));

    expect(selectTotals(store.getState())).toEqual([26, 26, 52, 52]);
    expect(selectIsGameOver(store.getState())).toBe(false);
    expect(store.getState().currentGame!.status).toBe('inProgress');
    expect(store.getState().history).toEqual([]);

    store.getState().addHand(moon(0));
    const game = store.getState().currentGame!;
    expect(selectTotals(store.getState())).toEqual([26, 52, 78, 78]);
    expect(game.status).toBe('finished');
    expect(selectIsGameOver(store.getState())).toBe(true);
    expect(selectResult(store.getState())).toMatchObject({ winner: 0, margin: 26 });
    expect(store.getState().history.map((item) => item.id)).toEqual([game.id]);
    expect(store.getState().addHand(normal).ok).toBe(false);
    expect(selectHasSavedGame(store.getState())).toBe(false);
  });

  it('reopens an auto-finished game after an edit removes the deciding outcome', async () => {
    const { store } = await setup();
    store.getState().startGame({ ...setupOptions, target: 50 });
    store.getState().addHand(moon(0));
    store.getState().addHand(moon(0));
    const [, deciding] = store.getState().currentGame!.hands;
    expect(store.getState().currentGame!.status).toBe('finished');
    expect(store.getState().history).toHaveLength(1);

    expect(store.getState().updateHand(deciding.id, moon(1))).toEqual({ ok: true });
    expect(store.getState().currentGame!.status).toBe('inProgress');
    expect(store.getState().history).toHaveLength(0);
    expect(selectTotals(store.getState())).toEqual([26, 26, 52, 52]);
    expect(store.getState().addHand(normal).ok).toBe(true);
  });

  it('truncates tampered later hands after rebuilding a deciding hand', async () => {
    const { store } = await setup();
    store.getState().startGame({ ...setupOptions, target: 50 });
    store.getState().addHand(moon(0));
    store.getState().addHand(moon(0));
    const finished = store.getState().currentGame!;
    store.setState({
      currentGame: {
        ...finished,
        status: 'inProgress',
        hands: [
          ...finished.hands,
          { id: 'later', number: 99, input: { hearts: [1, 2, 3, 7], queen: 0 } },
        ],
      },
    });

    expect(store.getState().updateHand(finished.hands[0].id, moon(0))).toEqual({ ok: true });
    expect(store.getState().currentGame!.hands.map((hand) => hand.id)).toEqual([
      finished.hands[0].id,
      finished.hands[1].id,
    ]);
    expect(store.getState().currentGame!.hands.map((hand) => hand.number)).toEqual([1, 2]);
    expect(store.getState().currentGame!.status).toBe('finished');
  });

  it('can finish a game early, abandon it and clear all state', async () => {
    const { store } = await setup();
    store.getState().startGame(setupOptions);
    store.getState().addHand(normal);
    expect(store.getState().finishGame()).toEqual({ ok: true });
    expect(store.getState().currentGame!.status).toBe('finished');
    expect(selectIsGameOver(store.getState())).toBe(false);
    expect(selectResult(store.getState())).toMatchObject({ winner: null, margin: 0 });
    expect(store.getState().history).toHaveLength(1);

    store.getState().startGame(setupOptions);
    store.getState().abandonGame();
    expect(store.getState().currentGame).toBeNull();
    expect(store.getState().history).toHaveLength(1);
    store.getState().clear();
    expect(store.getState().currentGame).toBeNull();
    expect(store.getState().history).toEqual([]);
  });

  it('keeps only the most recent 20 finished games', async () => {
    const { store } = await setup();
    for (let index = 0; index < MAX_HISTORY + 5; index++) {
      store.getState().startGame({
        ...setupOptions,
        names: [`A${index}`, 'B', 'C', 'D'],
      });
      store.getState().addHand(normal);
      store.getState().finishGame();
    }
    expect(store.getState().history).toHaveLength(MAX_HISTORY);
    expect(store.getState().history[0].players[0]).toBe(`A${MAX_HISTORY + 4}`);
  });

  it('restores an in-progress game and recomputes from its hand inputs', async () => {
    const storage = memoryStorage();
    const first = await setup(storage);
    first.store.getState().startGame(setupOptions);
    first.store.getState().addHand(normal);
    const saved = first.store.getState().currentGame;

    const second = await setup(storage);
    expect(second.store.getState().currentGame).toEqual(saved);
    expect(selectHasSavedGame(second.store.getState())).toBe(true);
    expect(selectTotals(second.store.getState())).toEqual([5, 4, 16, 1]);
    expect(second.store.getState().addHand(normal)).toEqual({ ok: true });
  });

  it('starts empty when persisted state is corrupt or malformed', async () => {
    const wrap = (state: unknown, version = 1) => JSON.stringify({ state, version });
    const valid = {
      id: 'game',
      startedAt: 1,
      players: ['A', 'B', 'C', 'D'],
      target: 100,
      moonRule: 'othersAdd',
      firstDealer: 0,
      hands: [],
      status: 'inProgress',
    };
    const bad = [
      '{not json',
      'null',
      wrap(null),
      wrap({ currentGame: 'oops' }),
      wrap({ currentGame: { ...valid, id: '' } }),
      wrap({ currentGame: { ...valid, players: ['A', 'B', 'C'] } }),
      wrap({ currentGame: { ...valid, players: ['A', 'B', 'C', 4] } }),
      wrap({ currentGame: { ...valid, target: 75 } }),
      wrap({ currentGame: { ...valid, moonRule: 'none' } }),
      wrap({ currentGame: { ...valid, firstDealer: 4 } }),
      wrap({ currentGame: { ...valid, hands: 'none' } }),
      wrap({
        currentGame: {
          ...valid,
          hands: [{ id: 'h', input: { hearts: [13, 0, 0], queen: 0 } }],
        },
      }),
      wrap({
        currentGame: {
          ...valid,
          hands: [{ id: 'h', input: { hearts: [13, 0, 0, 0], queen: 7 } }],
        },
      }),
    ];

    for (const raw of bad) {
      const { store } = await setup(memoryStorage({ [STORAGE_KEY]: raw }));
      expect(store.persist.hasHydrated()).toBe(true);
      expect(store.getState().currentGame).toBeNull();
      expect(store.getState().history).toEqual([]);
      expect(store.getState().startGame(setupOptions).ok).toBe(true);
    }
  });

  it('drops unusable and unfinished history games during hydration', async () => {
    const historyGame = (id: string, status: string) => ({
      id,
      startedAt: 1,
      players: ['A', 'B', 'C', 'D'],
      target: 100,
      moonRule: 'othersAdd',
      firstDealer: 0,
      hands: [{ id: `${id}-hand`, number: 1, input: normal }],
      status,
    });
    const { store } = await setup(
      memoryStorage({
        [STORAGE_KEY]: JSON.stringify({
          state: {
            currentGame: null,
            history: [
              historyGame('finished', 'finished'),
              historyGame('unfinished', 'inProgress'),
              { bad: true },
              5,
            ],
          },
          version: 1,
        }),
      }),
    );
    expect(store.getState().history.map((game) => game.id)).toEqual(['finished']);
  });

  it('survives a storage backend that throws while reading or writing', async () => {
    const broken: StateStorage = {
      getItem: async () => {
        throw new Error('read failed');
      },
      setItem: async () => {
        throw new Error('write failed');
      },
      removeItem: async () => {},
    };
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { store } = await setup(broken);
    expect(store.persist.hasHydrated()).toBe(true);
    expect(store.getState().startGame(setupOptions).ok).toBe(true);
    expect(store.getState().addHand(normal).ok).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('rebuilds hand-edited persisted games and accepts old version data', async () => {
    const stored = {
      currentGame: {
        id: 'game',
        startedAt: 1,
        players: ['A', 'B', 'C', 'D'],
        target: 50,
        moonRule: 'othersAdd',
        firstDealer: 0,
        status: 'inProgress',
        extra: 'ignored',
        hands: [
          { id: 'h1', number: 9, input: moon(0), points: [999, 0, 0, 0] },
          { id: 'h2', number: 4, input: moon(0), raw: [999, 0, 0, 0] },
          { id: 'h3', number: 2, input: normal },
        ],
      },
      history: [],
    };
    const { store } = await setup(
      memoryStorage({ [STORAGE_KEY]: JSON.stringify({ state: stored, version: 0 }) }),
    );
    const game = store.getState().currentGame!;
    expect(game.hands.map((hand) => [hand.id, hand.number])).toEqual([
      ['h1', 1],
      ['h2', 2],
    ]);
    expect(game.hands[0]).not.toHaveProperty('points');
    expect(game).not.toHaveProperty('extra');
    expect(game.status).toBe('finished');
    expect(selectTotals(store.getState())).toEqual([0, 52, 52, 52]);
  });

  it('writes only serializable state to the configured storage key', async () => {
    const { store, storage } = await setup();
    store.getState().startGame(setupOptions);
    const parsed = JSON.parse(storage.data[STORAGE_KEY]);
    expect(parsed.version).toBe(STORAGE_VERSION);
    expect(parsed.state.currentGame.players).toEqual(setupOptions.names);
    expect(parsed.state.startGame).toBeUndefined();
  });

  it('returns referentially stable selector results', async () => {
    const { store } = await setup();
    const empty = store.getState();
    expect(selectHandResults(empty)).toBe(selectHandResults(empty));
    expect(selectTotals(empty)).toBe(selectTotals(empty));
    expect(selectResult(empty)).toBeNull();
    expect(selectContext(empty)).toBeNull();
    expect(selectDealer(empty)).toBeNull();
    expect(selectHandNumber(empty)).toBeNull();
    expect(selectPassDirection(empty)).toBeNull();

    store.getState().startGame(setupOptions);
    store.getState().addHand(normal);
    const active = store.getState();
    expect(selectHandResults(active)).toBe(selectHandResults(active));
    expect(selectTotals(active)).toBe(selectTotals(active));
    expect(selectResult(active)).toBe(selectResult(active));
    expect(selectContext(active)).toBe(selectContext(active));

    store.getState().finishGame();
    const finished = store.getState();
    expect(finished).not.toBe(active);
    expect(selectHandResults(finished)).toBe(selectHandResults(active));
    expect(selectTotals(finished)).toBe(selectTotals(active));
    expect(selectResult(finished)).toBe(selectResult(active));
    expect(selectContext(finished)).toBe(selectContext(active));

    store.getState().updateHand(finished.currentGame!.hands[0].id, moon(0));
    expect(selectHandResults(store.getState())).not.toBe(selectHandResults(finished));
    expect(selectTotals(store.getState())).not.toBe(selectTotals(finished));
    expect(selectResult(store.getState())).not.toBe(selectResult(finished));
  });

  it('shares stable context for identical game setups', async () => {
    const { store } = await setup();
    store.getState().startGame(setupOptions);
    const ctx = selectContext(store.getState());
    store.getState().startGame(setupOptions);
    expect(selectContext(store.getState())).toBe(ctx);
    expect(ctx).toMatchObject({
      firstDealer: 3,
      config: { target: 100, moonRule: 'othersAdd' },
    });
  });
});
