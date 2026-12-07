import { Text } from 'react-native';
import { act, create } from 'react-test-renderer';

import { Button } from '@/components/Button';

import { HandPreviewSummary } from './HandPreviewSummary';
import { HeartsStepper } from './HeartsStepper';
import { MoonShortcut } from './MoonShortcut';
import { QueenPicker } from './QueenPicker';
import type { HeartsScorePreview } from './handEntry';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));
jest.mock('@/utils/haptics', () => ({
  haptics: { tap: jest.fn(), selection: jest.fn() },
}));

const PLAYERS = ['Alice', 'Bob', 'Cara', 'Dee'] as const;

describe('Hearts hand-entry components', () => {
  it('steps from empty to zero with minus and one with plus', () => {
    const change = jest.fn();
    let renderer!: ReturnType<typeof create>;
    act(() => {
      renderer = create(
        <HeartsStepper name="Alice" value={null} dealer suggested onChange={change} />,
      );
    });

    act(() => {
      renderer.root
        .findByProps({ accessibilityLabel: 'Decrease Alice hearts taken' })
        .props.onPress();
      renderer.root
        .findByProps({ accessibilityLabel: 'Increase Alice hearts taken' })
        .props.onPress();
    });
    expect(change.mock.calls).toEqual([[0], [1]]);
    expect(renderer.root.findByProps({ children: 'Suggested' })).toBeTruthy();
    expect(
      renderer.root.findByProps({ accessibilityLabel: 'Alice hearts taken, not entered' }),
    ).toBeTruthy();
  });

  it('renders four queen chips with exactly one selected', () => {
    let renderer!: ReturnType<typeof create>;
    act(() => {
      renderer = create(
        <QueenPicker players={PLAYERS} value={2} onChange={jest.fn()} error="Required" />,
      );
    });

    const chips = PLAYERS.map(
      (name) =>
        renderer.root.findAllByProps({
          accessibilityLabel: `${name}, took the queen of spades`,
        })[0],
    );
    expect(chips).toHaveLength(4);
    expect(chips.map((chip) => chip.props.accessibilityState.selected)).toEqual([
      false,
      false,
      true,
      false,
    ]);
  });

  it('opens the moon chooser and applies the chosen player', () => {
    const select = jest.fn();
    let renderer!: ReturnType<typeof create>;
    act(() => {
      renderer = create(<MoonShortcut players={PLAYERS} activePlayer={null} onSelect={select} />);
    });
    act(() => {
      renderer.root.findByType(Button).props.onPress();
    });
    act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Cara shot the moon' }).props.onPress();
    });
    expect(select).toHaveBeenCalledWith(2);
  });

  it('shows hand points, totals, moon banner and winner notice', () => {
    const preview: HeartsScorePreview = {
      points: [26, 26, 0, 26],
      newTotals: [80, 106, 21, 42],
      shooter: 2,
      isMoon: true,
      endsGame: true,
      winner: 2,
    };
    let renderer!: ReturnType<typeof create>;
    act(() => {
      renderer = create(
        <HandPreviewSummary players={PLAYERS} preview={preview} moonRule="othersAdd" />,
      );
    });

    const text = renderer.root
      .findAllByType(Text)
      .map((node) => node.props.children)
      .flat()
      .join('');
    expect(text).toContain('Cara shot the moon — others +26');
    expect(text).toContain('Game ends: Cara wins');
  });

  it('uses the shooter-minus moon wording', () => {
    const preview: HeartsScorePreview = {
      points: [0, 0, -26, 0],
      newTotals: [2, 4, -22, 9],
      shooter: 2,
      isMoon: true,
      endsGame: false,
      winner: null,
    };
    let renderer!: ReturnType<typeof create>;
    act(() => {
      renderer = create(
        <HandPreviewSummary players={PLAYERS} preview={preview} moonRule="shooterSubtracts" />,
      );
    });
    expect(
      renderer.root
        .findAllByType(Text)
        .some((node) => node.props.children.join?.('') === 'Cara −26'),
    ).toBe(true);
  });
});
