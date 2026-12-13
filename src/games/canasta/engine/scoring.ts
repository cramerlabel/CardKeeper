import {
  MAX_CANASTAS_PER_SIDE,
  MAX_CARD_POINTS_PER_HAND,
  MIN_CANASTA_CARD_POINTS,
  initialMeldRequirement,
} from './config';
import type {
  CanastaConfig,
  GameContext,
  HandFinish,
  HandInput,
  InitialMeldWarning,
  SideHandInput,
  SideHandScore,
  TeamIndex,
} from './types';

const SIDE_FIELD_LABELS: Readonly<Record<keyof SideHandInput, string>> = {
  meldedCardPoints: 'melded card points',
  naturalCanastas: 'natural canastas',
  mixedCanastas: 'mixed canastas',
  redThrees: 'red threes',
  cardsRemainingPoints: 'cards remaining points',
};

export const ERROR_HAND_SIDES = 'A hand must include exactly two side entries.';
export const ERROR_FINISH = 'Choose stock exhausted or a side that went out.';
export const ERROR_RED_THREE_TOTAL = 'Both sides together cannot record more than 4 red threes.';
export const ERROR_COMBINED_CARD_POINTS =
  'Both sides together cannot exceed 1,180 melded and remaining card points.';
export const ERROR_TWO_PLAYER_OUT_REMAINING =
  'In two-player mode, the side going out must have 0 cards remaining.';
export const WARNING_INITIAL_MELD =
  "Melded card points are below this hand's initial-meld requirement.";

export function errorInvalidSide(side: TeamIndex): string {
  return `Side ${side + 1} must include all five scoring fields.`;
}

export function errorInvalidField(side: TeamIndex, field: keyof SideHandInput): string {
  return `Side ${side + 1} ${SIDE_FIELD_LABELS[field]} must be a finite, safe, non-negative whole number.`;
}

export function errorRedThreeRange(side: TeamIndex): string {
  return `Side ${side + 1} red threes must be from 0 to 4.`;
}

export function errorCanastaLimit(side: TeamIndex): string {
  return `Side ${side + 1} cannot record more than ${MAX_CANASTAS_PER_SIDE} canastas.`;
}

export function errorCanastaMeldPoints(side: TeamIndex, required: number): string {
  return `Side ${side + 1} needs at least ${required} melded card points for its canastas.`;
}

export function errorSideCardPoints(side: TeamIndex): string {
  return `Side ${side + 1} melded and remaining card points cannot exceed ${MAX_CARD_POINTS_PER_HAND.toLocaleString('en-US')}.`;
}

export function errorCanastasToGoOut(side: TeamIndex, required: 1 | 2): string {
  return `Side ${side + 1} needs at least ${required} canasta${required === 1 ? '' : 's'} to go out.`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonNegativeSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function parseFinish(value: unknown): HandFinish | null {
  if (!isRecord(value)) return null;
  if (value.kind === 'stockExhausted') return { kind: 'stockExhausted' };
  if (
    value.kind === 'out' &&
    (value.side === 0 || value.side === 1) &&
    typeof value.concealed === 'boolean'
  ) {
    return { kind: 'out', side: value.side, concealed: value.concealed };
  }
  return null;
}

interface ValidatedSide {
  meldedCardPoints: number | null;
  naturalCanastas: number | null;
  mixedCanastas: number | null;
  redThrees: number | null;
  cardsRemainingPoints: number | null;
}

function parseSide(value: unknown, side: TeamIndex, errors: string[]): ValidatedSide | null {
  if (!isRecord(value)) {
    errors.push(errorInvalidSide(side));
    return null;
  }

  const parseField = (field: keyof SideHandInput): number | null => {
    const fieldValue = value[field];
    if (!isNonNegativeSafeInteger(fieldValue)) {
      errors.push(errorInvalidField(side, field));
      return null;
    }
    return fieldValue;
  };

  return {
    meldedCardPoints: parseField('meldedCardPoints'),
    naturalCanastas: parseField('naturalCanastas'),
    mixedCanastas: parseField('mixedCanastas'),
    redThrees: parseField('redThrees'),
    cardsRemainingPoints: parseField('cardsRemainingPoints'),
  };
}

function canastaCount(side: ValidatedSide): number | null {
  if (side.naturalCanastas === null || side.mixedCanastas === null) return null;
  return side.naturalCanastas + side.mixedCanastas;
}

function cardPointTotal(side: ValidatedSide | null): number | null {
  if (!side) return null;
  if (side.meldedCardPoints === null || side.cardsRemainingPoints === null) return null;
  return side.meldedCardPoints + side.cardsRemainingPoints;
}

/** Returns every independent problem with the hand; an empty array means it is valid. */
export function validateHand(input: HandInput, context: GameContext): string[] {
  const errors: string[] = [];
  const candidate: unknown = input;
  const record = isRecord(candidate) ? candidate : null;
  const rawSides: readonly unknown[] | null =
    record && Array.isArray(record.sides) ? record.sides : null;
  const finish = parseFinish(record?.finish);

  if (!rawSides || rawSides.length !== 2) errors.push(ERROR_HAND_SIDES);
  if (!finish) errors.push(ERROR_FINISH);

  const validatedSides = [
    parseSide(rawSides?.[0], 0, errors),
    parseSide(rawSides?.[1], 1, errors),
  ] as const;

  const sideCardPointTotals = validatedSides.map((side) => cardPointTotal(side));
  validatedSides.forEach((side, index) => {
    if (!side) return;
    const team = index as TeamIndex;
    const canastas = canastaCount(side);

    if (side.redThrees !== null && side.redThrees > 4) {
      errors.push(errorRedThreeRange(team));
    }
    if (canastas !== null && canastas > MAX_CANASTAS_PER_SIDE) {
      errors.push(errorCanastaLimit(team));
    }
    if (
      canastas !== null &&
      side.meldedCardPoints !== null &&
      side.meldedCardPoints < canastas * MIN_CANASTA_CARD_POINTS
    ) {
      errors.push(errorCanastaMeldPoints(team, canastas * MIN_CANASTA_CARD_POINTS));
    }
    const pointTotal = sideCardPointTotals[index];
    if (pointTotal !== null && pointTotal > MAX_CARD_POINTS_PER_HAND) {
      errors.push(errorSideCardPoints(team));
    }
  });

  const redThrees0 = validatedSides[0]?.redThrees;
  const redThrees1 = validatedSides[1]?.redThrees;
  if (
    typeof redThrees0 === 'number' &&
    typeof redThrees1 === 'number' &&
    redThrees0 + redThrees1 > 4
  ) {
    errors.push(ERROR_RED_THREE_TOTAL);
  }

  const point0 = sideCardPointTotals[0];
  const point1 = sideCardPointTotals[1];
  if (point0 !== null && point1 !== null && point0 + point1 > MAX_CARD_POINTS_PER_HAND) {
    errors.push(ERROR_COMBINED_CARD_POINTS);
  }

  if (finish?.kind === 'out') {
    const outSide = validatedSides[finish.side];
    const canastas = outSide ? canastaCount(outSide) : null;
    if (canastas !== null && canastas < context.config.canastasToGoOut) {
      errors.push(errorCanastasToGoOut(finish.side, context.config.canastasToGoOut));
    }
    const cardsRemaining = outSide?.cardsRemainingPoints;
    if (
      context.config.mode === 'twoPlayer' &&
      typeof cardsRemaining === 'number' &&
      cardsRemaining !== 0
    ) {
      errors.push(ERROR_TWO_PLAYER_OUT_REMAINING);
    }
  }

  return errors;
}

function concealedOutSide(input: HandInput): TeamIndex | null {
  return input.finish.kind === 'out' && input.finish.concealed ? input.finish.side : null;
}

/** Advisory minimum-meld warnings; these never participate in hand validation. */
export function initialMeldWarnings(
  input: HandInput,
  _context: GameContext,
  totalsBefore: readonly [number, number],
): InitialMeldWarning[] {
  const concealedSide = concealedOutSide(input);
  const warnings: InitialMeldWarning[] = [];

  input.sides.forEach((side, index) => {
    const team = index as TeamIndex;
    const required = initialMeldRequirement(totalsBefore[team]);
    if (team !== concealedSide && side.meldedCardPoints > 0 && side.meldedCardPoints < required) {
      warnings.push({
        side: team,
        required,
        melded: side.meldedCardPoints,
        message: WARNING_INITIAL_MELD,
      });
    }
  });

  return warnings;
}

function redThreePoints(count: number, melded: boolean, config: CanastaConfig): number {
  if (count === 4) return melded ? config.allRedThreesBonus : -config.allRedThreesBonus;
  return melded ? count * config.redThreeBonus : -count * config.redThreeBonus;
}

function scoreSide(
  input: SideHandInput,
  side: TeamIndex,
  finish: HandFinish,
  config: CanastaConfig,
): SideHandScore {
  const melded = input.meldedCardPoints > 0;
  const naturalCanastaPoints = input.naturalCanastas * config.naturalCanastaBonus;
  const mixedCanastaPoints = input.mixedCanastas * config.mixedCanastaBonus;
  const redPoints = redThreePoints(input.redThrees, melded, config);
  const wentOut = finish.kind === 'out' && finish.side === side;
  const outPoints = wentOut
    ? finish.concealed
      ? config.concealedOutBonus
      : config.goingOutBonus
    : 0;

  return {
    side,
    meldedCardPoints: input.meldedCardPoints,
    naturalCanastaPoints,
    mixedCanastaPoints,
    redThreePoints: redPoints,
    outPoints,
    cardsRemainingPoints: input.cardsRemainingPoints,
    points:
      input.meldedCardPoints +
      naturalCanastaPoints +
      mixedCanastaPoints +
      redPoints +
      outPoints -
      input.cardsRemainingPoints,
  };
}

/** Scores a validated hand without mutating it. */
export function scoreHand(
  input: HandInput,
  context: GameContext,
): readonly [SideHandScore, SideHandScore] {
  return [
    scoreSide(input.sides[0], 0, input.finish, context.config),
    scoreSide(input.sides[1], 1, input.finish, context.config),
  ];
}
