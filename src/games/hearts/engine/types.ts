export type PlayerIndex = 0 | 1 | 2 | 3;
export type MoonRule = 'othersAdd' | 'shooterSubtracts';
export type PassDirection = 'left' | 'right' | 'across' | 'hold';
export type TargetScore = 50 | 100 | 150;

export interface HeartsConfig {
  /** Points a player must reach (or exceed) to end the game. */
  target: TargetScore;
  /** How shooting the moon scores: others each get +26, or the shooter gets -26. */
  moonRule: MoonRule;
  /** Points per heart taken (always 1). */
  heartPoints: number;
  /** Points for the queen of spades (always 13). */
  queenPoints: number;
  /** Points distributed per hand (always 26, ignoring the moon). */
  handPoints: number;
}

export interface GameContext {
  firstDealer: PlayerIndex;
  config: HeartsConfig;
}

/** What the players enter after a hand: hearts taken per player plus the queen of spades taker. */
export interface HandInput {
  hearts: readonly [number, number, number, number];
  queen: PlayerIndex;
}

/** Score of a single hand, before running totals. */
export interface HandScore {
  /** Points each player would take ignoring the moon: hearts + 13 for the queen holder. */
  raw: [number, number, number, number];
  /** Points actually scored after the moon rule is applied. */
  points: [number, number, number, number];
  /** The player who shot the moon, or null. */
  shooter: PlayerIndex | null;
}

/** Persistable record of a scored hand. */
export interface HandRecord {
  id: string;
  /** 1-based position in the game. */
  number: number;
  input: HandInput;
}

/** One hand after aggregation: everything the history UI needs, with running totals. */
export interface HandResult {
  id: string;
  /** 1-based position in the game. */
  number: number;
  dealer: PlayerIndex;
  pass: PassDirection;
  /** The player who took the queen of spades. */
  queen: PlayerIndex;
  /** hearts + 13 for the queen holder; always sums to 26. */
  raw: [number, number, number, number];
  /** Points actually scored after the moon rule. */
  points: [number, number, number, number];
  /** The player who shot the moon, or null. */
  shooter: PlayerIndex | null;
  /** Every player's running total after this hand. */
  totalsAfter: [number, number, number, number];
}

export interface Outcome {
  over: boolean;
  winner: PlayerIndex | null;
}

export interface RankingEntry {
  player: PlayerIndex;
  total: number;
  /** 1-based competition rank; ties share a rank (e.g. 1, 2, 2, 4). */
  rank: number;
}

export interface PlayerStats {
  /** Moons shot (all 13 hearts + the queen). */
  moons: number;
  /** Times this player took the queen of spades. */
  queens: number;
  /** Total hearts taken across all hands. */
  heartsTaken: number;
  /** Hands where this player scored 0 or less. */
  cleanHands: number;
  /** Lowest single-hand points; null when no hands. */
  bestHand: number | null;
  /** Highest single-hand points; null when no hands. */
  worstHand: number | null;
}

export interface GameResult {
  /** The player with the unique lowest total once the game is decided; null while in progress. */
  winner: PlayerIndex | null;
  /** All four players, ordered by total ascending with competition ranks. */
  ranking: RankingEntry[];
  totals: [number, number, number, number];
  /** Runner-up total minus the winner's total; 0 when there is no winner. */
  margin: number;
  handsPlayed: number;
  stats: PlayerStats[];
}
