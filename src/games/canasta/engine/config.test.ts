import {
  ALL_RED_THREES_BONUS,
  CANASTA_MODE_OPTIONS,
  CARD_VALUE_OPTIONS,
  CONCEALED_OUT_BONUS,
  GOING_OUT_BONUS,
  MAX_CANASTAS_PER_SIDE,
  MAX_CARD_POINTS_PER_HAND,
  MIN_CANASTA_CARD_POINTS,
  MIXED_CANASTA_BONUS,
  NATURAL_CANASTA_BONUS,
  RED_THREE_BONUS,
  TARGET_SCORE,
  getCardValue,
  getConfig,
  initialMeldRequirement,
} from './index';
import type { CardValueCategory } from './index';

describe('Canasta configuration', () => {
  it.each([
    ['twoPlayer', 2],
    ['fourPlayerTeams', 1],
  ] as const)('builds the %s config with %i canastas needed to go out', (mode, canastas) => {
    expect(getConfig(mode)).toEqual({
      mode,
      target: 5000,
      canastasToGoOut: canastas,
      naturalCanastaBonus: 500,
      mixedCanastaBonus: 300,
      goingOutBonus: 100,
      concealedOutBonus: 200,
      redThreeBonus: 100,
      allRedThreesBonus: 800,
    });
  });

  it.each([
    ['threeToSeven', 5],
    ['eightToKing', 10],
    ['aceOrDeuce', 20],
    ['joker', 50],
  ] as const)('values %s cards at %i points', (category, points) => {
    expect(getCardValue(category)).toBe(points);
  });

  it('derives the 1,180-point plausibility cap from the full deck composition', () => {
    const deckPoints =
      36 * getCardValue('threeToSeven') +
      48 * getCardValue('eightToKing') +
      16 * getCardValue('aceOrDeuce') +
      4 * getCardValue('joker');

    expect(deckPoints).toBe(1180);
    expect(MAX_CARD_POINTS_PER_HAND).toBe(deckPoints);
  });

  it('exports the scoring constants and plausibility limits for one source of truth', () => {
    expect({
      TARGET_SCORE,
      NATURAL_CANASTA_BONUS,
      MIXED_CANASTA_BONUS,
      GOING_OUT_BONUS,
      CONCEALED_OUT_BONUS,
      RED_THREE_BONUS,
      ALL_RED_THREES_BONUS,
      MAX_CANASTAS_PER_SIDE,
      MIN_CANASTA_CARD_POINTS,
    }).toEqual({
      TARGET_SCORE: 5000,
      NATURAL_CANASTA_BONUS: 500,
      MIXED_CANASTA_BONUS: 300,
      GOING_OUT_BONUS: 100,
      CONCEALED_OUT_BONUS: 200,
      RED_THREE_BONUS: 100,
      ALL_RED_THREES_BONUS: 800,
      MAX_CANASTAS_PER_SIDE: 15,
      MIN_CANASTA_CARD_POINTS: 35,
    });
  });

  it('exposes complete mode and card-value metadata for setup and rules', () => {
    expect(
      CANASTA_MODE_OPTIONS.map(({ value, playerCount, handSize, canastasToGoOut }) => ({
        value,
        playerCount,
        handSize,
        canastasToGoOut,
      })),
    ).toEqual([
      { value: 'twoPlayer', playerCount: 2, handSize: 15, canastasToGoOut: 2 },
      {
        value: 'fourPlayerTeams',
        playerCount: 4,
        handSize: 11,
        canastasToGoOut: 1,
      },
    ]);
    expect(CARD_VALUE_OPTIONS.map(({ value, points }) => ({ value, points }))).toEqual(
      (['threeToSeven', 'eightToKing', 'aceOrDeuce', 'joker'] as CardValueCategory[]).map(
        (value) => ({ value, points: getCardValue(value) }),
      ),
    );
  });
});

describe('initial meld requirements', () => {
  it.each([
    [-1, 15],
    [0, 50],
    [1495, 50],
    [1500, 90],
    [2995, 90],
    [3000, 120],
    [9000, 120],
  ] as const)('requires %i points at a %i pre-hand total', (total, required) => {
    expect(initialMeldRequirement(total)).toBe(required);
  });
});
