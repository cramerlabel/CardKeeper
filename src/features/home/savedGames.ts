import { teamLabel } from '@/features/setup/playerNames';

export type SavedGameId = 'ginRummy' | 'cribbage' | 'hearts' | 'spades';

export interface SavedGameSummary {
  gameId: SavedGameId;
  gameName: string;
  players: readonly string[];
  totals: readonly number[];
  /** Short progress text such as "3 hands played". */
  progressLabel: string;
  continueRoute: string;
}

interface SavedGinGame {
  players: readonly string[];
  totals: readonly number[];
  handCount: number;
}

interface SavedCribbageGame {
  players: readonly string[];
  totals: readonly number[];
  deal: number;
}

interface SavedHeartsGame {
  players: readonly string[];
  totals: readonly number[];
  handCount: number;
}

interface SavedSpadesGame {
  players: readonly string[];
  totals: readonly number[];
  handCount: number;
}

export interface SavedGameSources {
  /** Pass null when there is no in-progress game (or the store is not hydrated yet). */
  ginRummy: SavedGinGame | null;
  cribbage: SavedCribbageGame | null;
  hearts: SavedHeartsGame | null;
  spades: SavedSpadesGame | null;
}

/** "A", "A and B", "A, B and C". */
export function formatNameList(names: readonly string[]): string {
  if (names.length <= 2) return names.join(' and ');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** In-progress games to offer on the home screen, in a stable order. */
export function buildSavedGames({
  ginRummy,
  cribbage,
  hearts,
  spades,
}: SavedGameSources): SavedGameSummary[] {
  const saved: SavedGameSummary[] = [];
  if (ginRummy) {
    saved.push({
      gameId: 'ginRummy',
      gameName: 'Gin Rummy',
      players: ginRummy.players,
      totals: ginRummy.totals,
      progressLabel: `${ginRummy.handCount} ${ginRummy.handCount === 1 ? 'hand' : 'hands'} played`,
      continueRoute: '/gin/scoreboard',
    });
  }
  if (cribbage) {
    saved.push({
      gameId: 'cribbage',
      gameName: 'Cribbage',
      players: cribbage.players,
      totals: cribbage.totals,
      progressLabel: `Deal ${cribbage.deal}`,
      continueRoute: '/cribbage/board',
    });
  }
  if (hearts) {
    saved.push({
      gameId: 'hearts',
      gameName: 'Hearts',
      players: hearts.players,
      totals: hearts.totals,
      progressLabel: `${hearts.handCount} ${hearts.handCount === 1 ? 'hand' : 'hands'} played`,
      continueRoute: '/hearts/scoreboard',
    });
  }
  if (spades) {
    saved.push({
      gameId: 'spades',
      gameName: 'Spades',
      players: [teamLabel(spades.players, 0), teamLabel(spades.players, 1)],
      totals: spades.totals,
      progressLabel: `${spades.handCount} ${spades.handCount === 1 ? 'hand' : 'hands'} played`,
      continueRoute: '/spades/scoreboard',
    });
  }
  return saved;
}
