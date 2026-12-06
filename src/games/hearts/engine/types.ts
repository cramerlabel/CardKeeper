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
