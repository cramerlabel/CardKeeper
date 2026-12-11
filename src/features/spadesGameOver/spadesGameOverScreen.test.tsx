import AsyncStorage from '@react-native-async-storage/async-storage';
import { BackHandler, Dimensions } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import SpadesGameOverScreen from '@/app/spades/game-over';
import { Button } from '@/components/Button';
import { WinnerBanner } from '@/features/gameOver/WinnerBanner';
import { SpadesHighlights, SpadesResults } from '@/features/spadesGameOver/SpadesResults';
import { SpadesHistory } from '@/features/spadesScoreboard/SpadesHistory';
import type { HandInput } from '@/games/spades/engine';
import { selectHasSavedGame, useSpadesStore } from '@/games/spades/store';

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
    renderer = create(<SpadesGameOverScreen />);
  });
  renderers.push(renderer);
  await act(async () => {});
  return renderer;
}

const store = () => useSpadesStore.getState();
const button = (renderer: ReactTestRenderer, label: string) =>
  renderer.root.findAllByType(Button).find((item) => item.props.label === label)!;
const press = (renderer: ReactTestRenderer, label: string) =>
  act(() => {
    button(renderer, label).props.onPress();
  });

const targetHand: HandInput = [
  { kind: 'blindNil', bid: 0, tricks: 0 },
  { kind: 'bid', bid: 13, tricks: 13 },
  { kind: 'blindNil', bid: 0, tricks: 0 },
  { kind: 'nil', bid: 0, tricks: 0 },
];

const regularHand: HandInput = [
  { kind: 'bid', bid: 4, tricks: 4 },
  { kind: 'bid', bid: 3, tricks: 3 },
  { kind: 'bid', bid: 3, tricks: 3 },
  { kind: 'bid', bid: 3, tricks: 3 },
];

function start(target: 200 | 300 | 500 = 200) {
  act(() => {
    const started = store().startGame({
      names: ['Alice', 'Bob', 'Carol', 'Dave'],
      target,
      blindNil: true,
      firstDealer: 0,
    });
    if (!started.ok) throw new Error(started.errors.join(' '));
  });
}

function addHand(input: HandInput) {
  act(() => {
    const added = store().addHand(input);
    if (!added.ok) throw new Error(added.errors.join(' '));
  });
}

function finishAtTarget() {
  start(200);
  addHand(targetHand);
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  act(() => {
    store().clear();
  });
  await useSpadesStore.persist.rehydrate();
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

describe('SpadesGameOverScreen guards and result', () => {
  it('redirects home with no finished game', async () => {
    await render();
    expect(mockRedirect).toHaveBeenCalledWith('/');
  });

  it('returns an in-progress game to the scoreboard', async () => {
    start();
    await render();
    expect(mockRedirect).toHaveBeenCalledWith('/spades/scoreboard');
  });

  it('falls back to the newest history entry after currentGame is cleared', async () => {
    finishAtTarget();
    act(() => {
      store().abandonGame();
    });

    const renderer = await render();
    expect(mockRedirect).not.toHaveBeenCalled();
    expect(renderer.root.findByType(WinnerBanner).props.headline).toBe('Alice & Carol win!');
  });

  it('shows the winner, final totals, bags, penalties and Nil highlights', async () => {
    finishAtTarget();
    const renderer = await render();

    expect(renderer.root.findByType(WinnerBanner).props).toMatchObject({
      headline: 'Alice & Carol win!',
      hasChampion: true,
      subline: 'Both teams reached 200. Won by 170 points after 1 hand.',
    });
    expect(
      renderer.root
        .findByType(SpadesResults)
        .props.rows.map(
          (row: { label: string; score: number; bags: number; bagPenalties: number }) => [
            row.label,
            row.score,
            row.bags,
            row.bagPenalties,
          ],
        ),
    ).toEqual([
      ['Alice & Carol', 400, 0, 0],
      ['Bob & Dave', 230, 0, 0],
    ]);
    expect(renderer.root.findByType(SpadesHighlights).props.highlights).toEqual([
      expect.objectContaining({ text: 'Blind Nil made 1/1 — Alice' }),
      expect.objectContaining({ text: 'Blind Nil made 1/1 — Carol' }),
      expect.objectContaining({ text: 'Nil made 1/1 — Dave' }),
    ]);
  });

  it('uses the no-winner variant for an early finish', async () => {
    start(500);
    addHand(regularHand);
    act(() => {
      store().finishGame();
    });

    const renderer = await render();
    expect(renderer.root.findByType(WinnerBanner).props).toMatchObject({
      headline: 'Game ended early',
      hasChampion: false,
      subline: 'Alice & Carol led by 10 points after 1 hand.',
    });
  });

  it('supports the short landscape phone layout', async () => {
    Dimensions.set({
      window: { width: 740, height: 360, scale: 2, fontScale: 1 },
      screen: { width: 740, height: 360, scale: 2, fontScale: 1 },
    });
    finishAtTarget();
    const renderer = await render();

    expect(renderer.root.findByType(SpadesResults).props.dense).toBe(true);
    expect(button(renderer, 'New game')).toBeDefined();
    expect(button(renderer, 'Review hands')).toBeDefined();
  });

  it.each([1, 1.5])('supports a portrait tablet at font scale %s', async (fontScale) => {
    Dimensions.set({
      window: { width: 800, height: 1000, scale: 2, fontScale },
      screen: { width: 800, height: 1000, scale: 2, fontScale },
    });
    finishAtTarget();
    const renderer = await render();

    expect(renderer.root.findByType(SpadesResults).props.dense).toBe(false);
    expect(button(renderer, 'New game')).toBeDefined();
    expect(button(renderer, 'Review hands')).toBeDefined();
    expect(button(renderer, 'Back to menu')).toBeDefined();
  });
});

describe('SpadesGameOverScreen actions', () => {
  it('keeps the finished game in history but out of Continue', async () => {
    finishAtTarget();
    await render();

    expect(store().history).toHaveLength(1);
    expect(store().history[0].id).toBe(store().currentGame!.id);
    expect(selectHasSavedGame(store())).toBe(false);
  });

  it('clears currentGame before opening setup or the menu', async () => {
    finishAtTarget();
    const renderer = await render();

    press(renderer, 'New game');
    expect(mockReplace).toHaveBeenCalledWith('/spades/setup');
    expect(store().currentGame).toBeNull();
    expect(store().history).toHaveLength(1);
    expect(selectHasSavedGame(store())).toBe(false);
    expect(renderer.root.findAllByType(WinnerBanner)).toHaveLength(0);

    finishAtTarget();
    const next = await render();
    press(next, 'Back to menu');
    expect(mockReplace).toHaveBeenCalledWith('/');
    expect(store().currentGame).toBeNull();
  });

  it('reviews every hand read-only and returns to the result', async () => {
    finishAtTarget();
    const renderer = await render();

    press(renderer, 'Review hands');
    const history = renderer.root.findByType(SpadesHistory);
    expect(history.props.onPressHand).toBeUndefined();
    expect(history.props.rows).toHaveLength(1);
    expect(button(renderer, 'New game')).toBeUndefined();

    press(renderer, 'Back to result');
    expect(renderer.root.findAllByType(SpadesHistory)).toHaveLength(0);
    expect(renderer.root.findByType(WinnerBanner).props.headline).toBe('Alice & Carol win!');
  });

  it('uses hardware back to close the review before leaving for home', async () => {
    const handlers: (() => boolean | undefined)[] = [];
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      handlers.push(handler as () => boolean | undefined);
      return { remove: jest.fn() };
    });
    finishAtTarget();
    const renderer = await render();

    press(renderer, 'Review hands');
    act(() => {
      expect(handlers.at(-1)!()).toBe(true);
    });
    expect(renderer.root.findAllByType(SpadesHistory)).toHaveLength(0);
    expect(mockReplace).not.toHaveBeenCalled();

    act(() => {
      expect(handlers.at(-1)!()).toBe(true);
    });
    expect(mockReplace).toHaveBeenCalledWith('/');
    expect(store().currentGame).toBeNull();
  });
});
