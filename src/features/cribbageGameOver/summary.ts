import {
  getConfig,
  type CribbageConfig,
  type GameResult,
  type PlayerIndex,
  type SkunkLevel,
} from '@/games/cribbage/engine';

export interface SummaryStats {
  /** Number of scores recorded. */
  eventCount: number;
  /** Deals played, including the one the game ended in. */
  deals: number;
}

export interface SummaryRow {
  player: PlayerIndex;
  name: string;
  points: number;
  /** 1-based finishing place; players on equal points share a place. */
  place: number;
  skunk: SkunkLevel;
  /** "Skunked!" / "Double skunk!"; null when not skunked. */
  skunkLabel: string | null;
  /** Reached the target. */
  winner: boolean;
  /** Gold highlight: the winner, or whoever leads in a game that ended early. */
  emphasis: boolean;
}

export interface CribbageSummary {
  /** The player who reached the target; null when the game ended early. */
  winner: PlayerIndex | null;
  /** The winner, or the player(s) with the most points when the game ended early. */
  leaders: PlayerIndex[];
  /** False when the top spot is shared: shows a handshake instead of a trophy. */
  hasChampion: boolean;
  headline: string;
  subline: string;
  /** One sentence per skunked player; empty when nobody was skunked. */
  skunkNotes: string[];
  /** Sorted by finishing place (the winner first). */
  rows: SummaryRow[];
}

const SKUNK_LABELS: Record<SkunkLevel, string | null> = {
  none: null,
  skunk: 'Skunked!',
  doubleSkunk: 'Double skunk!',
};

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

const joinNames = (names: readonly string[]) =>
  names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

function skunkNote(name: string, level: SkunkLevel, config: CribbageConfig): string | null {
  if (level === 'doubleSkunk') {
    return `${name} was double skunked, finishing below ${config.doubleSkunkLine}.`;
  }
  if (level === 'skunk') return `${name} was skunked, finishing below ${config.skunkLine}.`;
  return null;
}

/**
 * Turns the engine's `GameResult` into the texts and rows of the game-over screen. When nobody
 * reached the target (the game was ended early) there is no winner and no skunk, so the leader is
 * decided on points alone.
 */
export function buildCribbageSummary(
  result: GameResult,
  players: readonly string[],
  target: 121 | 61,
  { eventCount, deals }: SummaryStats,
): CribbageSummary {
  const config = getConfig(target);
  const { winner, totals, skunk, margin } = result;
  const best = Math.max(...totals);
  const leaders = (
    winner === null ? totals.flatMap((points, i) => (points === best ? [i] : [])) : [winner]
  ) as PlayerIndex[];
  const hasChampion = leaders.length === 1;
  const dealText = plural(deals, 'deal');
  const noSkunk = `Nobody reached ${target}, so no skunk applies.`;

  let headline: string;
  let subline: string;
  if (winner !== null) {
    const runnerUp = totals
      .flatMap((points, i) => (i === winner ? [] : [{ points, i }]))
      .reduce((a, b) => (b.points > a.points ? b : a));
    headline = `${players[winner]} wins!`;
    subline = `Won by ${plural(margin, 'point')} over ${players[runnerUp.i]} after ${dealText} (${plural(eventCount, 'score')}).`;
  } else if (hasChampion) {
    const second = Math.max(...totals.filter((_, i) => i !== leaders[0]));
    headline = 'Game ended early';
    subline = `${players[leaders[0]]} leads by ${plural(best - second, 'point')} when the game ended in deal ${deals}. ${noSkunk}`;
  } else {
    headline = "It's a tie!";
    subline = `Game ended early in deal ${deals} with ${joinNames(leaders.map((i) => players[i]))} level on ${best}. ${noSkunk}`;
  }

  const rows: SummaryRow[] = totals
    .map((points, i) => ({
      player: i as PlayerIndex,
      name: players[i],
      points,
      place: 1 + totals.filter((other) => other > points).length,
      skunk: skunk[i],
      skunkLabel: SKUNK_LABELS[skunk[i]],
      winner: i === winner,
      emphasis: leaders.includes(i as PlayerIndex),
    }))
    .sort((a, b) => a.place - b.place || a.player - b.player);

  const skunkNotes = rows.flatMap((row) => skunkNote(row.name, row.skunk, config) ?? []);

  return { winner, leaders, hasChampion, headline, subline, skunkNotes, rows };
}
