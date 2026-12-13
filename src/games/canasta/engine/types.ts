export type CanastaMode = 'twoPlayer' | 'fourPlayerTeams';
export type TeamIndex = 0 | 1;
export type PlayerIndex = 0 | 1 | 2 | 3;
export type CardValueCategory = 'threeToSeven' | 'eightToKing' | 'aceOrDeuce' | 'joker';

export type HandFinish =
  { kind: 'stockExhausted' } | { kind: 'out'; side: TeamIndex; concealed: boolean };

export interface CanastaConfig {
  mode: CanastaMode;
  target: number;
  canastasToGoOut: 1 | 2;
  naturalCanastaBonus: number;
  mixedCanastaBonus: number;
  goingOutBonus: number;
  concealedOutBonus: number;
  redThreeBonus: number;
  allRedThreesBonus: number;
}

export interface SideHandInput {
  meldedCardPoints: number;
  naturalCanastas: number;
  mixedCanastas: number;
  redThrees: number;
  cardsRemainingPoints: number;
}

export interface HandInput {
  sides: readonly [SideHandInput, SideHandInput];
  finish: HandFinish;
}

export interface SideHandScore {
  side: TeamIndex;
  meldedCardPoints: number;
  naturalCanastaPoints: number;
  mixedCanastaPoints: number;
  redThreePoints: number;
  outPoints: number;
  cardsRemainingPoints: number;
  points: number;
}

export interface HandRecord {
  id: string;
  number: number;
  input: HandInput;
}

export interface GameContext {
  firstDealer: PlayerIndex;
  config: CanastaConfig;
}

export interface InitialMeldWarning {
  side: TeamIndex;
  required: number;
  melded: number;
  message: string;
}

export type SideHandResult = SideHandScore & {
  totalBefore: number;
  totalAfter: number;
  initialMeldRequired: number;
};

export interface HandResult {
  id: string;
  number: number;
  dealer: PlayerIndex;
  input: HandInput;
  sides: readonly [SideHandResult, SideHandResult];
  warnings: readonly InitialMeldWarning[];
}

export interface Outcome {
  winner: TeamIndex | null;
}

export interface SideStats {
  naturalCanastas: number;
  mixedCanastas: number;
  redThrees: number;
  timesOut: number;
  concealedOuts: number;
  bestHand: number | null;
  worstHand: number | null;
}

export type GameStats = readonly [SideStats, SideStats];

export interface GameResult {
  winner: TeamIndex | null;
  totals: readonly [number, number];
  margin: number;
  handsPlayed: number;
  stats: GameStats;
}
