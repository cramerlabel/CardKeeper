import { games, getGame } from './registry';

describe('game registry', () => {
  it('has unique ids and exactly Gin Rummy, Cribbage, Hearts and Spades available', () => {
    expect(new Set(games.map((g) => g.id)).size).toBe(games.length);
    expect(games.filter((g) => g.available).map((g) => g.id)).toEqual([
      'ginRummy',
      'cribbage',
      'hearts',
      'spades',
    ]);
    expect(games.filter((g) => !g.available).length).toBeGreaterThanOrEqual(1);
  });

  it('points the playable games at their setup screens', () => {
    expect(getGame('ginRummy')?.route).toBe('/gin/setup');
    expect(getGame('cribbage')?.route).toBe('/cribbage/setup');
    expect(getGame('hearts')?.route).toBe('/hearts/setup');
  });

  it('makes Hearts playable with four players', () => {
    expect(getGame('hearts')).toMatchObject({
      route: '/hearts/setup',
      available: true,
      playerCount: 4,
    });
  });

  it('makes Spades playable with four players', () => {
    expect(getGame('spades')).toMatchObject({
      route: '/spades/setup',
      available: true,
      playerCount: 4,
    });
  });

  it('looks games up by id', () => {
    expect(getGame('ginRummy')?.name).toBe('Gin Rummy');
    expect(getGame('missing')).toBeUndefined();
  });
});
