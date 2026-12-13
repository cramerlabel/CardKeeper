import type { CanastaConfig, CanastaMode, CardValueCategory } from './types';

export const TARGET_SCORE = 5000;
export const NATURAL_CANASTA_BONUS = 500;
export const MIXED_CANASTA_BONUS = 300;
export const GOING_OUT_BONUS = 100;
export const CONCEALED_OUT_BONUS = 200;
export const RED_THREE_BONUS = 100;
export const ALL_RED_THREES_BONUS = 800;

export const MAX_CANASTAS_PER_SIDE = 15;
export const MIN_CANASTA_CARD_POINTS = 35;
export const MAX_CARD_POINTS_PER_HAND = 1180;

const CANASTAS_TO_GO_OUT: Readonly<Record<CanastaMode, 1 | 2>> = {
  twoPlayer: 2,
  fourPlayerTeams: 1,
};

const CARD_VALUES: Readonly<Record<CardValueCategory, number>> = {
  threeToSeven: 5,
  eightToKing: 10,
  aceOrDeuce: 20,
  joker: 50,
};

export interface CanastaModeOption {
  value: CanastaMode;
  label: string;
  playerCount: number;
  playerCountLabel: string;
  handSize: number;
  canastasToGoOut: 1 | 2;
  drawLabel: string;
}

export const CANASTA_MODE_OPTIONS: readonly CanastaModeOption[] = [
  {
    value: 'twoPlayer',
    label: 'Two-player Canasta',
    playerCount: 2,
    playerCountLabel: '2 players',
    handSize: 15,
    canastasToGoOut: 2,
    drawLabel: 'Draw 2 cards, then discard 1',
  },
  {
    value: 'fourPlayerTeams',
    label: 'Four-player teams',
    playerCount: 4,
    playerCountLabel: '4 players',
    handSize: 11,
    canastasToGoOut: 1,
    drawLabel: 'Draw 1 card, then discard 1',
  },
];

export interface CardValueOption {
  value: CardValueCategory;
  label: string;
  points: number;
}

export const CARD_VALUE_OPTIONS: readonly CardValueOption[] = [
  { value: 'threeToSeven', label: '3–7', points: CARD_VALUES.threeToSeven },
  { value: 'eightToKing', label: '8–King', points: CARD_VALUES.eightToKing },
  { value: 'aceOrDeuce', label: 'Ace or deuce', points: CARD_VALUES.aceOrDeuce },
  { value: 'joker', label: 'Joker', points: CARD_VALUES.joker },
];

export function getConfig(mode: CanastaMode): CanastaConfig {
  return {
    mode,
    target: TARGET_SCORE,
    canastasToGoOut: CANASTAS_TO_GO_OUT[mode],
    naturalCanastaBonus: NATURAL_CANASTA_BONUS,
    mixedCanastaBonus: MIXED_CANASTA_BONUS,
    goingOutBonus: GOING_OUT_BONUS,
    concealedOutBonus: CONCEALED_OUT_BONUS,
    redThreeBonus: RED_THREE_BONUS,
    allRedThreesBonus: ALL_RED_THREES_BONUS,
  };
}

export function getCardValue(category: CardValueCategory): number {
  return CARD_VALUES[category];
}

export function initialMeldRequirement(total: number): 15 | 50 | 90 | 120 {
  if (total < 0) return 15;
  if (total < 1500) return 50;
  if (total < 3000) return 90;
  return 120;
}
