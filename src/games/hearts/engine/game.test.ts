import {
  ERROR_QUEEN_RANGE,
  InvalidHandError,
  computeHandResults,
  computeResult,
  computeTotals,
  createHandRecord,
  getConfig,
  isGameOver,
  rebuildHands,
  scoreHand,
} from './index';
import type {
  GameContext,
  HandEntry,
  HandInput,
  MoonRule,
  PlayerIndex,
  TargetScore,
} from './index';

function ctx(
  firstDealer: PlayerIndex = 0,
  target: TargetScore = 100,
  moonRule: MoonRule = 'othersAdd',
): GameContext {
  return { firstDealer, config: getConfig(target, moonRule) };
}

function input(hearts: [number, number, number, number], queen: PlayerIndex): HandInput {
  return { hearts, queen };
}

function entry(id: string, handInput: HandInput): HandEntry {
  return { id, input: handInput };
}

describe('createHandRecord', () => {
  it('wraps a valid input as a numbered record', () => {
    const record = createHandRecord('h1', 3, input([5, 4, 3, 1], 2), getConfig(100));
    expect(record).toEqual({ id: 'h1', number: 3, input: { hearts: [5, 4, 3, 1], queen: 2 } });
  });

  it('copies the hearts array so the record is independent of the caller', () => {
    const source = input([5, 4, 3, 1], 0);
    const record = createHandRecord('h1', 1, source, getConfig(100));
    expect(record.input.hearts).not.toBe(source.hearts);
  });

  it('throws InvalidHandError carrying every validation error', () => {
    const bad = input([5, 4, 3, 0], 9 as never);
    let thrown: unknown;
    try {
      createHandRecord('h1', 1, bad, getConfig(100));
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(InvalidHandError);
    expect(thrown).toBeInstanceOf(Error);
    expect((thrown as InvalidHandError).errors).toHaveLength(2);
    expect((thrown as InvalidHandError).errors).toContain(ERROR_QUEEN_RANGE);
    expect((thrown as InvalidHandError).message).toContain(ERROR_QUEEN_RANGE);
  });
});

describe('rebuildHands', () => {
  // Target 50. Totals: 26/26/0/26 (p2 moon), 44/30/3/27, 61/34/7/28 -> decided at hand 3, winner p2.
  const moonP2 = entry('a', input([0, 0, 13, 0], 2));
  const second = entry('b', input([5, 4, 3, 1], 0));
  const third = entry('c', input([4, 4, 4, 1], 0));
  const trailing = entry('d', input([0, 0, 0, 13], 3));
  const context = ctx(0, 50);

  it('keeps every entry while the game is undecided and numbers them from 1', () => {
    const hands = rebuildHands([moonP2, second], context);
    expect(hands.map((h) => h.id)).toEqual(['a', 'b']);
    expect(hands.map((h) => h.number)).toEqual([1, 2]);
    expect(hands[1].input).toEqual(second.input);
  });

  it('returns no hands for no entries', () => {
    expect(rebuildHands([], context)).toEqual([]);
  });

  it('stops after the hand that decides the game and drops the rest', () => {
    const hands = rebuildHands([moonP2, second, third, trailing], context);
    expect(hands.map((h) => h.id)).toEqual(['a', 'b', 'c']);
    expect(isGameOver(hands, context)).toBe(true);
  });

  it('keeps playing through a tie for the lowest total even when someone is over target', () => {
    const tiedLowest = [entry('a', input([13, 0, 0, 0], 0)), entry('b', input([0, 13, 0, 0], 1))];
    // 26/26/52/52: over target but p0 and p1 tie for lowest.
    expect(rebuildHands(tiedLowest, context)).toHaveLength(2);

    // p1 takes 5 hearts + the queen: 26/44/56/56 -> p0 uniquely lowest, so hand 4 is dropped.
    const broken = [...tiedLowest, entry('c', input([0, 5, 4, 4], 1)), trailing];
    expect(rebuildHands(broken, context).map((h) => h.id)).toEqual(['a', 'b', 'c']);
  });

  it('throws InvalidHandError for an invalid entry', () => {
    const bad = entry('x', input([5, 4, 3, 0], 0));
    expect(() => rebuildHands([moonP2, bad], context)).toThrow(InvalidHandError);
  });

  describe('editing a past hand', () => {
    it('can change the winner', () => {
      // Hand 1 becomes a moon by p1: 26/0/26/26 -> ... -> 61/8/33/28.
      const edited = [entry('a', input([0, 13, 0, 0], 1)), second, third];
      const hands = rebuildHands(edited, context);
      expect(hands).toHaveLength(3);
      expect(computeTotals(hands, context)).toEqual([61, 8, 33, 28]);
      expect(computeResult(hands, context).winner).toBe(1);
    });

    it('revives a decided game when the deciding hand no longer decides it', () => {
      expect(isGameOver(rebuildHands([moonP2, second, third], context), context)).toBe(true);

      // Hand 3 now gives p3 the queen: 47/33/6/44 -> nobody has reached 50.
      const softer = entry('c', input([3, 3, 3, 4], 3));
      const revived = rebuildHands([moonP2, second, softer], context);
      expect(revived).toHaveLength(3);
      expect(computeTotals(revived, context)).toEqual([47, 33, 6, 44]);
      expect(isGameOver(revived, context)).toBe(false);

      // Play continues: the next hand (a moon by p3) decides it again.
      const continued = rebuildHands([moonP2, second, softer, trailing], context);
      expect(continued).toHaveLength(4);
      expect(computeTotals(continued, context)).toEqual([73, 59, 32, 44]);
      expect(isGameOver(continued, context)).toBe(true);
    });

    it('drops later hands when an earlier edit decides the game sooner', () => {
      // Hand 2 becomes raw 24/1/1/0 -> 50/27/1/26: p0 reaches 50 and p2 is uniquely lowest.
      const harsher = entry('b', input([11, 1, 1, 0], 0));
      const hands = rebuildHands([moonP2, harsher, third], context);
      expect(hands.map((h) => h.id)).toEqual(['a', 'b']);
      expect(computeTotals(hands, context)).toEqual([50, 27, 1, 26]);
    });
  });
});

/** Small deterministic LCG so the property test is reproducible. */
function makeRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

/** A valid hand: 13 hearts dealt at random, a random queen taker, and a 10% chance of a moon. */
function randomHand(random: () => number): HandInput {
  if (random() < 0.1) {
    const shooter = Math.floor(random() * 4) as PlayerIndex;
    const hearts: [number, number, number, number] = [0, 0, 0, 0];
    hearts[shooter] = 13;
    return { hearts, queen: shooter };
  }
  const hearts: [number, number, number, number] = [0, 0, 0, 0];
  for (let heart = 0; heart < 13; heart++) hearts[Math.floor(random() * 4)] += 1;
  return { hearts, queen: Math.floor(random() * 4) as PlayerIndex };
}

/** Independent oracle: replay the entries from scratch and stop at the first decided prefix. */
function replay(entries: readonly HandEntry[], context: GameContext) {
  const totals = [0, 0, 0, 0];
  const prefixTotals: number[][] = [];
  for (const { input: handInput } of entries) {
    const { points } = scoreHand(handInput, context.config);
    points.forEach((value, player) => (totals[player] += value));
    prefixTotals.push([...totals]);
    const lowest = Math.min(...totals);
    const overTarget = Math.max(...totals) >= context.config.target;
    if (overTarget && totals.filter((total) => total === lowest).length === 1) break;
  }
  return prefixTotals;
}

describe('rebuildHands (property)', () => {
  const moonRules: MoonRule[] = ['othersAdd', 'shooterSubtracts'];

  it.each(moonRules)('matches a from-scratch replay after editing any hand (%s)', (moonRule) => {
    for (let seed = 1; seed <= 40; seed++) {
      const random = makeRandom(seed);
      const context = ctx(Math.floor(random() * 4) as PlayerIndex, 50, moonRule);
      const entries = Array.from({ length: 40 }, (_, i) => entry(`h${i}`, randomHand(random)));

      const hands = rebuildHands(entries, context);
      expect(hands.map((h) => h.number)).toEqual(hands.map((_, i) => i + 1));
      for (let count = 1; count < hands.length; count++) {
        expect(isGameOver(hands.slice(0, count), context)).toBe(false);
      }
      if (hands.length < entries.length) expect(isGameOver(hands, context)).toBe(true);

      // Edit any hand up to the deciding one; later (previously dropped) entries may come back.
      const index = Math.floor(random() * hands.length);
      const edited = entries.map((e, i) => (i === index ? entry(e.id, randomHand(random)) : e));
      const rebuilt = rebuildHands(edited, context);
      const expected = replay(edited, context);

      expect(rebuilt).toHaveLength(expected.length);
      expect(rebuilt.map((h) => h.id)).toEqual(edited.slice(0, expected.length).map((e) => e.id));
      const results = computeHandResults(rebuilt, context);
      expect(results.map((r) => r.totalsAfter)).toEqual(expected);
      expect(computeTotals(rebuilt, context)).toEqual(expected[expected.length - 1]);
    }
  });
});
