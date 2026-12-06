import {
  DEFAULT_MOON_RULE,
  DEFAULT_TARGET,
  HAND_POINTS,
  HEARTS_PER_HAND,
  MOON_RULE_OPTIONS,
  PASS_LABELS,
  PLAYER_COUNT,
  QUEEN_POINTS,
  TARGET_OPTIONS,
  getConfig,
} from './index';
import type { MoonRule, PassDirection, TargetScore } from './index';

describe('constants', () => {
  it('matches the Hearts rules', () => {
    expect(PLAYER_COUNT).toBe(4);
    expect(HEARTS_PER_HAND).toBe(13);
    expect(QUEEN_POINTS).toBe(13);
    expect(HAND_POINTS).toBe(26);
    expect(DEFAULT_TARGET).toBe(100);
    expect(DEFAULT_MOON_RULE).toBe('othersAdd');
  });
});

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
  it('lists the three targets in order', () => {
    expect(TARGET_OPTIONS.map((option) => option.value)).toEqual([
      50, 100, 150,
    ] satisfies TargetScore[]);
    expect(TARGET_OPTIONS.every((option) => option.label.length > 0)).toBe(true);
  });

  it('lists both moon rules with captions', () => {
    expect(MOON_RULE_OPTIONS.map((option) => option.value)).toEqual([
      'othersAdd',
      'shooterSubtracts',
    ] satisfies MoonRule[]);
    expect(MOON_RULE_OPTIONS.every((option) => option.caption.length > 0)).toBe(true);
  });

  it('labels every pass direction', () => {
    const directions: PassDirection[] = ['left', 'right', 'across', 'hold'];
    for (const direction of directions) {
      expect(PASS_LABELS[direction]).toBeTruthy();
    }
  });
});
