import type { BidKind, SpadesConfig, SpadesTarget } from './types';

export const TRICKS_PER_HAND = 13;
export const MAX_BID = 13;
export const PLAYER_COUNT = 4;

const FLOORS: Record<SpadesTarget, SpadesConfig['floor']> = {
  500: -200,
  300: -150,
  200: -100,
};

export function getConfig(target: SpadesTarget, blindNil: boolean): SpadesConfig {
  return {
    target,
    floor: FLOORS[target],
    blindNilEnabled: blindNil,
    pointsPerBid: 10,
    bagPoint: 1,
    bagLimit: 10,
    bagPenalty: 100,
    nilBonus: 100,
    blindNilBonus: 200,
    nilTricksCountAsBags: true,
  };
}

export interface TargetOption {
  value: SpadesTarget;
  label: string;
  floorCaption: string;
}

export const TARGET_OPTIONS: readonly TargetOption[] = [
  { value: 500, label: '500 · Standard', floorCaption: 'Floor −200' },
  { value: 300, label: '300 · Medium', floorCaption: 'Floor −150' },
  { value: 200, label: '200 · Short', floorCaption: 'Floor −100' },
];

export const BID_KIND_LABELS: Readonly<Record<BidKind, string>> = {
  bid: 'Bid',
  nil: 'Nil',
  blindNil: 'Blind Nil',
};
