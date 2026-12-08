export type PlayerIndex = 0 | 1 | 2 | 3;
export type TeamIndex = 0 | 1;
export type BidKind = 'bid' | 'nil' | 'blindNil';
export type SpadesTarget = 500 | 300 | 200;
export type SpadesFloor = -200 | -150 | -100;

export interface PlayerHand {
  kind: BidKind;
  bid: number;
  tricks: number;
}

export type HandInput = readonly [PlayerHand, PlayerHand, PlayerHand, PlayerHand];

export interface SpadesConfig {
  target: SpadesTarget;
  floor: SpadesFloor;
  blindNilEnabled: boolean;
  pointsPerBid: number;
  bagPoint: number;
  bagLimit: number;
  bagPenalty: number;
  nilBonus: number;
  blindNilBonus: number;
  nilTricksCountAsBags: boolean;
}

export interface GameContext {
  firstDealer: PlayerIndex;
  config: SpadesConfig;
}

export interface TeamHandScore {
  team: TeamIndex;
  contractBid: number;
  contractTricks: number;
  madeContract: boolean;
  bidPoints: number;
  bagsAdded: number;
  bagPoints: number;
  nilPoints: number;
  points: number;
}

export interface HandRecord {
  id: string;
  number: number;
  input: HandInput;
}

export type TeamHandResult = TeamHandScore & {
  bagPenalty: number;
  bagsAfter: number;
  pointsWithPenalty: number;
  totalAfter: number;
};

export interface HandResult {
  id: string;
  number: number;
  dealer: PlayerIndex;
  input: HandInput;
  teams: [TeamHandResult, TeamHandResult];
}

export interface Outcome {
  winner: TeamIndex | null;
  reason: 'target' | 'floor' | null;
}

export interface NilStats {
  attempted: number;
  made: number;
  blindAttempted: number;
  blindMade: number;
}

export interface GameResult {
  winner: TeamIndex | null;
  reason: 'target' | 'floor' | null;
  totals: [number, number];
  bags: [number, number];
  margin: number;
  handsPlayed: number;
  nil: [NilStats, NilStats, NilStats, NilStats];
  bagPenalties: [number, number];
}
