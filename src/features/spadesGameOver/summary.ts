import { teamLabel } from '@/features/setup/playerNames';
import type { GameResult, SpadesConfig, TeamIndex } from '@/games/spades/engine';

export interface SpadesSummaryRow {
  team: TeamIndex;
  label: string;
  score: number;
  bags: number;
  bagPenalties: number;
  winner: boolean;
  emphasis: boolean;
}

export interface SpadesSummaryHighlight {
  key: string;
  text: string;
  status: 'made' | 'failed' | 'mixed';
}

export interface SpadesSummary {
  winner: TeamIndex | null;
  leaders: TeamIndex[];
  hasChampion: boolean;
  headline: string;
  subline: string;
  rows: SpadesSummaryRow[];
  highlights: SpadesSummaryHighlight[];
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

function signedFloor(value: number): string {
  return value < 0 ? `−${Math.abs(value)}` : String(value);
}

function scoreHighlights(
  result: GameResult,
  players: readonly [string, string, string, string],
): SpadesSummaryHighlight[] {
  const highlights: SpadesSummaryHighlight[] = [];

  result.nil.forEach((stats, player) => {
    const name = players[player];
    if (stats.attempted > 0) {
      const failed = stats.attempted - stats.made;
      highlights.push({
        key: `nil-${player}`,
        text:
          stats.made === 0
            ? `Nil failed ${failed}/${stats.attempted} — ${name}`
            : `Nil made ${stats.made}/${stats.attempted} — ${name}`,
        status: failed === 0 ? 'made' : stats.made === 0 ? 'failed' : 'mixed',
      });
    }
    const blindFailed = stats.blindAttempted - stats.blindMade;
    if (stats.blindMade > 0) {
      highlights.push({
        key: `blind-nil-made-${player}`,
        text: `Blind Nil made ${stats.blindMade}/${stats.blindAttempted} — ${name}`,
        status: blindFailed === 0 ? 'made' : 'mixed',
      });
    }
    if (blindFailed > 0) {
      highlights.push({
        key: `blind-nil-failed-${player}`,
        text: `Blind Nil failed ${blindFailed}/${stats.blindAttempted} — ${name}`,
        status: stats.blindMade === 0 ? 'failed' : 'mixed',
      });
    }
  });

  return highlights;
}

/** Converts the Spades engine result into winner copy, team totals and Nil/Blind Nil highlights. */
export function buildSpadesSummary(
  result: GameResult,
  players: readonly [string, string, string, string],
  config: SpadesConfig,
): SpadesSummary {
  const labels = [teamLabel(players, 0), teamLabel(players, 1)] as const;
  const hands = plural(result.handsPlayed, 'hand');
  const highScore = Math.max(...result.totals);
  const scoreLeaders = result.totals.flatMap((total, team) =>
    total === highScore ? ([team] as TeamIndex[]) : [],
  );
  const leaders = result.winner === null ? scoreLeaders : [result.winner];
  const hasChampion = result.winner !== null;

  let headline: string;
  let subline: string;
  if (result.winner !== null) {
    const winner = result.winner;
    headline = `${labels[winner]} win!`;
    if (result.reason === 'floor') {
      const fallen = result.totals.flatMap((total, team) =>
        total <= config.floor ? ([team] as TeamIndex[]) : [],
      );
      const reason =
        fallen.length === 2
          ? `Both teams fell to ${signedFloor(config.floor)} or below.`
          : `${labels[fallen[0] ?? (winner === 0 ? 1 : 0)]} fell to ${signedFloor(config.floor)}.`;
      subline = `${reason} ${labels[winner]} won by ${plural(result.margin, 'point')} after ${hands}.`;
    } else {
      const reached = result.totals.flatMap((total, team) =>
        total >= config.target ? ([team] as TeamIndex[]) : [],
      );
      const reason =
        reached.length === 2
          ? `Both teams reached ${config.target}.`
          : `${labels[winner]} reached ${config.target}.`;
      subline = `${reason} Won by ${plural(result.margin, 'point')} after ${hands}.`;
    }
  } else if (leaders.length === 1) {
    headline = 'Game ended early';
    subline = `${labels[leaders[0]]} led by ${plural(
      result.totals[leaders[0]] - result.totals[leaders[0] === 0 ? 1 : 0],
      'point',
    )} after ${hands}.`;
  } else {
    headline = "It's a tie!";
    subline = `Game ended early after ${hands} with both teams level on ${highScore}.`;
  }

  const rows: SpadesSummaryRow[] = ([0, 1] as const).map((team) => ({
    team,
    label: labels[team],
    score: result.totals[team],
    bags: result.bags[team],
    bagPenalties: result.bagPenalties[team],
    winner: result.winner === team,
    emphasis:
      result.winner === null ? leaders.length === 1 && leaders[0] === team : result.winner === team,
  }));

  return {
    winner: result.winner,
    leaders,
    hasChampion,
    headline,
    subline,
    rows,
    highlights: scoreHighlights(result, players),
  };
}
