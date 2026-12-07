import {
  PASS_LABELS,
  type HandResult,
  type PassDirection,
  type PlayerIndex,
} from '@/games/hearts/engine';

export interface HeartsHistoryScore {
  points: number;
  total: number;
}

export interface HeartsHistoryRow {
  id: string;
  handNumber: number;
  dealer: PlayerIndex;
  dealerName: string;
  pass: PassDirection;
  passLabel: string;
  queen: PlayerIndex;
  queenTakerName: string;
  scores: [HeartsHistoryScore, HeartsHistoryScore, HeartsHistoryScore, HeartsHistoryScore];
  shooter?: PlayerIndex;
  cleanPlayers: PlayerIndex[];
}

export interface HeartsPlayerRank {
  rank: number;
  leading: boolean;
  tiedLeader: boolean;
}

export type DangerLevel = 'none' | 'warning' | 'danger';

/** Converts engine results to display rows, newest hand first. */
export function buildHeartsHistory(
  handResults: readonly HandResult[],
  players: readonly [string, string, string, string],
): HeartsHistoryRow[] {
  return handResults
    .map((hand): HeartsHistoryRow => {
      const scores = hand.points.map((points, player) => ({
        points,
        total: hand.totalsAfter[player],
      })) as HeartsHistoryRow['scores'];
      return {
        id: hand.id,
        handNumber: hand.number,
        dealer: hand.dealer,
        dealerName: players[hand.dealer],
        pass: hand.pass,
        passLabel: PASS_LABELS[hand.pass],
        queen: hand.queen,
        queenTakerName: players[hand.queen],
        scores,
        ...(hand.shooter === null ? {} : { shooter: hand.shooter }),
        cleanPlayers: hand.points.flatMap((points, player) =>
          points <= 0 ? [player as PlayerIndex] : [],
        ),
      };
    })
    .reverse();
}

/** Competition ranking for the lowest Hearts total. Tied lowest totals all lead. */
export function rankPlayers(totals: readonly number[]): HeartsPlayerRank[] {
  if (totals.length === 0) return [];

  const lowest = Math.min(...totals);
  const tiedLeader = totals.filter((total) => total === lowest).length > 1;
  const ranks = new Map<number, number>();
  [...totals]
    .map((total, player) => ({ total, player }))
    .sort((a, b) => a.total - b.total)
    .forEach(({ total }, index, sorted) => {
      if (index === 0 || total !== sorted[index - 1].total) ranks.set(total, index + 1);
    });

  return totals.map((total) => ({
    rank: ranks.get(total)!,
    leading: total === lowest,
    tiedLeader: total === lowest && tiedLeader,
  }));
}

/** Closer to the Hearts target is worse; warning begins at 75% and danger at 90%. */
export function dangerLevel(total: number, target: number): DangerLevel {
  if (total < 0 || target <= 0) return 'none';
  const fraction = total / target;
  if (fraction >= 0.9) return 'danger';
  if (fraction >= 0.75) return 'warning';
  return 'none';
}
