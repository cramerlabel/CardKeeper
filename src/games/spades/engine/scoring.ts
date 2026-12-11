import { InvalidHandError, createHandRecord, validateHand } from './game';
import { dealerOf, teamPlayers } from './teams';
import type {
  GameContext,
  GameResult,
  HandInput,
  HandRecord,
  HandResult,
  NilStats,
  Outcome,
  SpadesConfig,
  TeamHandResult,
  TeamHandScore,
  TeamIndex,
} from './types';

function scoreTeam(input: HandInput, config: SpadesConfig, team: TeamIndex): TeamHandScore {
  const players = teamPlayers(team);
  let contractBid = 0;
  let contractTricks = 0;
  let nilPoints = 0;
  let nilTricks = 0;

  for (const player of players) {
    const hand = input[player];
    if (hand.kind === 'bid') {
      contractBid += hand.bid;
      contractTricks += hand.tricks;
      continue;
    }

    const bonus = hand.kind === 'blindNil' ? config.blindNilBonus : config.nilBonus;
    nilPoints += hand.tricks === 0 ? bonus : -bonus;
    nilTricks += hand.tricks;
  }

  const madeContract = contractBid === 0 || contractTricks >= contractBid;
  const bidPoints =
    contractBid === 0
      ? 0
      : madeContract
        ? contractBid * config.pointsPerBid
        : -contractBid * config.pointsPerBid;
  const overtricks =
    contractBid > 0 && madeContract ? Math.max(0, contractTricks - contractBid) : 0;
  const bagsAdded = overtricks + (config.nilTricksCountAsBags ? nilTricks : 0);
  const bagPoints = bagsAdded * config.bagPoint;

  return {
    team,
    contractBid,
    contractTricks,
    madeContract,
    bidPoints,
    bagsAdded,
    bagPoints,
    nilPoints,
    points: bidPoints + bagPoints + nilPoints,
  };
}

/** Scores one hand before carry-over bags and bag penalties are applied. */
export function scoreHand(input: HandInput, config: SpadesConfig): [TeamHandScore, TeamHandScore] {
  const errors = validateHand(input, config);
  if (errors.length > 0) throw new InvalidHandError(errors);
  return [scoreTeam(input, config, 0), scoreTeam(input, config, 1)];
}

/** Applies carried bags once and reports any penalty crossing(s) for a team. */
export function carryBags(
  previous: number,
  added: number,
  config: SpadesConfig,
): { bagsAfter: number; bagPenalty: number } {
  let bagsAfter = previous + added;
  let bagPenalty = 0;
  while (bagsAfter >= config.bagLimit) {
    bagsAfter -= config.bagLimit;
    bagPenalty += config.bagPenalty;
  }
  return { bagsAfter, bagPenalty };
}

/** Scores a sequence of hands with bag carry-over, penalties and running totals. */
export function computeHandResults(hands: readonly HandRecord[], ctx: GameContext): HandResult[] {
  const totals: [number, number] = [0, 0];
  const bags: [number, number] = [0, 0];

  return hands.map((hand) => {
    const scores = scoreHand(hand.input, ctx.config);
    const teams = scores.map((score, index) => {
      const team = index as TeamIndex;
      const carried = carryBags(bags[team], score.bagsAdded, ctx.config);
      const pointsWithPenalty = score.points - carried.bagPenalty;
      bags[team] = carried.bagsAfter;
      totals[team] += pointsWithPenalty;
      return {
        ...score,
        ...carried,
        pointsWithPenalty,
        totalAfter: totals[team],
      } satisfies TeamHandResult;
    }) as [TeamHandResult, TeamHandResult];

    return {
      id: hand.id,
      number: hand.number,
      dealer: dealerOf(hand.number, ctx.firstDealer),
      input: hand.input,
      teams,
    };
  });
}

function finalTotals(results: readonly HandResult[]): [number, number] {
  const last = results.at(-1);
  return last ? [last.teams[0].totalAfter, last.teams[1].totalAfter] : [0, 0];
}

function finalBags(results: readonly HandResult[]): [number, number] {
  const last = results.at(-1);
  return last ? [last.teams[0].bagsAfter, last.teams[1].bagsAfter] : [0, 0];
}

/** Running totals after all hands; zero for an empty game. */
export function computeTotals(hands: readonly HandRecord[], ctx: GameContext): [number, number] {
  return finalTotals(computeHandResults(hands, ctx));
}

/** Carried bags after all hands; zero for an empty game. */
export function computeBags(hands: readonly HandRecord[], ctx: GameContext): [number, number] {
  return finalBags(computeHandResults(hands, ctx));
}

/** Evaluates target and floor conditions together after a hand. */
export function getOutcome(totals: readonly [number, number], config: SpadesConfig): Outcome {
  const over0 = totals[0] >= config.target;
  const over1 = totals[1] >= config.target;
  if (over0 || over1) {
    if (over0 && over1) {
      if (totals[0] === totals[1]) return { winner: null, reason: null };
      return { winner: totals[0] > totals[1] ? 0 : 1, reason: 'target' };
    }
    return { winner: over0 ? 0 : 1, reason: 'target' };
  }

  const floor0 = totals[0] <= config.floor;
  const floor1 = totals[1] <= config.floor;
  if (floor0 && floor1) {
    if (totals[0] === totals[1]) return { winner: null, reason: null };
    return { winner: totals[0] > totals[1] ? 0 : 1, reason: 'floor' };
  }
  if (floor0) return { winner: 1, reason: 'floor' };
  if (floor1) return { winner: 0, reason: 'floor' };
  return { winner: null, reason: null };
}

/** Replays entries in order, renumbering them and stopping after a deciding hand. */
export function rebuildHands(
  entries: readonly Pick<HandRecord, 'id' | 'input'>[],
  ctx: GameContext,
): HandRecord[] {
  const hands: HandRecord[] = [];
  for (const entry of entries) {
    hands.push(createHandRecord(entry.id, hands.length + 1, entry.input, ctx.config));
    if (getOutcome(computeTotals(hands, ctx), ctx.config).winner !== null) break;
  }
  return hands;
}

export function isGameOver(hands: readonly HandRecord[], ctx: GameContext): boolean {
  return getOutcome(computeTotals(hands, ctx), ctx.config).winner !== null;
}

function emptyNilStats(): NilStats {
  return { attempted: 0, made: 0, blindAttempted: 0, blindMade: 0 };
}

/** Full summary for either a naturally finished or manually ended game. */
export function computeResult(hands: readonly HandRecord[], ctx: GameContext): GameResult {
  const results = computeHandResults(hands, ctx);
  const totals = finalTotals(results);
  const bags = finalBags(results);
  const outcome = getOutcome(totals, ctx.config);
  const nil: [NilStats, NilStats, NilStats, NilStats] = [
    emptyNilStats(),
    emptyNilStats(),
    emptyNilStats(),
    emptyNilStats(),
  ];
  const bagPenalties: [number, number] = [0, 0];

  for (const hand of hands) {
    hand.input.forEach((player, index) => {
      if (player.kind === 'nil') {
        nil[index].attempted += 1;
        if (player.tricks === 0) nil[index].made += 1;
      } else if (player.kind === 'blindNil') {
        nil[index].blindAttempted += 1;
        if (player.tricks === 0) nil[index].blindMade += 1;
      }
    });
  }
  for (const result of results) {
    bagPenalties[0] += result.teams[0].bagPenalty;
    bagPenalties[1] += result.teams[1].bagPenalty;
  }

  const margin =
    outcome.winner === null ? 0 : totals[outcome.winner] - totals[outcome.winner === 0 ? 1 : 0];

  return {
    winner: outcome.winner,
    reason: outcome.reason,
    totals,
    bags,
    margin,
    handsPlayed: hands.length,
    nil,
    bagPenalties,
  };
}
