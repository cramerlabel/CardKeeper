import { InvalidHandError, validateHand } from './game';
import { teamPlayers } from './teams';
import type { HandInput, SpadesConfig, TeamHandScore, TeamIndex } from './types';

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
