import type { GameDefinition } from './types';

export const games: GameDefinition[] = [
  {
    id: 'ginRummy',
    name: 'Gin Rummy',
    description: 'Two-player score keeper with knock, gin, big gin and undercut.',
    route: '/gin/setup',
    icon: 'cards-playing-outline',
    playerCount: 2,
    available: true,
  },
  {
    id: 'cribbage',
    name: 'Cribbage',
    description: 'Peg your points on a traditional board. 2–3 players.',
    route: '/cribbage/setup',
    icon: 'scoreboard-outline',
    playerCount: [2, 3],
    available: true,
  },
  {
    id: 'hearts',
    name: 'Hearts',
    description: 'Lowest score wins. Track hearts, the queen and shooting the moon.',
    route: '/hearts/setup',
    icon: 'cards-heart-outline',
    playerCount: 4,
    available: true,
  },
  {
    id: 'spades',
    name: 'Spades',
    description: 'Partnership bidding score keeper with nil and bags.',
    route: '/spades/setup',
    icon: 'cards-spade-outline',
    playerCount: 4,
    available: false,
  },
  {
    id: 'euchre',
    name: 'Euchre',
    description: 'Fast trick-taking with trump and partners.',
    route: '/euchre',
    icon: 'cards-club-outline',
    playerCount: 4,
    available: false,
  },
];

export function getGame(id: string): GameDefinition | undefined {
  return games.find((g) => g.id === id);
}
