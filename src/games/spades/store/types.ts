import type { HandInput, HandRecord, PlayerIndex, SpadesTarget, BidKind } from '../engine';

export type GameStatus = 'inProgress' | 'finished';

export type ActionResult = { ok: true } | { ok: false; errors: string[] };

export interface DraftBid {
  kind: BidKind;
  bid: number;
}

export interface SpadesGame {
  id: string;
  startedAt: number;
  players: [string, string, string, string];
  target: SpadesTarget;
  blindNil: boolean;
  firstDealer: PlayerIndex;
  hands: HandRecord[];
  draftBids: (DraftBid | null)[] | null;
  status: GameStatus;
}

export interface SpadesState {
  currentGame: SpadesGame | null;
  /** Most recent finished games, newest first. */
  history: SpadesGame[];
}

export interface StartGameOptions {
  names: readonly [string, string, string, string];
  target: SpadesTarget;
  blindNil: boolean;
  firstDealer: PlayerIndex;
}

export interface SpadesActions {
  startGame: (options: StartGameOptions) => ActionResult;
  saveDraftBids: (bids: readonly (DraftBid | null)[] | null) => ActionResult;
  addHand: (input: HandInput) => ActionResult;
  updateHand: (id: string, input: HandInput) => ActionResult;
  undoLastHand: () => ActionResult;
  finishGame: () => ActionResult;
  abandonGame: () => void;
  clear: () => void;
}

export type SpadesStore = SpadesState & SpadesActions;
