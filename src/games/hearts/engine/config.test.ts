import {
  DEFAULT_MOON_RULE,
  DEFAULT_TARGET,
  MOON_RULE_OPTIONS,
  TARGET_OPTIONS,
  getConfig,
} from './index';

describe('getConfig', () => {
  it('builds a config for each target and moon rule', () => {
    expect(getConfig(100)).toEqual({
      target: 100,
      moonRule: 'othersAdd',
      heartPoints: 1,
      queenPoints: 13,
      handPoints: 26,
    });
    expect(getConfig(50, 'shooterSubtracts').moonRule).toBe('shooterSubtracts');
    expect(getConfig(150).target).toBe(150);
  });
});

describe('setup options', () => {
  it('offers the defaults among the selectable options', () => {
    expect(TARGET_OPTIONS.map((option) => option.value)).toContain(DEFAULT_TARGET);
    expect(MOON_RULE_OPTIONS.map((option) => option.value)).toContain(DEFAULT_MOON_RULE);
  });
});
