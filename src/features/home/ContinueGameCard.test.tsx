import { StyleSheet, Text } from 'react-native';
import { act, create } from 'react-test-renderer';

import { ContinueGameCard } from './ContinueGameCard';

jest.mock('@expo/vector-icons', () => ({ MaterialCommunityIcons: () => null }));
jest.mock('@/utils/haptics', () => ({ haptics: { tap: jest.fn() } }));

describe('ContinueGameCard', () => {
  it('keeps the existing row layout for two players', () => {
    let renderer!: ReturnType<typeof create>;
    act(() => {
      renderer = create(
        <ContinueGameCard
          gameName="Gin Rummy"
          players={['Ann', 'Bob']}
          totals={[40, 25]}
          progressLabel="3 hands played"
          onContinue={jest.fn()}
          onDiscard={jest.fn()}
        />,
      );
    });

    const scoreRow = renderer.root.findByProps({
      accessible: true,
      accessibilityLabel: 'Ann 40, Bob 25. 3 hands played.',
    });
    expect(StyleSheet.flatten(scoreRow.props.style)).not.toMatchObject({ flexWrap: 'wrap' });
    expect(scoreRow.findAllByType(Text).some((text) => text.props.children === 'vs')).toBe(true);
  });

  it('shows four players in a wrapping grid and in the accessibility label', () => {
    let renderer!: ReturnType<typeof create>;
    act(() => {
      renderer = create(
        <ContinueGameCard
          gameName="Hearts"
          players={['Ann', 'Bob', 'Cy', 'Dee']}
          totals={[8, 12, 3, 20]}
          progressLabel="2 hands played"
          onContinue={jest.fn()}
          onDiscard={jest.fn()}
        />,
      );
    });

    const scoreRow = renderer.root.findByProps({
      accessible: true,
      accessibilityLabel: 'Ann 8, Bob 12, Cy 3, Dee 20. 2 hands played.',
    });
    expect(StyleSheet.flatten(scoreRow.props.style)).toMatchObject({ flexWrap: 'wrap' });
    expect(scoreRow.props.accessibilityLabel).toBe('Ann 8, Bob 12, Cy 3, Dee 20. 2 hands played.');
  });
});
