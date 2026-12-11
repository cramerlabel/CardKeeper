import { Text } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { Card } from '@/components/Card';

import { SpadesHistory } from './SpadesHistory';
import { SpadesTeamPanel } from './SpadesTeamPanel';
import type { SpadesHistoryRow } from './history';

const players = ['Alice', 'Bob', 'Cara', 'Dee'] as const;
const draftBids = [
  { kind: 'nil' as const, bid: 0 },
  { kind: 'bid' as const, bid: 5 },
  { kind: 'bid' as const, bid: 4 },
  { kind: 'bid' as const, bid: 4 },
] as const;

const row: SpadesHistoryRow = {
  id: 'hand-1',
  handNumber: 1,
  dealer: 0,
  dealerName: 'Alice',
  teams: [
    {
      team: 0,
      label: 'Alice & Cara',
      bidLabel: '4+Nil',
      tricks: 5,
      points: 141,
      runningTotal: 141,
      bags: 1,
      missedContract: false,
    },
    {
      team: 1,
      label: 'Bob & Dee',
      bidLabel: '9',
      tricks: 8,
      points: -90,
      runningTotal: -90,
      bags: 0,
      missedContract: true,
    },
  ],
  nilBadges: [
    {
      player: 0,
      playerName: 'Alice',
      team: 0,
      kind: 'nil',
      label: 'Nil',
      made: true,
      status: 'made',
    },
  ],
  missedContract: true,
  bagPenalty: false,
};

describe('Spades scoreboard components', () => {
  let renderer: ReactTestRenderer | undefined;

  afterEach(() => {
    act(() => renderer?.unmount());
    renderer = undefined;
  });

  it('renders an accessible team panel with dealer, contract, score state and bags', () => {
    act(() => {
      renderer = create(
        <SpadesTeamPanel
          team={0}
          players={players}
          total={465}
          bags={8}
          target={500}
          floor={-200}
          leading
          dealer={2}
          draftBids={draftBids}
        />,
      );
    });

    const panel = renderer!.root.findByType(Card);
    expect(panel.props.accessibilityLabel).toContain('Alice & Cara: 465 points, leading');
    expect(panel.props.accessibilityLabel).toContain('8 of 10 bags');
    expect(panel.props.accessibilityLabel).toContain('Nil + 4');
    expect(panel.props.accessibilityLabel).toContain('dealer Cara');
    expect(panel.props.accessibilityLabel).toContain('near target 500');
    expect(renderer!.root.findAllByType(Text).map(({ props }) => props.children)).toContain(
      'Near target',
    );
  });

  it('renders history rows as tappable editing targets', () => {
    const onPressHand = jest.fn();
    act(() => {
      renderer = create(<SpadesHistory rows={[row]} onPressHand={onPressHand} />);
    });

    const pressable = renderer!.root.find(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        node.props.accessibilityHint === 'Opens this hand for editing',
    );
    act(() => pressable.props.onPress());

    expect(onPressHand).toHaveBeenCalledWith('hand-1');
    expect(pressable.props.accessibilityLabel).toContain('Alice Nil made');
    expect(pressable.props.accessibilityLabel).toContain('missed contract');
  });

  it('renders history rows read-only when no edit callback is provided', () => {
    act(() => {
      renderer = create(<SpadesHistory rows={[row]} />);
    });

    const readOnly = renderer!.root.find(
      (node) =>
        node.props.accessible === true &&
        typeof node.props.accessibilityLabel === 'string' &&
        node.props.accessibilityLabel.startsWith('Hand 1.'),
    );
    expect(readOnly.props.accessibilityRole).toBeUndefined();
    expect(readOnly.props.accessibilityHint).toBeUndefined();
  });
});
