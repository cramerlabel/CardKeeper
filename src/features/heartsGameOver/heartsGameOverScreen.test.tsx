import AsyncStorage from '@react-native-async-storage/async-storage';
import { BackHandler, Dimensions } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import HeartsGameOverScreen from '@/app/hearts/game-over';
import { Button } from '@/components/Button';
import { HeartsHighlights, HeartsResults } from '@/features/heartsGameOver/HeartsResults';
import { WinnerBanner } from '@/features/gameOver/WinnerBanner';
import { HeartsHistory } from '@/features/heartsScoreboard/HeartsHistory';
import { selectHasSavedGame, useHeartsStore } from '@/games/hearts/store';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('@expo/vector-icons', () => ({
  MaterialCommunityIcons: () => null,
}));
jest.mock('@/utils/haptics', () => ({
  haptics: { tap: jest.fn(), success: jest.fn(), warning: jest.fn() },
}));

const mockReplace = jest.fn();
const mockRedirect = jest.fn();
jest.mock('expo-router', () => {
  const { useEffect: useMockEffect } = jest.requireActual('react');
  return {
    router: { replace: (...args: unknown[]) => mockReplace(...args) },
    Redirect: ({ href }: { href: string }) => {
      mockRedirect(href);
      return null;
    },
    Stack: { Screen: () => null },
    useFocusEffect: (callback: () => void) => useMockEffect(callback, [callback]),
  };
});

const portrait = { window: Dimensions.get('window'), screen: Dimensions.get('screen') };
const renderers: ReactTestRenderer[] = [];

async function render(): Promise<ReactTestRenderer> {
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = create(<HeartsGameOverScreen />);
  });
  renderers.push(renderer);
  await act(async () => {});
  return renderer;
}

const store = () => useHeartsStore.getState();
const button = (renderer: ReactTestRenderer, label: string) =>
  renderer.root.findAllByType(Button).find((item) => item.props.label === label)!;
const press = (renderer: ReactTestRenderer, label: string) =>
  act(() => {
    button(renderer, label).props.onPress();
  });

function start(target: 50 | 100 | 150 = 50) {
  act(() => {
    const result = store().startGame({
      names: ['Alice', 'Bob', 'Carol', 'Dee'],
      target,
      moonRule: 'othersAdd',
      firstDealer: 0,
    });
    if (!result.ok) throw new Error(result.errors.join(' '));
  });
}

function add(hearts: [number, number, number, number], queen: 0 | 1 | 2 | 3) {
  act(() => {
    const result = store().addHand({ hearts, queen });
    if (!result.ok) throw new Error(result.errors.join(' '));
  });
}

function finishWithAliceWinning() {
  start(50);
  add([13, 0, 0, 0], 0);
  add([13, 0, 0, 0], 0);
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  act(() => {
    store().clear();
  });
  await useHeartsStore.persist.rehydrate();
  Dimensions.set({
    window: { width: 360, height: 740, scale: 2, fontScale: 1 },
    screen: { width: 360, height: 740, scale: 2, fontScale: 1 },
  });
});

afterEach(async () => {
  await act(async () => {
    renderers.splice(0).forEach((renderer) => renderer.unmount());
  });
  Dimensions.set(portrait);
  jest.restoreAllMocks();
});

describe('HeartsGameOverScreen guards and result', () => {
  it('redirects home with no finished game', async () => {
    await render();
    expect(mockRedirect).toHaveBeenCalledWith('/');
  });

  it('returns an in-progress game to the scoreboard', async () => {
    start();
    add([3, 4, 2, 4], 1);
    await render();
    expect(mockRedirect).toHaveBeenCalledWith('/hearts/scoreboard');
  });

  it('falls back to the newest history entry after currentGame is cleared', async () => {
    finishWithAliceWinning();
    act(() => {
      store().abandonGame();
    });

    const renderer = await render();
    expect(mockRedirect).not.toHaveBeenCalled();
    expect(renderer.root.findByType(WinnerBanner).props.headline).toBe('Alice wins!');
  });

  it('shows the winner, ranked totals, margin and moon highlights', async () => {
    finishWithAliceWinning();
    const renderer = await render();

    expect(renderer.root.findByType(WinnerBanner).props).toMatchObject({
      headline: 'Alice wins!',
      hasChampion: true,
      subline:
        'Bob, Carol, and Dee reached 50 — lowest score wins. Alice won by 52 points after 2 hands.',
    });
    expect(
      renderer.root
        .findByType(HeartsResults)
        .props.rows.map((row: { name: string; total: number; rank: number }) => [
          row.name,
          row.total,
          row.rank,
        ]),
    ).toEqual([
      ['Alice', 0, 1],
      ['Bob', 52, 2],
      ['Carol', 52, 2],
      ['Dee', 52, 2],
    ]);
    expect(renderer.root.findByType(HeartsHighlights).props.highlights).toContainEqual({
      key: 'moons',
      label: 'Moons shot',
      detail: 'Alice (2 times)',
    });
  });

  it('uses the no-winner and tied-leader variants for an early finish', async () => {
    start(100);
    add([2, 7, 3, 1], 1);
    act(() => {
      store().finishGame();
    });
    let renderer = await render();
    expect(renderer.root.findByType(WinnerBanner).props).toMatchObject({
      headline: 'Game ended early',
      hasChampion: false,
    });

    await act(async () => {
      renderer.unmount();
    });
    renderers.splice(renderers.indexOf(renderer), 1);
    act(() => {
      store().clear();
    });
    start(100);
    add([3, 3, 3, 4], 3);
    act(() => {
      store().finishGame();
    });
    renderer = await render();
    expect(renderer.root.findByType(WinnerBanner).props.headline).toBe(
      'Alice, Bob, and Carol are tied',
    );
  });

  it('supports a short landscape phone layout', async () => {
    Dimensions.set({
      window: { width: 740, height: 360, scale: 2, fontScale: 1 },
      screen: { width: 740, height: 360, scale: 2, fontScale: 1 },
    });
    finishWithAliceWinning();
    const renderer = await render();

    expect(renderer.root.findByType(HeartsResults).props.dense).toBe(true);
    expect(button(renderer, 'New game')).toBeDefined();
    expect(button(renderer, 'Review hands')).toBeDefined();
  });
});

describe('HeartsGameOverScreen actions', () => {
  it('keeps the finished game in history but out of Continue', async () => {
    finishWithAliceWinning();
    await render();

    expect(store().history).toHaveLength(1);
    expect(store().history[0].id).toBe(store().currentGame!.id);
    expect(selectHasSavedGame(store())).toBe(false);
  });

  it('clears currentGame before opening setup or the menu', async () => {
    finishWithAliceWinning();
    const renderer = await render();

    press(renderer, 'New game');
    expect(mockReplace).toHaveBeenCalledWith('/hearts/setup');
    expect(store().currentGame).toBeNull();
    expect(store().history).toHaveLength(1);
    expect(selectHasSavedGame(store())).toBe(false);
    expect(renderer.root.findAllByType(WinnerBanner)).toHaveLength(0);

    finishWithAliceWinning();
    const next = await render();
    press(next, 'Back to menu');
    expect(mockReplace).toHaveBeenCalledWith('/');
    expect(store().currentGame).toBeNull();
  });

  it('reviews every hand read-only and returns to the result', async () => {
    finishWithAliceWinning();
    const renderer = await render();

    press(renderer, 'Review hands');
    const history = renderer.root.findByType(HeartsHistory);
    expect(history.props.onPressHand).toBeUndefined();
    expect(history.props.rows).toHaveLength(2);
    expect(button(renderer, 'New game')).toBeUndefined();

    press(renderer, 'Back to result');
    expect(renderer.root.findAllByType(HeartsHistory)).toHaveLength(0);
    expect(renderer.root.findByType(WinnerBanner).props.headline).toBe('Alice wins!');
  });

  it('uses hardware back to close the review before leaving for home', async () => {
    const handlers: (() => boolean | undefined)[] = [];
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      handlers.push(handler as () => boolean | undefined);
      return { remove: jest.fn() };
    });
    finishWithAliceWinning();
    const renderer = await render();

    press(renderer, 'Review hands');
    act(() => {
      expect(handlers.at(-1)!()).toBe(true);
    });
    expect(renderer.root.findAllByType(HeartsHistory)).toHaveLength(0);
    expect(mockReplace).not.toHaveBeenCalled();

    act(() => {
      expect(handlers.at(-1)!()).toBe(true);
    });
    expect(mockReplace).toHaveBeenCalledWith('/');
    expect(store().currentGame).toBeNull();
  });
});
