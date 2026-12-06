import { PLAYER_COUNT } from './config';
import type { PassDirection, PlayerIndex } from './types';

/** Dealer of hand `handNumber` (1-based); rotates clockwise every hand. */
export function dealerOf(handNumber: number, firstDealer: PlayerIndex): PlayerIndex {
  const offset = (((handNumber - 1) % PLAYER_COUNT) + PLAYER_COUNT) % PLAYER_COUNT;
  return ((firstDealer + offset) % PLAYER_COUNT) as PlayerIndex;
}

/** The next player clockwise from `player`. */
export function nextPlayer(player: PlayerIndex): PlayerIndex {
  return ((player + 1) % PLAYER_COUNT) as PlayerIndex;
}

/** Pass direction for hand `handNumber` (1-based): left, right, across, hold, then repeat. */
export function passDirectionOf(handNumber: number): PassDirection {
  const cycle = (((handNumber - 1) % 4) + 4) % 4;
  return (['left', 'right', 'across', 'hold'] as const)[cycle];
}
