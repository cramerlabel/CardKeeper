import { STANDARD_CONFIG, SHORT_CONFIG } from '../cribbage/engine';
import {
  HAND_POINTS,
  HEARTS_PER_HAND,
  QUEEN_POINTS,
  TARGET_OPTIONS,
  getConfig as getHeartsConfig,
  scoreHand,
} from '../hearts/engine';
import {
  TARGET_OPTIONS as SPADES_TARGET_OPTIONS,
  getConfig as getSpadesConfig,
  scoreHand as scoreSpadesHand,
} from '../spades/engine';
import { games } from '../registry';
import { getRules } from './index';

describe('game rules', () => {
  it.each(games.map((g) => g.id))('has rules content for %s', (id) => {
    const rules = getRules(id);
    expect(rules).toBeDefined();
    expect(rules?.summary.length).toBeGreaterThan(0);
    expect(rules?.sections.map((s) => s.title)).toEqual(
      expect.arrayContaining(['Goal', 'Winning the game']),
    );
    expect(rules?.sections.some((s) => (s.scoring?.length ?? 0) > 0)).toBe(true);
  });

  it('returns undefined for unknown games', () => {
    expect(getRules('missing')).toBeUndefined();
  });

  it('keeps Gin Rummy numbers in sync with the scoring config', () => {
    const text = JSON.stringify(getRules('ginRummy'));
    expect(text).toContain('25 + opponent');
    expect(text).toContain('31 + opponent');
  });

  it('keeps Cribbage numbers in sync with the engine config', () => {
    const rules = getRules('cribbage');
    const text = JSON.stringify(rules);
    expect(text).toContain(`First to ${STANDARD_CONFIG.target}`);
    expect(text).toContain(`${SHORT_CONFIG.target} in a short game`);
    expect(text).toContain(`fewer than ${STANDARD_CONFIG.skunkLine} points`);
    expect(text).toContain(`fewer than ${STANDARD_CONFIG.doubleSkunkLine} points`);
    expect(text).toContain(`${SHORT_CONFIG.skunkLine} short game`);
  });

  it('keeps Hearts rules and worked example in sync with the engine', () => {
    const text = JSON.stringify(getRules('hearts'));
    for (const { value } of TARGET_OPTIONS) {
      expect(text).toContain(String(value));
    }
    const config = getHeartsConfig(100);
    const worked = scoreHand({ hearts: [5, 4, 3, 1], queen: 2 }, config);
    expect(text).toContain(`all ${HEARTS_PER_HAND} hearts`);
    expect(text).toContain(`${QUEEN_POINTS} points`);
    expect(text).toContain(`${HAND_POINTS} points`);
    expect(text).toContain(`scores are ${worked.raw.join(', ')}`);
    expect(text).toContain('lowest total is tied, play continues');
  });

  it('keeps Spades rules and worked example in sync with the engine', () => {
    const text = JSON.stringify(getRules('spades'));
    for (const { value } of SPADES_TARGET_OPTIONS) {
      const config = getSpadesConfig(value, true);
      expect(text).toContain(String(config.target));
      expect(text).toContain(String(config.floor));
    }
    const config = getSpadesConfig(500, true);
    const worked = scoreSpadesHand(
      [
        { kind: 'bid', bid: 3, tricks: 4 },
        { kind: 'bid', bid: 3, tricks: 3 },
        { kind: 'bid', bid: 2, tricks: 2 },
        { kind: 'bid', bid: 3, tricks: 4 },
      ],
      config,
    );
    expect(text).toContain(`${config.pointsPerBid} points per bid trick`);
    expect(text).toContain(`Every ${config.bagLimit} bags`);
    expect(text).toContain(`${config.bagPenalty} points`);
    expect(text).toContain(`+${config.nilBonus}`);
    expect(text).toContain(`+${config.blindNilBonus}`);
    expect(text).toContain(`score ${worked.map(({ points }) => points).join(' and ')}`);
    expect(text).toContain('totals are exactly tied, play another hand');
  });
});
