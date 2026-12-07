import {
  PLAYER_COUNT,
  type MoonRule,
  type PlayerIndex,
  type TargetScore,
} from '@/games/hearts/engine';

import { defaultName, validateNameList } from './playerNames';

export type FirstDealerChoice = PlayerIndex | 'random';

export type RandomFn = () => number;

export type HeartsNames = [string, string, string, string];

export interface RawHeartsSetup {
  names: readonly string[];
  target: TargetScore;
  moonRule: MoonRule;
  dealer: FirstDealerChoice;
}

export interface HeartsSetup {
  valid: boolean;
  errors: (string | null)[];
  names: HeartsNames;
  target: TargetScore;
  moonRule: MoonRule;
  firstDealer: PlayerIndex;
}

const isSpecificDealer = (choice: FirstDealerChoice): choice is PlayerIndex =>
  choice !== 'random' && Number.isInteger(choice) && choice >= 0 && choice < PLAYER_COUNT;

const isTarget = (target: number): target is TargetScore =>
  target === 50 || target === 100 || target === 150;

const isMoonRule = (moonRule: string): moonRule is MoonRule =>
  moonRule === 'othersAdd' || moonRule === 'shooterSubtracts';

/** Resolves a specific first-dealer choice, or draws one of the four seats. */
export function resolveFirstDealer(
  choice: FirstDealerChoice,
  random: RandomFn = Math.random,
): PlayerIndex {
  if (isSpecificDealer(choice)) return choice;
  const index = Math.min(PLAYER_COUNT - 1, Math.max(0, Math.floor(random() * PLAYER_COUNT)));
  return index as PlayerIndex;
}

/** Validates the Hearts form and resolves the first dealer only when the game starts. */
export function buildSetup(raw: RawHeartsSetup, random: RandomFn = Math.random): HeartsSetup {
  const validation = validateNameList(raw.names);
  const names: HeartsNames = [
    validation.names[0] ?? defaultName(0),
    validation.names[1] ?? defaultName(1),
    validation.names[2] ?? defaultName(2),
    validation.names[3] ?? defaultName(3),
  ];
  const countValid = raw.names.length === PLAYER_COUNT;
  const optionsValid = isTarget(raw.target) && isMoonRule(raw.moonRule);

  return {
    valid: validation.valid && countValid && optionsValid,
    errors: validation.errors,
    names,
    target: raw.target,
    moonRule: raw.moonRule,
    firstDealer: resolveFirstDealer(raw.dealer, random),
  };
}
