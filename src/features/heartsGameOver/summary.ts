import type { GameResult, HeartsConfig, PlayerIndex, PlayerStats } from '@/games/hearts/engine';

export interface HeartsSummaryRow extends PlayerStats {
  player: PlayerIndex;
  name: string;
  total: number;
  rank: number;
  winner: boolean;
  emphasis: boolean;
}

export type HeartsHighlightKey = 'moons' | 'queens' | 'bestHand' | 'worstHand';

export interface HeartsSummaryHighlight {
  key: HeartsHighlightKey;
  label: string;
  detail: string;
}

export interface HeartsSummary {
  winner: PlayerIndex | null;
  leaders: PlayerIndex[];
  hasChampion: boolean;
  headline: string;
  subline: string;
  rows: HeartsSummaryRow[];
  highlights: HeartsSummaryHighlight[];
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

function joinNames(names: readonly string[]): string {
  if (names.length < 2) return names[0] ?? '';
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(', ')}, and ${names.at(-1)}`;
}

function playerNames(names: readonly string[], players: readonly PlayerIndex[]): string[] {
  return players.map((player) => names[player]);
}

function buildHighlights(
  result: GameResult,
  players: readonly [string, string, string, string],
): HeartsSummaryHighlight[] {
  const highlights: HeartsSummaryHighlight[] = [];
  const moonShooters = result.stats.flatMap((stats, player) =>
    stats.moons > 0
      ? [`${players[player]}${stats.moons === 1 ? '' : ` (${plural(stats.moons, 'time')})`}`]
      : [],
  );
  if (moonShooters.length > 0) {
    highlights.push({
      key: 'moons',
      label: 'Moons shot',
      detail: moonShooters.join(' · '),
    });
  }

  const queenTakers = result.stats.flatMap((stats, player) =>
    stats.queens > 0 ? [`${players[player]} ${plural(stats.queens, 'queen')}`] : [],
  );
  if (queenTakers.length > 0) {
    highlights.push({
      key: 'queens',
      label: 'Queens taken',
      detail: queenTakers.join(' · '),
    });
  }

  const bestValues = result.stats.flatMap((stats) =>
    stats.bestHand === null ? [] : [stats.bestHand],
  );
  if (bestValues.length > 0) {
    const best = Math.min(...bestValues);
    const names = result.stats.flatMap((stats, player) =>
      stats.bestHand === best ? [players[player]] : [],
    );
    highlights.push({
      key: 'bestHand',
      label: 'Best single hand',
      detail: `${joinNames(names)}: ${plural(best, 'point')}`,
    });
  }

  const worstValues = result.stats.flatMap((stats) =>
    stats.worstHand === null ? [] : [stats.worstHand],
  );
  if (worstValues.length > 0) {
    const worst = Math.max(...worstValues);
    const names = result.stats.flatMap((stats, player) =>
      stats.worstHand === worst ? [players[player]] : [],
    );
    highlights.push({
      key: 'worstHand',
      label: 'Toughest single hand',
      detail: `${joinNames(names)}: ${plural(worst, 'point')}`,
    });
  }

  return highlights;
}

/** Converts the Hearts engine result into screen-ready winner copy, ranking and highlights. */
export function buildHeartsSummary(
  result: GameResult,
  players: readonly [string, string, string, string],
  config: HeartsConfig,
): HeartsSummary {
  const leaders = result.ranking.filter((entry) => entry.rank === 1).map((entry) => entry.player);
  const hasChampion = result.winner !== null;
  const hands = plural(result.handsPlayed, 'hand');

  let headline: string;
  let subline: string;
  if (result.winner !== null) {
    const crossedTarget = result.totals.flatMap((total, player) =>
      total >= config.target ? ([player] as PlayerIndex[]) : [],
    );
    const reached = playerNames(players, crossedTarget);
    headline = `${players[result.winner]} wins!`;
    subline = `${joinNames(reached)} reached ${config.target} — lowest score wins. ${players[result.winner]} won by ${plural(result.margin, 'point')} after ${hands}.`;
  } else if (leaders.length === 1) {
    const leader = leaders[0];
    const runnerUp = result.ranking.find((entry) => entry.player !== leader)!;
    const lead = runnerUp.total - result.totals[leader];
    headline = 'Game ended early';
    subline = `After ${hands}, ${players[leader]} led by ${plural(lead, 'point')} at ${result.totals[leader]}. Lowest score wins.`;
  } else {
    const tied = playerNames(players, leaders);
    headline = `${joinNames(tied)} are tied`;
    subline = `Game ended early after ${hands} with ${joinNames(tied)} level at ${result.totals[leaders[0]]}. Lowest score wins.`;
  }

  const rows = result.ranking.map((entry): HeartsSummaryRow => {
    const winner = entry.player === result.winner;
    return {
      player: entry.player,
      name: players[entry.player],
      total: entry.total,
      rank: entry.rank,
      winner,
      emphasis: winner,
      ...result.stats[entry.player],
    };
  });

  return {
    winner: result.winner,
    leaders,
    hasChampion,
    headline,
    subline,
    rows,
    highlights: buildHighlights(result, players),
  };
}
