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
