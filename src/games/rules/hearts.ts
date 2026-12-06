import {
  DEFAULT_MOON_RULE,
  DEFAULT_TARGET,
  HAND_POINTS,
  HEARTS_PER_HAND,
  MOON_RULE_OPTIONS,
  QUEEN_POINTS,
  TARGET_OPTIONS,
  getConfig,
  scoreHand,
  type MoonRule,
} from '../hearts/engine';
import type { GameRules } from './types';

const standard = getConfig(DEFAULT_TARGET, DEFAULT_MOON_RULE);
const workedHand = scoreHand({ hearts: [5, 4, 3, 1], queen: 2 }, standard);
const targets = TARGET_OPTIONS.map(({ value }) => value);
const targetSummary = `${targets[0]}, ${targets[1]} or ${targets[2]} points`;
const moonRuleOption = (value: MoonRule) => {
  const option = MOON_RULE_OPTIONS.find((candidate) => candidate.value === value);
  if (!option) throw new Error(`Missing Hearts moon rule option: ${value}`);
  return option;
};
const othersAdd = moonRuleOption('othersAdd');
const shooterSubtracts = moonRuleOption('shooterSubtracts');

export const heartsRules: GameRules = {
  summary: `A trick-taking game where you try to avoid points. Hearts and the queen of spades are bad; the lowest score when someone reaches ${standard.target} wins.`,
  quickFacts: ['4 players', '52-card deck', 'Lowest score wins', `Game to ${standard.target}`],
  sections: [
    {
      title: 'Goal',
      paragraphs: [
        `Take as few penalty cards as possible. Every player plays for themselves. Choose a target of ${targetSummary}. When anyone reaches that target, the player with the lowest unique total wins.`,
      ],
    },
    {
      title: 'Setup',
      bullets: [
        'Deal 13 cards to each player.',
        'Before play, each player passes three cards face down to another player: left on hand 1, right on hand 2, across on hand 3, and hold (no pass) on hand 4. Then the four-hand cycle repeats.',
        'Cards rank from ace (high) down to 2. There is no trump suit.',
      ],
    },
    {
      title: 'Playing a hand',
      bullets: [
        'The player holding the 2 of clubs leads it to the first trick.',
        'Play goes clockwise. You must follow the suit led if you can; otherwise you may play any card.',
        'The highest card of the suit led wins the trick and that player leads the next one.',
        'Hearts cannot be led until a heart has been played (\u201cbroken\u201d), unless a player has only hearts.',
        'On the first trick, you cannot play a heart or the queen of spades if you can follow suit or play another card.',
      ],
    },
    {
      title: 'Scoring a hand',
      scoring: [
        { label: 'Each heart taken', value: `${standard.heartPoints} point` },
        { label: 'Queen of spades', value: `${QUEEN_POINTS} points` },
        { label: 'Total points per hand', value: `${HAND_POINTS} points` },
      ],
      paragraphs: [
        `For example, if the hearts are split 5, 4, 3 and 1 and Player 3 takes the queen of spades, the scores are ${workedHand.raw.join(', ')}.`,
      ],
    },
    {
      title: 'Shooting the moon',
      paragraphs: [
        `If one player takes all ${HEARTS_PER_HAND} hearts and the queen of spades, Card Keeper applies the moon rule chosen at setup. "${othersAdd.label}" is the default: ${othersAdd.caption}`,
        `The alternative is "${shooterSubtracts.label}": ${shooterSubtracts.caption}`,
      ],
    },
    {
      title: 'Winning the game',
      bullets: [
        "Add each hand's scored points to the running totals.",
        `When any player reaches the selected target (${targetSummary}) or more and the lowest total is unique, the game ends and that player wins.`,
        'If the lowest total is tied, play continues until the lowest score is held by only one player.',
      ],
    },
    {
      title: 'Using Card Keeper',
      bullets: [
        'After each hand, enter the hearts taken by each player and choose who took the queen of spades. Card Keeper calculates the points.',
        'Use the "Shot the moon" shortcut when one player took every heart and the queen.',
        'Tap a hand in the history to edit it, or use Undo last hand. Totals are recalculated after an edit.',
        'The app shows the dealer and pass direction for the next hand. The dealer rotates clockwise, while passing cycles left, right, across and hold.',
      ],
    },
  ],
};
