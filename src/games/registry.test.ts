import { games, getGame } from './registry';

describe('game registry', () => {
  it('has unique ids and exactly Gin Rummy and Cribbage available', () => {
    expect(new Set(games.map((g) => g.id)).size).toBe(games.length);
    expect(games.filter((g) => g.available).map((g) => g.id)).toEqual(['ginRummy', 'cribbage']);
    expect(games.filter((g) => !g.available).length).toBeGreaterThanOrEqual(2);
  });

  it('points the playable games at their setup screens', () => {
    expect(getGame('ginRummy')?.route).toBe('/gin/setup');
    expect(getGame('cribbage')?.route).toBe('/cribbage/setup');
  });

  it('keeps Hearts coming soon while pointing it at its future setup route', () => {
    expect(getGame('hearts')).toMatchObject({
      route: '/hearts/setup',
      available: false,
      playerCount: 4,
    });
  });

  it('looks games up by id', () => {
    expect(getGame('ginRummy')?.name).toBe('Gin Rummy');
    expect(getGame('missing')).toBeUndefined();
  });
});
