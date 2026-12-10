import {
  BID_KIND_LABELS,
  TRICKS_PER_HAND,
  teamPlayers,
  type TeamIndex,
} from '@/games/spades/engine';
import type { DraftBid } from '@/games/spades/store';

export interface ContractDescription {
  text: string;
  teamBidTotal: number | null;
  complete: boolean;
}

export type BidTotalStatus = 'waiting' | 'underbid' | 'exact' | 'overbid';

export interface BidTotalHint {
  total: number | null;
  text: string;
  status: BidTotalStatus;
}

type DraftBids = readonly (DraftBid | null)[];

function savedBid(bids: DraftBids | null, player: number): DraftBid | null {
  if (!bids || player >= bids.length) return null;
  return bids[player] ?? null;
}

/** Describes one team's contract while keeping its numeric total separate for scoring UI. */
export function describeContract(
  draftBids: DraftBids | null,
  team: TeamIndex,
): ContractDescription {
  const teamBids = teamPlayers(team).map((player) => savedBid(draftBids, player));
  if (teamBids.some((bid) => bid === null)) {
    return { text: 'Waiting for bids', teamBidTotal: null, complete: false };
  }

  const bids = teamBids as [DraftBid, DraftBid];
  const teamBidTotal = bids.reduce((total, bid) => total + (bid.kind === 'bid' ? bid.bid : 0), 0);
  const nilLabels = bids
    .filter((bid) => bid.kind !== 'bid')
    .map((bid) => BID_KIND_LABELS[bid.kind]);

  const text =
    nilLabels.length === 0
      ? `Bid ${teamBidTotal}`
      : [...nilLabels, ...(teamBidTotal > 0 ? [`${teamBidTotal}`] : [])].join(' + ');

  return { text, teamBidTotal, complete: true };
}

/** Informational total for the four saved bids; never changes or validates the bids. */
export function describeBidTotalHint(draftBids: DraftBids | null): BidTotalHint {
  const bids = Array.from({ length: 4 }, (_, player) => savedBid(draftBids, player));
  if (bids.some((bid) => bid === null)) {
    return { total: null, text: 'Waiting for all bids', status: 'waiting' };
  }

  const total = (bids as DraftBid[]).reduce(
    (sum, bid) => sum + (bid.kind === 'bid' ? bid.bid : 0),
    0,
  );
  const difference = total - TRICKS_PER_HAND;
  if (difference < 0) {
    return {
      total,
      text: `Underbid by ${Math.abs(difference)} · ${total} of ${TRICKS_PER_HAND}`,
      status: 'underbid',
    };
  }
  if (difference > 0) {
    return {
      total,
      text: `Overbid by ${difference} · ${total} of ${TRICKS_PER_HAND}`,
      status: 'overbid',
    };
  }
  return { total, text: `Exact bid · ${total} of ${TRICKS_PER_HAND}`, status: 'exact' };
}
