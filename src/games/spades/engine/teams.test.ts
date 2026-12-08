import { dealerOf, nextPlayer, partnerOf, teamOf, teamPlayers } from './index';
import type { PlayerIndex } from './index';

describe('Spades teams and rotation', () => {
  it.each([
    [0, 0, 2],
    [1, 1, 3],
    [2, 0, 0],
    [3, 1, 1],
  ] as const)('maps player %i to team %i and partner %i', (player, team, partner) => {
    expect(teamOf(player)).toBe(team);
    expect(partnerOf(player)).toBe(partner);
  });

  it('lists players in seating order for each fixed partnership', () => {
    expect(teamPlayers(0)).toEqual([0, 2]);
    expect(teamPlayers(1)).toEqual([1, 3]);
  });

  it('advances clockwise and wraps from player 3 to player 0', () => {
    expect(([0, 1, 2, 3] as PlayerIndex[]).map(nextPlayer)).toEqual([1, 2, 3, 0]);
  });

  it.each([0, 1, 2, 3] as const)('rotates the dealer for first dealer %i', (firstDealer) => {
    expect([1, 2, 3, 4, 5].map((hand) => dealerOf(hand, firstDealer))).toEqual(
      [0, 1, 2, 3, 0].map((offset) => ((firstDealer + offset) % 4) as PlayerIndex),
    );
  });
});
