import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import HomeScreen from '@/app/index';
import { ContinueGameCard } from '@/features/home/ContinueGameCard';
import { GameGrid } from '@/features/home/GameGrid';
import { useHeartsStore } from '@/games/hearts/store';
import { useSpadesStore } from '@/games/spades/store';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('@expo/vector-icons', () => ({ MaterialCommunityIcons: () => null }));
jest.mock('@/utils/haptics', () => ({ haptics: { tap: jest.fn() } }));

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: (...args: unknown[]) => mockPush(...args) },
}));

async function render(): Promise<ReactTestRenderer> {
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = create(<HomeScreen />);
  });
  await act(async () => {});
  return renderer;
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  act(() => {
    useHeartsStore.getState().clear();
    useSpadesStore.getState().clear();
  });
  await useHeartsStore.persist.rehydrate();
  await useSpadesStore.persist.rehydrate();
});

describe('home Hearts entry points', () => {
  it('opens settings from the header', async () => {
    const renderer = await render();
    const settings = renderer.root.find(
      (control) =>
        control.props.accessibilityLabel === 'Settings' &&
        typeof control.props.onPress === 'function',
    );

    act(() => {
      settings.props.onPress();
    });

    expect(mockPush).toHaveBeenCalledWith('/settings');
  });

  it('opens the Hearts setup route from the game grid', async () => {
    const renderer = await render();
    const grid = renderer.root.findByType(GameGrid);
    const hearts = grid.props.games.find((game: { id: string }) => game.id === 'hearts');

    act(() => {
      grid.props.onSelect(hearts);
    });

    expect(hearts.available).toBe(true);
    expect(mockPush).toHaveBeenCalledWith('/hearts/setup');
  });

  it('continues a four-player saved game with all totals and discards it', async () => {
    act(() => {
      useHeartsStore.getState().startGame({
        names: ['Alice', 'Bob', 'Cara', 'Dee'],
        target: 100,
        moonRule: 'othersAdd',
        firstDealer: 0,
      });
      useHeartsStore.getState().addHand({ hearts: [3, 4, 2, 4], queen: 1 });
    });
    const renderer = await render();
    const card = renderer.root.findByType(ContinueGameCard);

    expect(card.props).toMatchObject({
      gameName: 'Hearts',
      players: ['Alice', 'Bob', 'Cara', 'Dee'],
      totals: [3, 17, 2, 4],
      progressLabel: '1 hand played',
    });
    act(() => {
      card.props.onContinue();
    });
    expect(mockPush).toHaveBeenCalledWith('/hearts/scoreboard');

    act(() => {
      card.props.onDiscard();
    });
    expect(useHeartsStore.getState().currentGame).toBeNull();
  });

  it('opens Spades setup from the grid and continues or discards a saved game', async () => {
    act(() => {
      useSpadesStore.getState().startGame({
        names: ['Alice', 'Bob', 'Cara', 'Dee'],
        target: 500,
        blindNil: true,
        firstDealer: 0,
      });
      useSpadesStore.getState().addHand([
        { kind: 'bid', bid: 4, tricks: 4 },
        { kind: 'bid', bid: 3, tricks: 3 },
        { kind: 'bid', bid: 3, tricks: 3 },
        { kind: 'bid', bid: 3, tricks: 3 },
      ]);
      useSpadesStore.getState().saveDraftBids([
        { kind: 'bid', bid: 4 },
        { kind: 'bid', bid: 3 },
        { kind: 'nil', bid: 0 },
        { kind: 'bid', bid: 3 },
      ]);
    });
    const renderer = await render();
    const grid = renderer.root.findByType(GameGrid);
    const spades = grid.props.games.find((game: { id: string }) => game.id === 'spades');
    const card = renderer.root.findByType(ContinueGameCard);

    act(() => {
      grid.props.onSelect(spades);
    });
    expect(spades).toMatchObject({ available: true, route: '/spades/setup' });
    expect(mockPush).toHaveBeenCalledWith('/spades/setup');

    expect(card.props).toMatchObject({
      gameName: 'Spades',
      players: ['Alice & Cara', 'Bob & Dee'],
      totals: [70, 60],
      progressLabel: '1 hand played',
    });
    act(() => {
      card.props.onContinue();
    });
    expect(mockPush).toHaveBeenCalledWith('/spades/scoreboard');

    act(() => {
      card.props.onDiscard();
    });
    expect(useSpadesStore.getState().currentGame).toBeNull();
  });
});
