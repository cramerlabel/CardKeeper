export {
  BID_KIND_LABELS,
  MAX_BID,
  PLAYER_COUNT,
  TARGET_OPTIONS,
  TRICKS_PER_HAND,
  getConfig,
} from './config';
export type { TargetOption } from './config';
export {
  ERROR_BID_KIND,
  ERROR_BID_RANGE,
  ERROR_BLIND_NIL_DISABLED,
  ERROR_HAND_LENGTH,
  ERROR_NIL_BID,
  ERROR_TRICKS_RANGE,
  ERROR_TRICKS_SUM_PREFIX,
  InvalidHandError,
  createHandRecord,
  validateHand,
} from './game';
export {
  carryBags,
  computeBags,
  computeHandResults,
  computeResult,
  computeTotals,
  getOutcome,
  isGameOver,
  rebuildHands,
  scoreHand,
} from './scoring';
export { dealerOf, nextPlayer, partnerOf, teamOf, teamPlayers } from './teams';
export type {
  BidKind,
  GameContext,
  GameResult,
  HandInput,
  HandRecord,
  HandResult,
  NilStats,
  Outcome,
  PlayerHand,
  PlayerIndex,
  SpadesConfig,
  SpadesFloor,
  SpadesTarget,
  TeamHandResult,
  TeamHandScore,
  TeamIndex,
} from './types';
