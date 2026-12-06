import type { HandInput, HandRecord, MoonRule, PlayerIndex, TargetScore } from '../engine';

export type GameStatus = 'inProgress' | 'finished';

export type ActionResult = { ok: true } | { ok: false; errors: string[] };

export interface HeartsGame {
  id: string;
  startedAt: number;
  players: [string, string, string, string];
  target: TargetScore;
  moonRule: MoonRule;
  firstDealer: PlayerIndex;
  hands: HandRecord[];
  status: GameStatus;
}

export interface HeartsState {
  currentGame: HeartsGame | null;
  /** Most recent finished games, newest first. */
  history: HeartsGame[];
}

export interface StartGameOptions {
  names: readonly [string, string, string, string];
  target: TargetScore;
  moonRule: MoonRule;
  firstDealer: PlayerIndex;
}

export interface HeartsActions {
  /** Starts a new game, replacing any current one. */
  startGame: (options: StartGameOptions) => ActionResult;
  addHand: (input: HandInput) => ActionResult;
  updateHand: (id: string, input: HandInput) => ActionResult;
  undoLastHand: () => ActionResult;
  /** Ends the game now (also used to end early). Requires at least one hand. */
  finishGame: () => ActionResult;
  /** Discards the current game without recording it in history. */
  abandonGame: () => void;
  /** Resets everything, including history. */
  clear: () => void;
}

export type HeartsStore = HeartsState & HeartsActions;
