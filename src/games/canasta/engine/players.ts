import type { CanastaMode, PlayerIndex, TeamIndex } from './types';

function playerCount(mode: CanastaMode): number {
  return mode === 'twoPlayer' ? 2 : 4;
}

export function teamOf(player: PlayerIndex, mode: CanastaMode): TeamIndex {
  return player % 2 === 0 ? 0 : 1;
}

export function teamPlayers(side: TeamIndex, mode: CanastaMode): readonly PlayerIndex[] {
  if (mode === 'twoPlayer') return side === 0 ? [0] : [1];
  return side === 0 ? [0, 2] : [1, 3];
}

/** Dealer of a 1-based hand number; seats rotate clockwise. */
export function dealerOf(
  handNumber: number,
  firstDealer: PlayerIndex,
  mode: CanastaMode,
): PlayerIndex {
  const count = playerCount(mode);
  const offset = (((handNumber - 1) % count) + count) % count;
  return (((firstDealer % count) + offset) % count) as PlayerIndex;
}
