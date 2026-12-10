import {
  BID_KIND_LABELS,
  teamPlayers,
  type HandResult,
  type PlayerIndex,
  type TeamIndex,
} from '@/games/spades/engine';
import { effectiveName, teamLabel } from '@/features/setup/playerNames';

export interface SpadesHistoryTeam {
  team: TeamIndex;
  label: string;
  bidLabel: string;
  tricks: number;
  points: number;
  bagPenalty?: number;
  runningTotal: number;
  bags: number;
  missedContract: boolean;
}

export interface SpadesNilBadge {
  player: PlayerIndex;
  playerName: string;
  team: TeamIndex;
  kind: 'nil' | 'blindNil';
  label: string;
  made: boolean;
  status: 'made' | 'failed';
}

export interface SpadesHistoryRow {
  id: string;
  handNumber: number;
  dealer: PlayerIndex;
  dealerName: string;
  teams: [SpadesHistoryTeam, SpadesHistoryTeam];
  nilBadges: SpadesNilBadge[];
  missedContract: boolean;
  bagPenalty: boolean;
}

function bidLabel(hand: HandResult, team: TeamIndex): string {
  const bids = teamPlayers(team).map((player) => hand.input[player]);
  const numericTotal = bids.reduce((total, bid) => total + (bid.kind === 'bid' ? bid.bid : 0), 0);
  const nilLabels = bids
    .filter((bid) => bid.kind !== 'bid')
    .map((bid) => BID_KIND_LABELS[bid.kind]);
  if (nilLabels.length === 0) return `${numericTotal}`;
  return [...(numericTotal > 0 ? [`${numericTotal}`] : []), ...nilLabels].join('+');
}

/** Converts engine results to presentation rows, newest hand first. */
export function buildSpadesHistory(
  handResults: readonly HandResult[],
  players: readonly [string, string, string, string],
): SpadesHistoryRow[] {
  return handResults
    .map((hand): SpadesHistoryRow => {
      const teams = hand.teams.map((result, index): SpadesHistoryTeam => {
        const team = index as TeamIndex;
        return {
          team,
          label: teamLabel(players, team),
          bidLabel: bidLabel(hand, team),
          tricks: result.contractTricks,
          points: result.pointsWithPenalty,
          ...(result.bagPenalty > 0 ? { bagPenalty: result.bagPenalty } : {}),
          runningTotal: result.totalAfter,
          bags: result.bagsAfter,
          missedContract: !result.madeContract,
        };
      }) as SpadesHistoryRow['teams'];

      const nilBadges = hand.input.flatMap((bid, player): SpadesNilBadge[] => {
        if (bid.kind === 'bid') return [];
        const playerIndex = player as PlayerIndex;
        const made = bid.tricks === 0;
        return [
          {
            player: playerIndex,
            playerName: effectiveName(players[playerIndex] ?? '', playerIndex),
            team: (playerIndex % 2) as TeamIndex,
            kind: bid.kind,
            label: BID_KIND_LABELS[bid.kind],
            made,
            status: made ? 'made' : 'failed',
          },
        ];
      });

      return {
        id: hand.id,
        handNumber: hand.number,
        dealer: hand.dealer,
        dealerName: effectiveName(players[hand.dealer] ?? '', hand.dealer),
        teams,
        nilBadges,
        missedContract: teams.some((team) => team.missedContract),
        bagPenalty: teams.some((team) => team.bagPenalty !== undefined),
      };
    })
    .reverse();
}
