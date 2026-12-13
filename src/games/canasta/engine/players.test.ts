import { dealerOf, teamOf, teamPlayers } from './index';
import type { PlayerIndex, TeamIndex } from './index';

describe('Canasta seating and teams', () => {
  it.each([
    [0, 0],
    [1, 1],
  ] as const)('maps two-player player %i to side %i', (player, side) => {
    expect(teamOf(player, 'twoPlayer')).toBe(side);
    expect(teamPlayers(side, 'twoPlayer')).toEqual([side]);
  });

  it.each([
    [0, 0],
    [1, 1],
    [2, 0],
    [3, 1],
  ] as const)('maps four-player seat %i to team %i', (player, side) => {
    expect(teamOf(player, 'fourPlayerTeams')).toBe(side);
  });

  it('lists fixed partners clockwise from seat zero', () => {
    expect(teamPlayers(0, 'fourPlayerTeams')).toEqual([0, 2]);
    expect(teamPlayers(1, 'fourPlayerTeams')).toEqual([1, 3]);
  });
});

describe('Canasta dealer rotation', () => {
  it.each([0, 1] as const)('rotates every two-player seat from first dealer %i', (firstDealer) => {
    expect([1, 2, 3, 4, 5].map((hand) => dealerOf(hand, firstDealer, 'twoPlayer'))).toEqual(
      [0, 1, 0, 1, 0].map((offset) => ((firstDealer + offset) % 2) as PlayerIndex),
    );
  });

  it.each([0, 1, 2, 3] as const)(
    'rotates every four-player seat from first dealer %i',
    (firstDealer) => {
      expect([1, 2, 3, 4, 5].map((hand) => dealerOf(hand, firstDealer, 'fourPlayerTeams'))).toEqual(
        [0, 1, 2, 3, 0].map((offset) => ((firstDealer + offset) % 4) as PlayerIndex),
      );
    },
  );

  it('returns a player belonging to the requested team in both modes', () => {
    for (const side of [0, 1] as TeamIndex[]) {
      expect(
        teamPlayers(side, 'twoPlayer').every((player) => teamOf(player, 'twoPlayer') === side),
      ).toBe(true);
      expect(
        teamPlayers(side, 'fourPlayerTeams').every(
          (player) => teamOf(player, 'fourPlayerTeams') === side,
        ),
      ).toBe(true);
    }
  });
});
