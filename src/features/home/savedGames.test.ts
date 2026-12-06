import { buildSavedGames, formatNameList } from './savedGames';

const gin = { players: ['Ann', 'Bob'], totals: [40, 25], handCount: 3 };
const cribbage = { players: ['Ann', 'Bob', 'Cy'], totals: [61, 50, 12], deal: 4 };
const hearts = { players: ['Ann', 'Bob', 'Cy', 'Dee'], totals: [8, 12, 3, 20], handCount: 2 };

describe('buildSavedGames', () => {
  it('returns nothing when no game is saved', () => {
    expect(buildSavedGames({ ginRummy: null, cribbage: null, hearts: null })).toEqual([]);
  });

  it('describes a gin game', () => {
    expect(buildSavedGames({ ginRummy: gin, cribbage: null, hearts: null })).toEqual([
      {
        gameId: 'ginRummy',
        gameName: 'Gin Rummy',
        players: ['Ann', 'Bob'],
        totals: [40, 25],
        progressLabel: '3 hands played',
        continueRoute: '/gin/scoreboard',
      },
    ]);
  });

  it('uses the singular for one hand', () => {
    const [game] = buildSavedGames({
      ginRummy: { ...gin, handCount: 1 },
      cribbage: null,
      hearts: null,
    });
    expect(game.progressLabel).toBe('1 hand played');
  });

  it('describes a three-player cribbage game', () => {
    expect(buildSavedGames({ ginRummy: null, cribbage, hearts: null })).toEqual([
      {
        gameId: 'cribbage',
        gameName: 'Cribbage',
        players: ['Ann', 'Bob', 'Cy'],
        totals: [61, 50, 12],
        progressLabel: 'Deal 4',
        continueRoute: '/cribbage/board',
      },
    ]);
  });

  it('describes a four-player Hearts game', () => {
    expect(buildSavedGames({ ginRummy: null, cribbage: null, hearts })).toEqual([
      {
        gameId: 'hearts',
        gameName: 'Hearts',
        players: ['Ann', 'Bob', 'Cy', 'Dee'],
        totals: [8, 12, 3, 20],
        progressLabel: '2 hands played',
        continueRoute: '/hearts/scoreboard',
      },
    ]);
  });

  it('lists gin, cribbage and Hearts in a stable order', () => {
    const ids = buildSavedGames({ ginRummy: gin, cribbage, hearts }).map((g) => g.gameId);
    expect(ids).toEqual(['ginRummy', 'cribbage', 'hearts']);
  });
});

describe('formatNameList', () => {
  it('joins one, two, three and four names', () => {
    expect(formatNameList(['A'])).toBe('A');
    expect(formatNameList(['A', 'B'])).toBe('A and B');
    expect(formatNameList(['A', 'B', 'C'])).toBe('A, B and C');
    expect(formatNameList(['A', 'B', 'C', 'D'])).toBe('A, B, C and D');
  });
});
