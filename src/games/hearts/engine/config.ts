import type { HeartsConfig, MoonRule, PassDirection, TargetScore } from './types';

export const PLAYER_COUNT = 4;
export const HEARTS_PER_HAND = 13;
export const QUEEN_POINTS = 13;
export const HAND_POINTS = 26;

export const DEFAULT_TARGET: TargetScore = 100;
export const DEFAULT_MOON_RULE: MoonRule = 'othersAdd';

export function getConfig(
  target: TargetScore,
  moonRule: MoonRule = DEFAULT_MOON_RULE,
): HeartsConfig {
  return {
    target,
    moonRule,
    heartPoints: 1,
    queenPoints: QUEEN_POINTS,
    handPoints: HAND_POINTS,
  };
}

export interface TargetOption {
  value: TargetScore;
  label: string;
}

export const TARGET_OPTIONS: readonly TargetOption[] = [
  { value: 50, label: '50 · Short' },
  { value: 100, label: '100 · Standard' },
  { value: 150, label: '150 · Long' },
];

export interface MoonRuleOption {
  value: MoonRule;
  label: string;
  caption: string;
}

export const MOON_RULE_OPTIONS: readonly MoonRuleOption[] = [
  {
    value: 'othersAdd',
    label: 'Others +26',
    caption: 'Shooter scores 0; every other player scores 26.',
  },
  {
    value: 'shooterSubtracts',
    label: 'Shooter −26',
    caption: 'Shooter scores −26; everyone else scores 0.',
  },
];

export const PASS_LABELS: Record<PassDirection, string> = {
  left: 'Pass left',
  right: 'Pass right',
  across: 'Pass across',
  hold: 'No pass',
};
