import { TARGET_OPTIONS, getConfig, scoreHand, type HandInput } from '../spades/engine';
import type { GameRules } from './types';

const targetConfigs = TARGET_OPTIONS.map(({ value }) => getConfig(value, true));
const standard = targetConfigs[0];
const targetSummary = targetConfigs.map(({ target }) => String(target)).join(', ');
const floorSummary = targetConfigs.map(({ target, floor }) => `${target}: ${floor}`).join('; ');
const workedInput: HandInput = [
  { kind: 'bid', bid: 3, tricks: 4 },
  { kind: 'bid', bid: 3, tricks: 3 },
  { kind: 'bid', bid: 2, tricks: 2 },
  { kind: 'bid', bid: 3, tricks: 4 },
];
const workedScores = scoreHand(workedInput, standard).map(({ points }) => points);

const points = (value: number) => (value === 1 ? 'point' : 'points');
const signed = (value: number) => (value >= 0 ? `+${value}` : `−${Math.abs(value)}`);
const nilBagRule = standard.nilTricksCountAsBags
  ? 'Every trick taken by a Nil or Blind Nil bidder counts as a bag.'
  : 'Tricks taken by a Nil or Blind Nil bidder do not count as bags.';

export const spadesRules: GameRules = {
  summary: `A partnership score keeper with nil, blind nil and bags. Bid how many tricks your team will take, then try to make the contract.`,
  quickFacts: [
    '4 players',
    '2 teams',
    '52-card deck',
    'Spades are trump',
    `Targets: ${targetSummary}`,
  ],
  sections: [
    {
      title: 'Goal',
      paragraphs: [
        `Partners sit across from each other and combine their bids and tricks. Choose a target of ${targetSummary} points. The first team to reach the selected target wins, unless the other team also reaches it on the same hand.`,
      ],
    },
    {
      title: 'Setup',
      bullets: [
        'Deal all 52 cards, 13 to each player.',
        'Cards rank from ace (high) down to 2. Spades beat every other suit.',
      ],
    },
    {
      title: 'Bidding',
      bullets: [
        'Each player bids how many tricks they expect to win, or declares Nil. A team’s contract is the sum of the partners’ numeric bids.',
        `Nil means a player promises to take no tricks: ${signed(standard.nilBonus)} if made, ${signed(-standard.nilBonus)} if failed.`,
        `When Blind Nil is enabled at setup, it carries twice the risk and reward: ${signed(standard.blindNilBonus)} if made, ${signed(-standard.blindNilBonus)} if failed.`,
        'A Nil or Blind Nil bidder’s tricks do not help the partner make the team contract.',
      ],
    },
    {
      title: 'Playing a hand',
      bullets: [
        'The player left of the dealer leads. Play goes clockwise and you must follow suit if you can.',
        'If you cannot follow suit you may play any card, including a spade.',
        'The highest spade wins the trick, or the highest card of the suit led if no spades were played. The winner leads next.',
        'Spades cannot be led until a spade has been played (\u201cbroken\u201d), unless a player has only spades.',
      ],
    },
    {
      title: 'Scoring a hand',
      scoring: [
        {
          label: 'Making your bid',
          value: `${standard.pointsPerBid} points per bid trick`,
        },
        {
          label: 'Each extra trick (bag)',
          value: `${standard.bagPoint} ${points(standard.bagPoint)}`,
        },
        {
          label: `Every ${standard.bagLimit} bags`,
          value: `${signed(-standard.bagPenalty)} points`,
        },
        {
          label: 'Missing your bid',
          value: `${signed(-standard.pointsPerBid)} points per bid trick`,
        },
        { label: 'Nil made', value: `${signed(standard.nilBonus)} points` },
        { label: 'Nil failed', value: `${signed(-standard.nilBonus)} points` },
        {
          label: 'Blind Nil made or failed',
          value: `${signed(standard.blindNilBonus)} / ${signed(-standard.blindNilBonus)} points`,
        },
      ],
      paragraphs: [
        `${nilBagRule} Carried bags are checked after every hand: each set of ${standard.bagLimit} costs ${standard.bagPenalty} points, and a hand can cross the limit more than once.`,
        `Worked example: bids of 3, 3, 2 and 3 with tricks of 4, 3, 2 and 4 score ${workedScores.join(' and ')} for the two teams.`,
      ],
    },
    {
      title: 'Winning the game',
      bullets: [
        'Add each hand\u2019s score to the running totals.',
        `Loss floors depend on the target (${floorSummary}). A team that reaches its floor or lower loses, and the other team wins.`,
        `If both teams reach the selected target on the same hand, the higher total wins. If the totals are exactly tied, play another hand.`,
        'Reaching the target takes precedence if one team reaches the target while the other falls to its floor.',
      ],
    },
    {
      title: 'Using Card Keeper',
      bullets: [
        'Enter each player’s bid and tricks after a hand. Card Keeper combines partners, applies Nil and bag scoring, and tracks both team totals.',
        'You can save bids before play, then return to enter tricks when the hand finishes.',
        'Tap a hand in the history to edit it, or undo the last hand. Later totals and bag penalties are recalculated from the corrected hand list.',
        'The dealer rotates clockwise after every hand, and the app shows whose deal is next.',
      ],
    },
  ],
};
