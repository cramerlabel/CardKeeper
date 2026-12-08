import type { PlayerIndex, TeamIndex } from './types';

export function nextPlayer(player: PlayerIndex): PlayerIndex {
  return ((player + 1) % 4) as PlayerIndex;
}

export function teamOf(player: PlayerIndex): TeamIndex {
  return (player % 2) as TeamIndex;
}

export function partnerOf(player: PlayerIndex): PlayerIndex {
  return ((player + 2) % 4) as PlayerIndex;
}

export function teamPlayers(team: TeamIndex): [PlayerIndex, PlayerIndex] {
  return team === 0 ? [0, 2] : [1, 3];
}

export function dealerOf(handNumber: number, firstDealer: PlayerIndex): PlayerIndex {
  const offset = (((handNumber - 1) % 4) + 4) % 4;
  return ((firstDealer + offset) % 4) as PlayerIndex;
}
