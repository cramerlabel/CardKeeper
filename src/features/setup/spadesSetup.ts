import { PLAYER_COUNT, type PlayerIndex, type SpadesTarget } from '@/games/spades/engine';

import { defaultName, validateNameList } from './playerNames';

export type FirstDealerChoice = PlayerIndex | 'random';

export type RandomFn = () => number;

export type SpadesNames = [string, string, string, string];

export interface RawSpadesSetup {
  names: readonly string[];
  target: SpadesTarget;
  blindNil: boolean;
  dealer: FirstDealerChoice;
}

export interface SpadesSetup {
  valid: boolean;
  errors: (string | null)[];
  names: SpadesNames;
  target: SpadesTarget;
  blindNil: boolean;
  firstDealer: PlayerIndex;
}

const isSpecificDealer = (choice: FirstDealerChoice): choice is PlayerIndex =>
  choice !== 'random' && Number.isInteger(choice) && choice >= 0 && choice < PLAYER_COUNT;

const isTarget = (target: number): target is SpadesTarget =>
  target === 500 || target === 300 || target === 200;

export function resolveFirstDealer(
  choice: FirstDealerChoice,
  random: RandomFn = Math.random,
): PlayerIndex {
  if (isSpecificDealer(choice)) return choice;
  const index = Math.min(PLAYER_COUNT - 1, Math.max(0, Math.floor(random() * PLAYER_COUNT)));
  return index as PlayerIndex;
}

export function buildSetup(raw: RawSpadesSetup, random: RandomFn = Math.random): SpadesSetup {
  const validation = validateNameList(raw.names);
  const names: SpadesNames = [
    validation.names[0] ?? defaultName(0),
    validation.names[1] ?? defaultName(1),
    validation.names[2] ?? defaultName(2),
    validation.names[3] ?? defaultName(3),
  ];
  const countValid = raw.names.length === PLAYER_COUNT;
  const optionsValid = isTarget(raw.target) && typeof raw.blindNil === 'boolean';

  return {
    valid: validation.valid && countValid && optionsValid,
    errors: validation.errors,
    names,
    target: raw.target,
    blindNil: raw.blindNil,
    firstDealer: resolveFirstDealer(raw.dealer, random),
  };
}
