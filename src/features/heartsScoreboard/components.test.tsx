import { FlatList } from 'react-native';
import { act, create } from 'react-test-renderer';

import { DealerBadge } from './DealerBadge';
import { HeartsHistory, compactPlayerName } from './HeartsHistory';
import { HeartsPlayerPanel } from './HeartsPlayerPanel';
import { PassDirectionBadge } from './PassDirectionBadge';
import type { HeartsHistoryRow } from './history';

jest.mock('@expo/vector-icons', () => ({ MaterialCommunityIcons: () => null }));

const PLAYERS = ['Alice', 'Bob', 'Cara', 'Dee'] as const;
const ROW: HeartsHistoryRow = {
  id: 'hand-1',
  handNumber: 1,
  dealer: 0,
  dealerName: 'Alice',
  pass: 'left',
  passLabel: 'Pass left',
  queen: 2,
  queenTakerName: 'Cara',
  scores: [
    { points: 5, total: 5 },
    { points: 4, total: 4 },
    { points: 16, total: 16 },
    { points: 1, total: 1 },
  ],
  cleanPlayers: [],
};

describe('Hearts scoreboard components', () => {
  it('renders a lowest-score panel, badges and an accessible history row', () => {
    let renderer!: ReturnType<typeof create>;
    act(() => {
      renderer = create(
        <>
          <HeartsPlayerPanel
            name="Alice"
            total={42}
            target={50}
            rank={1}
            leading
            tiedLeader={false}
            dealer
            lastHandPoints={5}
          />
          <DealerBadge name="Alice" />
          <PassDirectionBadge handNumber={3} direction="across" />
          <HeartsHistory rows={[ROW]} players={PLAYERS} onPressHand={jest.fn()} />
        </>,
      );
    });

    expect(renderer.root.findByProps({ accessibilityLabel: 'Hand 3 · Pass across' })).toBeTruthy();
    expect(
      renderer.root.findByProps({
        accessibilityLabel: 'Alice: 42 points, rank 1, leading, dealer, last hand +5 points',
      }),
    ).toBeTruthy();
    expect(renderer.root.findByType(FlatList).props.data).toEqual([ROW]);
  });

  it('supports an explicit empty history', () => {
    let renderer!: ReturnType<typeof create>;
    act(() => {
      renderer = create(<HeartsHistory rows={[]} players={PLAYERS} onPressHand={jest.fn()} />);
    });
    expect(renderer.root.findByProps({ children: 'No hands yet' })).toBeTruthy();
  });

  it('renders history rows as plain content without an edit action', () => {
    let renderer!: ReturnType<typeof create>;
    act(() => {
      renderer = create(<HeartsHistory rows={[ROW]} players={PLAYERS} />);
    });
    expect(
      renderer.root.findByProps({
        accessibilityLabel:
          'Hand 1. Dealer Alice. Pass left. Queen of spades: Cara. Alice +5, total 5; Bob +4, total 4; Cara +16, total 16; Dee +1, total 1.',
      }),
    ).toBeTruthy();
    expect(renderer.root.findAllByProps({ accessibilityRole: 'button' })).toHaveLength(0);
  });

  it('uses short headers for compact score columns', () => {
    expect(compactPlayerName('Alice')).toBe('ALI');
    expect(compactPlayerName('Mary Jane')).toBe('MJ');
  });
});
