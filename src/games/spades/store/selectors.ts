import {
  computeBags,
  computeHandResults,
  computeResult,
  computeTotals,
  dealerOf,
  isGameOver,
  type GameContext,
  type GameResult,
  type HandRecord,
  type HandResult,
  type PlayerIndex,
} from '../engine';
import { buildContext } from './persistence';
import type { SpadesState } from './types';

const NO_HAND_RESULTS: HandResult[] = [];
const NO_TOTALS: [number, number] = [0, 0];
const NO_BAGS: [number, number] = [0, 0];

/** Memoizes by both source hands and setup, since each may affect the derived value. */
function memoByHands<T>(fn: (hands: readonly HandRecord[], ctx: GameContext) => T) {
  const cache = new WeakMap<readonly HandRecord[], WeakMap<GameContext, T>>();
  return (hands: readonly HandRecord[], ctx: GameContext): T => {
    let byContext = cache.get(hands);
    if (!byContext) {
      byContext = new WeakMap<GameContext, T>();
      cache.set(hands, byContext);
    }
    let value = byContext.get(ctx);
    if (value === undefined) {
      value = fn(hands, ctx);
      byContext.set(ctx, value);
    }
    return value;
  };
}

const handResultsOf = memoByHands<HandResult[]>(computeHandResults);
const totalsOf = memoByHands<[number, number]>(computeTotals);
const bagsOf = memoByHands<[number, number]>(computeBags);
const resultOf = memoByHands<GameResult>(computeResult);

type S = Pick<SpadesState, 'currentGame'>;

/** Stable per setup; null when there is no game. */
export const selectContext = (state: S): GameContext | null =>
  state.currentGame ? buildContext(state.currentGame) : null;

export const selectHandResults = (state: S): HandResult[] => {
  const game = state.currentGame;
  return game ? handResultsOf(game.hands, buildContext(game)) : NO_HAND_RESULTS;
};

export const selectTotals = (state: S): [number, number] => {
  const game = state.currentGame;
  return game ? totalsOf(game.hands, buildContext(game)) : NO_TOTALS;
};

export const selectBags = (state: S): [number, number] => {
  const game = state.currentGame;
  return game ? bagsOf(game.hands, buildContext(game)) : NO_BAGS;
};

export const selectResult = (state: S): GameResult | null => {
  const game = state.currentGame;
  return game ? resultOf(game.hands, buildContext(game)) : null;
};

/** Dealer for the next hand; null when there is no game. */
export const selectDealer = (state: S): PlayerIndex | null => {
  const game = state.currentGame;
  return game ? dealerOf(game.hands.length + 1, game.firstDealer) : null;
};

/** One-based number for the next hand; null when there is no game. */
export const selectHandNumber = (state: S): number | null =>
  state.currentGame ? state.currentGame.hands.length + 1 : null;

/** True when the engine says a hand has decided the game, not when it was finished early. */
export const selectIsGameOver = (state: S): boolean => {
  const game = state.currentGame;
  return game ? isGameOver(game.hands, buildContext(game)) : false;
};

/** True when a saved game is waiting to be resumed. */
export const selectHasSavedGame = (state: S): boolean => state.currentGame?.status === 'inProgress';
