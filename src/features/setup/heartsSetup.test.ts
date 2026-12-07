import { buildSetup, resolveFirstDealer } from './heartsSetup';

describe('resolveFirstDealer', () => {
  it('returns a specific dealer without drawing', () => {
    const random = jest.fn(() => 0.99);
    expect(resolveFirstDealer(2, random)).toBe(2);
    expect(random).not.toHaveBeenCalled();
  });

  it('maps random draws to the four seating positions', () => {
    expect(resolveFirstDealer('random', () => 0)).toBe(0);
    expect(resolveFirstDealer('random', () => 0.25)).toBe(1);
    expect(resolveFirstDealer('random', () => 0.5)).toBe(2);
    expect(resolveFirstDealer('random', () => 0.99)).toBe(3);
  });

  it('stays in range when the random source is outside [0, 1)', () => {
    expect(resolveFirstDealer('random', () => -1)).toBe(0);
    expect(resolveFirstDealer('random', () => 1)).toBe(3);
  });

  it('uses Math.random by default', () => {
    const spy = jest.spyOn(Math, 'random').mockReturnValue(0.5);
    try {
      expect(resolveFirstDealer('random')).toBe(2);
    } finally {
      spy.mockRestore();
    }
  });
});

describe('buildSetup', () => {
  it('trims names, fills blanks and resolves the selected options', () => {
    expect(
      buildSetup(
        {
          names: [' Ann ', '', 'Cy', ' Dee'],
          target: 150,
          moonRule: 'shooterSubtracts',
          dealer: 'random',
        },
        () => 0.75,
      ),
    ).toEqual({
      valid: true,
      errors: [null, null, null, null],
      names: ['Ann', 'Player 2', 'Cy', 'Dee'],
      target: 150,
      moonRule: 'shooterSubtracts',
      firstDealer: 3,
    });
  });

  it('flags duplicates case-insensitively on the later field', () => {
    const setup = buildSetup({
      names: ['Sam', 'Bob', 'Cy', ' sAM '],
      target: 100,
      moonRule: 'othersAdd',
      dealer: 0,
    });

    expect(setup.valid).toBe(false);
    expect(setup.errors).toEqual([null, null, null, 'Players must have different names.']);
  });

  it('treats blank defaults as distinct names', () => {
    expect(
      buildSetup({
        names: ['', '', '', ''],
        target: 100,
        moonRule: 'othersAdd',
        dealer: 0,
      }).valid,
    ).toBe(true);
  });

  it('rejects any player count other than four', () => {
    expect(
      buildSetup({
        names: ['A', 'B', 'C'],
        target: 100,
        moonRule: 'othersAdd',
        dealer: 0,
      }).valid,
    ).toBe(false);
    expect(
      buildSetup({
        names: ['A', 'B', 'C', 'D', 'E'],
        target: 100,
        moonRule: 'othersAdd',
        dealer: 0,
      }).valid,
    ).toBe(false);
  });

  it('rejects unsupported target and moon-rule values at runtime', () => {
    const raw = {
      names: ['A', 'B', 'C', 'D'],
      target: 75,
      moonRule: 'invalid',
      dealer: 0,
    };
    expect(buildSetup(raw as never).valid).toBe(false);
  });

  it('only draws for a random dealer', () => {
    const random = jest.fn(() => 0);
    buildSetup(
      {
        names: ['A', 'B', 'C', 'D'],
        target: 100,
        moonRule: 'othersAdd',
        dealer: 1,
      },
      random,
    );
    expect(random).not.toHaveBeenCalled();

    buildSetup(
      {
        names: ['A', 'B', 'C', 'D'],
        target: 100,
        moonRule: 'othersAdd',
        dealer: 'random',
      },
      random,
    );
    expect(random).toHaveBeenCalledTimes(1);
  });
});
