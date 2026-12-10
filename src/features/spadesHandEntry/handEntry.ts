import type { DraftBid } from '@/games/spades/store';
import {
  ERROR_BID_RANGE,
  ERROR_BLIND_NIL_DISABLED,
  ERROR_NIL_BID,
  ERROR_TRICKS_RANGE,
  PLAYER_COUNT,
  TRICKS_PER_HAND,
  carryBags,
  scoreHand,
  type BidKind,
  type HandInput,
  type HandRecord,
  type PlayerIndex,
  type SpadesConfig,
  type TeamHandScore,
} from '@/games/spades/engine';

export interface BidChoice {
  kind: BidKind;
  bid: number;
}

export type BidValues = [BidChoice | null, BidChoice | null, BidChoice | null, BidChoice | null];
export type TrickValues = [number | null, number | null, number | null, number | null];

export interface SpadesHandForm {
  bids: BidValues;
  tricks: TrickValues;
  /** The index filled by auto-complete, until the user accepts or overrides it. */
  suggested?: PlayerIndex;
}

export interface SpadesFormErrors {
  bids: [string | null, string | null, string | null, string | null];
  tricks: [string | null, string | null, string | null, string | null];
  form: string | null;
}

export type SpadesTeamPreview = TeamHandScore & {
  bagPenalty: number;
  bagsAfter: number;
  pointsWithPenalty: number;
};

export interface SpadesScorePreview {
  teams: [SpadesTeamPreview, SpadesTeamPreview];
}

const CHOOSE_BID = 'Choose a bid.';
const ENTER_TRICKS = 'Enter tricks taken.';
const COMPLETE_TRICKS = 'Enter tricks for all four players.';
const INVALID_BID = 'Choose a valid bid.';

const isTricksValue = (value: number | null): value is number =>
  Number.isInteger(value) && value !== null && value >= 0 && value <= TRICKS_PER_HAND;

const isBidValue = (choice: BidChoice | null): choice is BidChoice => {
  if (!choice) return false;
  if (choice.kind === 'bid') {
    return Number.isInteger(choice.bid) && choice.bid >= 1 && choice.bid <= TRICKS_PER_HAND;
  }
  return (choice.kind === 'nil' || choice.kind === 'blindNil') && choice.bid === 0;
};

const cloneBid = (choice: DraftBid | null): BidChoice | null => (choice ? { ...choice } : null);

export function initFromDraft(draftBids: readonly (DraftBid | null)[] | null): SpadesHandForm {
  const bids: BidValues =
    draftBids?.length === PLAYER_COUNT
      ? [
          cloneBid(draftBids[0]),
          cloneBid(draftBids[1]),
          cloneBid(draftBids[2]),
          cloneBid(draftBids[3]),
        ]
      : [null, null, null, null];
  return { bids, tricks: [null, null, null, null] };
}

export function initFromHand(record: HandRecord): SpadesHandForm {
  return {
    bids: [
      { kind: record.input[0].kind, bid: record.input[0].bid },
      { kind: record.input[1].kind, bid: record.input[1].bid },
      { kind: record.input[2].kind, bid: record.input[2].bid },
      { kind: record.input[3].kind, bid: record.input[3].bid },
    ],
    tricks: [
      record.input[0].tricks,
      record.input[1].tricks,
      record.input[2].tricks,
      record.input[3].tricks,
    ],
  };
}

export function setBid(
  form: SpadesHandForm,
  player: PlayerIndex,
  choice: BidChoice,
): SpadesHandForm {
  const bids = [...form.bids] as BidValues;
  bids[player] = { ...choice };
  return { bids, tricks: [...form.tricks] as TrickValues, suggested: form.suggested };
}

function completeFourth(form: SpadesHandForm): SpadesHandForm {
  const tricks = [...form.tricks] as TrickValues;
  const missing = tricks.reduce<PlayerIndex[]>((players, value, player) => {
    if (value === null) players.push(player as PlayerIndex);
    return players;
  }, []);
  if (missing.length !== 1) return { bids: form.bids, tricks };

  const sum = tricks.reduce<number>((total, value) => total + (value ?? 0), 0);
  if (sum > TRICKS_PER_HAND) return { bids: form.bids, tricks };

  tricks[missing[0]] = TRICKS_PER_HAND - sum;
  return { bids: form.bids, tricks, suggested: missing[0] };
}

export function setTricks(
  form: SpadesHandForm,
  player: PlayerIndex,
  value: number,
): SpadesHandForm {
  const tricks = [...form.tricks] as TrickValues;
  if (form.suggested !== undefined && form.suggested !== player) {
    tricks[form.suggested] = null;
  }
  tricks[player] = value;
  return completeFourth({ bids: form.bids, tricks });
}

function bidError(choice: BidChoice | null, config: SpadesConfig): string | null {
  if (!choice) return CHOOSE_BID;
  if (choice.kind !== 'bid' && choice.kind !== 'nil' && choice.kind !== 'blindNil') {
    return INVALID_BID;
  }
  if (choice.kind === 'bid') {
    if (!Number.isInteger(choice.bid) || choice.bid < 1 || choice.bid > TRICKS_PER_HAND) {
      return ERROR_BID_RANGE;
    }
    return null;
  }
  if (choice.bid !== 0) return ERROR_NIL_BID;
  if (choice.kind === 'blindNil' && !config.blindNilEnabled) {
    return ERROR_BLIND_NIL_DISABLED;
  }
  return null;
}

export function toHandInput(form: SpadesHandForm): HandInput | null {
  if (!form.bids.every(isBidValue) || !form.tricks.every(isTricksValue)) return null;

  const [bid0, bid1, bid2, bid3] = form.bids;
  const [tricks0, tricks1, tricks2, tricks3] = form.tricks;
  if (!bid0 || !bid1 || !bid2 || !bid3) return null;
  if (tricks0 === null || tricks1 === null || tricks2 === null || tricks3 === null) {
    return null;
  }
  return [
    { ...bid0, tricks: tricks0 },
    { ...bid1, tricks: tricks1 },
    { ...bid2, tricks: tricks2 },
    { ...bid3, tricks: tricks3 },
  ];
}

export function validateForm(form: SpadesHandForm, config: SpadesConfig): SpadesFormErrors {
  const errors: SpadesFormErrors = {
    bids: [null, null, null, null],
    tricks: [null, null, null, null],
    form: null,
  };

  form.bids.forEach((choice, player) => {
    errors.bids[player] = bidError(choice, config);
  });
  form.tricks.forEach((value, player) => {
    errors.tricks[player] = isTricksValue(value)
      ? null
      : value === null
        ? ENTER_TRICKS
        : ERROR_TRICKS_RANGE;
  });

  if (form.tricks.some((value) => value === null)) {
    errors.form = COMPLETE_TRICKS;
  } else if (form.tricks.every(isTricksValue)) {
    const sum = form.tricks.reduce<number>((total, value) => total + (value ?? 0), 0);
    if (sum !== TRICKS_PER_HAND) {
      errors.form = `Tricks must add up to ${TRICKS_PER_HAND} — currently ${sum}`;
    }
  }

  return errors;
}

export function canSaveBids(form: SpadesHandForm): boolean {
  return form.bids.every((choice) => choice !== null);
}

export function canScore(form: SpadesHandForm): boolean {
  if (!form.bids.every(isBidValue)) return false;
  const input = toHandInput(form);
  if (!input) return false;
  return form.tricks.reduce<number>((total, value) => total + (value ?? 0), 0) === TRICKS_PER_HAND;
}

export function previewScores(
  form: SpadesHandForm,
  config: SpadesConfig,
  previousBags: readonly [number, number],
): SpadesScorePreview | null {
  const errors = validateForm(form, config);
  if (errors.bids.some(Boolean) || errors.tricks.some(Boolean) || errors.form) return null;
  const input = toHandInput(form);
  if (!input || !canScore(form)) return null;

  const scored = scoreHand(input, config);
  const teams = scored.map((score, index) => {
    const carried = carryBags(previousBags[index], score.bagsAdded, config);
    return {
      ...score,
      ...carried,
      pointsWithPenalty: score.points - carried.bagPenalty,
    };
  }) as [SpadesTeamPreview, SpadesTeamPreview];

  return { teams };
}
