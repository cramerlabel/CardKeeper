import type { StateStorage } from 'zustand/middleware';

import type { HandInput, PlayerHand } from '../engine';
import { createSpadesStore } from './createSpadesStore';
import { MAX_HISTORY, STORAGE_KEY, STORAGE_VERSION } from './persistence';
import {
  selectBags,
  selectContext,
  selectDealer,
  selectHandNumber,
  selectHandResults,
  selectHasSavedGame,
  selectIsGameOver,
  selectResult,
  selectTotals,
} from './selectors';
import type { DraftBid, StartGameOptions } from './types';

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
  target: 500,
  blindNil: true,
  firstDealer: 3,
};

const player = (kind: PlayerHand['kind'], bid: number, tricks: number): PlayerHand => ({
  kind,
  bid,
  tricks,
});

const exactContract: HandInput = [
  player('bid', 3, 3),
  player('bid', 3, 3),
  player('bid', 4, 4),
  player('bid', 3, 3),
];

const highTarget: HandInput = [
  player('blindNil', 0, 0),
  player('bid', 13, 13),
  player('blindNil', 0, 0),
  player('nil', 0, 0),
];

const floorHand: HandInput = [
  player('bid', 6, 0),
  player('bid', 1, 6),
  player('bid', 7, 0),
  player('bid', 1, 7),
];

async function setup<S extends StateStorage = ReturnType<typeof memoryStorage>>(
  storage: S = memoryStorage() as unknown as S,
) {
  const store = createSpadesStore(storage);
  await store.persist.rehydrate();
  return { store, storage };
}

describe('spadesStore', () => {
  it('starts a game with four trimmed or defaulted names and validated config', async () => {
    const { store } = await setup();
    expect(
      store.getState().startGame({
        ...setupOptions,
        names: ['  Ann ', ' ', 'Cy', ' Dee '],
        target: 300,
        blindNil: false,
        firstDealer: 2,
      }),
    ).toEqual({ ok: true });

    expect(store.getState().currentGame).toMatchObject({
      players: ['Ann', 'Player 2', 'Cy', 'Dee'],
      target: 300,
      blindNil: false,
      firstDealer: 2,
      hands: [],
      draftBids: null,
      status: 'inProgress',
    });
    expect(selectHasSavedGame(store.getState())).toBe(true);
  });

  it('rejects invalid setups without replacing the current state', async () => {
    const { store } = await setup();
    expect(
      store.getState().startGame({
        ...setupOptions,
        names: ['A', 'B'] as unknown as StartGameOptions['names'],
      }).ok,
    ).toBe(false);
    expect(store.getState().startGame({ ...setupOptions, target: 400 as 500 }).ok).toBe(false);
    expect(
      store.getState().startGame({ ...setupOptions, blindNil: 'yes' as unknown as boolean }).ok,
    ).toBe(false);
    expect(store.getState().startGame({ ...setupOptions, firstDealer: 4 as 3 }).ok).toBe(false);
    expect(store.getState().currentGame).toBeNull();
  });

  it('adds a hand and derives totals, bags, dealer and hand number', async () => {
    const { store } = await setup();
    store.getState().startGame(setupOptions);
    expect(selectDealer(store.getState())).toBe(3);
    expect(selectHandNumber(store.getState())).toBe(1);

    expect(store.getState().addHand(exactContract)).toEqual({ ok: true });

    const game = store.getState().currentGame!;
    expect(game.hands.map((hand) => hand.number)).toEqual([1]);
    expect(selectTotals(store.getState())).toEqual([70, 60]);
    expect(selectBags(store.getState())).toEqual([0, 0]);
    expect(selectHandResults(store.getState())).toEqual([
      expect.objectContaining({
        id: game.hands[0].id,
        number: 1,
        dealer: 3,
        input: exactContract,
      }),
    ]);
    expect(selectDealer(store.getState())).toBe(0);
    expect(selectHandNumber(store.getState())).toBe(2);
  });

  it('saves, replaces and clears valid bid drafts', async () => {
    const { store } = await setup();
    expect(store.getState().saveDraftBids(null).ok).toBe(false);
    store.getState().startGame(setupOptions);

    const draft: (DraftBid | null)[] = [
      { kind: 'bid', bid: 4 },
      { kind: 'nil', bid: 0 },
      null,
      { kind: 'blindNil', bid: 0 },
    ];
    expect(store.getState().saveDraftBids(draft)).toEqual({ ok: true });
    expect(store.getState().currentGame!.draftBids).toEqual(draft);

    expect(store.getState().saveDraftBids(null)).toEqual({ ok: true });
    expect(store.getState().currentGame!.draftBids).toBeNull();
  });

  it('rejects invalid drafts and disabled Blind Nil without changing saved bids', async () => {
    const { store } = await setup();
    store.getState().startGame({ ...setupOptions, blindNil: false });
    const valid: (DraftBid | null)[] = [
      { kind: 'bid', bid: 2 },
      { kind: 'nil', bid: 0 },
      null,
      { kind: 'bid', bid: 1 },
    ];
    store.getState().saveDraftBids(valid);

    expect(
      store.getState().saveDraftBids([{ kind: 'blindNil', bid: 0 }, null, null, null]).ok,
    ).toBe(false);
    expect(store.getState().saveDraftBids([{ kind: 'bid', bid: 0 }, null, null, null]).ok).toBe(
      false,
    );
    expect(store.getState().saveDraftBids([null, null, null]).ok).toBe(false);
    expect(store.getState().currentGame!.draftBids).toEqual(valid);
  });

  it('clears saved draft bids only after a hand is added successfully', async () => {
    const { store } = await setup();
    store.getState().startGame(setupOptions);
    const draft = [{ kind: 'bid', bid: 3 }, null, null, null] as const;
    store.getState().saveDraftBids(draft);

    expect(store.getState().addHand(exactContract.slice(0, 3) as unknown as HandInput).ok).toBe(
      false,
    );
    expect(store.getState().currentGame!.draftBids).toEqual(draft);

    store.getState().addHand(exactContract);
    expect(store.getState().currentGame!.draftBids).toBeNull();
  });

  it('returns user-presentable errors for invalid actions', async () => {
    const { store } = await setup();
    expect(store.getState().addHand(exactContract).ok).toBe(false);
    expect(store.getState().undoLastHand().ok).toBe(false);
    expect(store.getState().updateHand('missing', exactContract).ok).toBe(false);
    expect(store.getState().finishGame().ok).toBe(false);

    store.getState().startGame(setupOptions);
    const bad = store
      .getState()
      .addHand([player('bid', 0, 3), exactContract[1], exactContract[2], exactContract[3]]);
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.errors[0]).toContain('whole number');
    expect(store.getState().currentGame!.hands).toHaveLength(0);
    expect(store.getState().updateHand('missing', exactContract).ok).toBe(false);
    expect(store.getState().undoLastHand().ok).toBe(false);
    expect(store.getState().finishGame().ok).toBe(false);
  });

  it('edits and undoes hands by rebuilding their inputs', async () => {
    const { store } = await setup();
    store.getState().startGame(setupOptions);
    store.getState().addHand(exactContract);
    store.getState().addHand(exactContract);
    const [first, second] = store.getState().currentGame!.hands;

    expect(store.getState().updateHand(first.id, floorHand)).toEqual({ ok: true });
    expect(store.getState().currentGame!.hands.map((hand) => [hand.id, hand.number])).toEqual([
      [first.id, 1],
      [second.id, 2],
    ]);
    expect(selectTotals(store.getState())).toEqual([-60, -9]);

    const beforeInvalidEdit = store.getState().currentGame;
    expect(
      store.getState().updateHand(first.id, exactContract.slice(0, 3) as unknown as HandInput).ok,
    ).toBe(false);
    expect(store.getState().currentGame).toBe(beforeInvalidEdit);

    expect(store.getState().undoLastHand()).toEqual({ ok: true });
    expect(store.getState().currentGame!.hands.map((hand) => hand.id)).toEqual([first.id]);
    expect(selectTotals(store.getState())).toEqual([-130, -69]);
  });

  it('auto-finishes on target and reopens after an edit removes the deciding outcome', async () => {
    const { store } = await setup();
    store.getState().startGame({ ...setupOptions, target: 200 });
    store.getState().addHand(highTarget);
    const deciding = store.getState().currentGame!.hands[0];

    expect(store.getState().currentGame!.status).toBe('finished');
    expect(store.getState().history.map((game) => game.id)).toEqual([
      store.getState().currentGame!.id,
    ]);
    expect(selectIsGameOver(store.getState())).toBe(true);
    expect(selectResult(store.getState())).toMatchObject({ winner: 0, reason: 'target' });
    expect(store.getState().addHand(exactContract).ok).toBe(false);
    expect(store.getState().saveDraftBids(null).ok).toBe(false);
    expect(selectHasSavedGame(store.getState())).toBe(false);

    expect(store.getState().updateHand(deciding.id, exactContract)).toEqual({ ok: true });
    expect(store.getState().currentGame!.status).toBe('inProgress');
    expect(store.getState().history).toEqual([]);
    expect(store.getState().addHand(exactContract)).toEqual({ ok: true });
  });

  it('auto-finishes when a team crosses the floor', async () => {
    const { store } = await setup();
    store.getState().startGame({ ...setupOptions, target: 500 });
    store.getState().addHand(floorHand);
    store.getState().addHand(floorHand);

    expect(store.getState().currentGame!.status).toBe('finished');
    expect(selectTotals(store.getState())).toEqual([-260, -138]);
    expect(selectResult(store.getState())).toMatchObject({
      winner: 1,
      reason: 'floor',
      margin: 122,
    });
  });

  it('reopens an auto-finished game after undoing its deciding hand', async () => {
    const { store } = await setup();
    store.getState().startGame({ ...setupOptions, target: 200 });
    store.getState().addHand(highTarget);
    expect(store.getState().currentGame!.status).toBe('finished');

    expect(store.getState().undoLastHand()).toEqual({ ok: true });
    expect(store.getState().currentGame!.hands).toEqual([]);
    expect(store.getState().currentGame!.status).toBe('inProgress');
    expect(store.getState().history).toEqual([]);
  });

  it('truncates later tampered hands after a rebuilt deciding hand', async () => {
    const { store } = await setup();
    store.getState().startGame({ ...setupOptions, target: 200 });
    store.getState().addHand(highTarget);
    const finished = store.getState().currentGame!;
    store.setState({
      currentGame: {
        ...finished,
        status: 'inProgress',
        hands: [
          ...finished.hands,
          { id: 'later', number: 99, input: exactContract.slice(0, 3) as unknown as HandInput },
        ],
      },
    });

    expect(store.getState().updateHand(finished.hands[0].id, highTarget)).toEqual({ ok: true });
    expect(store.getState().currentGame!.hands.map((hand) => hand.id)).toEqual([
      finished.hands[0].id,
    ]);
    expect(store.getState().currentGame!.status).toBe('finished');
  });

  it('can finish early, abandon a game and clear all state', async () => {
    const { store } = await setup();
    store.getState().startGame(setupOptions);
    store.getState().addHand(exactContract);
    expect(store.getState().finishGame()).toEqual({ ok: true });
    expect(store.getState().currentGame!.status).toBe('finished');
    expect(selectIsGameOver(store.getState())).toBe(false);
    expect(selectResult(store.getState())).toMatchObject({ winner: null, reason: null, margin: 0 });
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
      store.getState().addHand(exactContract);
      store.getState().finishGame();
    }
    expect(store.getState().history).toHaveLength(MAX_HISTORY);
    expect(store.getState().history[0].players[0]).toBe(`A${MAX_HISTORY + 4}`);
  });

  it('restores an in-progress game and recomputes from its hand inputs', async () => {
    const storage = memoryStorage();
    const first = await setup(storage);
    first.store.getState().startGame(setupOptions);
    first.store.getState().addHand(exactContract);
    const saved = first.store.getState().currentGame;

    const second = await setup(storage);
    expect(second.store.getState().currentGame).toEqual(saved);
    expect(selectHasSavedGame(second.store.getState())).toBe(true);
    expect(selectTotals(second.store.getState())).toEqual([70, 60]);
    expect(second.store.getState().addHand(exactContract)).toEqual({ ok: true });
  });

  it('starts empty when persisted state is corrupt or malformed', async () => {
    const wrap = (state: unknown, version = STORAGE_VERSION) => JSON.stringify({ state, version });
    const valid = {
      id: 'game',
      startedAt: 1,
      players: ['A', 'B', 'C', 'D'],
      target: 500,
      blindNil: true,
      firstDealer: 0,
      hands: [],
      draftBids: null,
      status: 'inProgress',
    };
    const bad = [
      '{not json',
      'null',
      wrap(null),
      wrap({ currentGame: 'oops' }),
      wrap({ currentGame: { ...valid, id: '' } }),
      wrap({ currentGame: { ...valid, startedAt: 'now' } }),
      wrap({ currentGame: { ...valid, players: ['A', 'B', 'C'] } }),
      wrap({ currentGame: { ...valid, players: ['A', 'B', 'C', 4] } }),
      wrap({ currentGame: { ...valid, target: 400 } }),
      wrap({ currentGame: { ...valid, blindNil: 'yes' } }),
      wrap({ currentGame: { ...valid, firstDealer: 4 } }),
      wrap({ currentGame: { ...valid, hands: 'none' } }),
      wrap({
        currentGame: {
          ...valid,
          hands: [{ id: 'h', input: exactContract.slice(0, 3) }],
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

  it('drops a bad persisted draft while keeping an otherwise valid game', async () => {
    const { store } = await setup(
      memoryStorage({
        [STORAGE_KEY]: JSON.stringify({
          state: {
            currentGame: {
              id: 'game',
              startedAt: 1,
              players: ['A', 'B', 'C', 'D'],
              target: 500,
              blindNil: false,
              firstDealer: 0,
              hands: [{ id: 'h1', number: 1, input: exactContract }],
              draftBids: [{ kind: 'blindNil', bid: 0 }, null, null, { kind: 'bid', bid: 1 }],
              status: 'inProgress',
            },
            history: [],
          },
          version: STORAGE_VERSION,
        }),
      }),
    );

    expect(store.getState().currentGame).toMatchObject({
      id: 'game',
      draftBids: null,
      status: 'inProgress',
    });
    expect(selectTotals(store.getState())).toEqual([70, 60]);
  });

  it('drops unusable and unfinished history games during hydration', async () => {
    const historyGame = (id: string, status: string) => ({
      id,
      startedAt: 1,
      players: ['A', 'B', 'C', 'D'],
      target: 500,
      blindNil: true,
      firstDealer: 0,
      hands: [{ id: `${id}-hand`, number: 1, input: exactContract }],
      draftBids: null,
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
          version: STORAGE_VERSION,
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
    expect(store.getState().addHand(exactContract).ok).toBe(true);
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
        target: 200,
        blindNil: true,
        firstDealer: 0,
        status: 'inProgress',
        extra: 'ignored',
        hands: [
          { id: 'h1', number: 9, input: highTarget, points: [999, 0] },
          { id: 'h2', number: 4, input: exactContract.slice(0, 3), raw: [999, 0] },
        ],
        draftBids: null,
      },
      history: [],
    };
    const { store } = await setup(
      memoryStorage({ [STORAGE_KEY]: JSON.stringify({ state: stored, version: 0 }) }),
    );
    const game = store.getState().currentGame!;
    expect(game.hands.map((hand) => [hand.id, hand.number])).toEqual([['h1', 1]]);
    expect(game.hands[0]).not.toHaveProperty('points');
    expect(game).not.toHaveProperty('extra');
    expect(game.status).toBe('finished');
    expect(selectTotals(store.getState())).toEqual([400, 230]);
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
    expect(selectBags(empty)).toBe(selectBags(empty));
    expect(selectResult(empty)).toBeNull();
    expect(selectContext(empty)).toBeNull();
    expect(selectDealer(empty)).toBeNull();
    expect(selectHandNumber(empty)).toBeNull();

    store.getState().startGame(setupOptions);
    store.getState().addHand(exactContract);
    const active = store.getState();
    expect(selectHandResults(active)).toBe(selectHandResults(active));
    expect(selectTotals(active)).toBe(selectTotals(active));
    expect(selectBags(active)).toBe(selectBags(active));
    expect(selectResult(active)).toBe(selectResult(active));
    expect(selectContext(active)).toBe(selectContext(active));

    store.getState().finishGame();
    const finished = store.getState();
    expect(finished).not.toBe(active);
    expect(selectHandResults(finished)).toBe(selectHandResults(active));
    expect(selectTotals(finished)).toBe(selectTotals(active));
    expect(selectBags(finished)).toBe(selectBags(active));
    expect(selectResult(finished)).toBe(selectResult(active));
    expect(selectContext(finished)).toBe(selectContext(active));

    store.getState().updateHand(finished.currentGame!.hands[0].id, floorHand);
    expect(selectHandResults(store.getState())).not.toBe(selectHandResults(finished));
    expect(selectTotals(store.getState())).not.toBe(selectTotals(finished));
    expect(selectBags(store.getState())).not.toBe(selectBags(finished));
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
      config: { target: 500, blindNilEnabled: true },
    });
  });
});
