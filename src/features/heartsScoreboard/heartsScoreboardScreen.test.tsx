import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, Dimensions, StyleSheet, Text } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import HeartsScoreboardScreen from '@/app/hearts/scoreboard';
import { Button } from '@/components/Button';
import { HeartsHistory } from '@/features/heartsScoreboard/HeartsHistory';
import { HeartsPlayerPanel } from '@/features/heartsScoreboard/HeartsPlayerPanel';
import { PassDirectionBadge } from '@/features/heartsScoreboard/PassDirectionBadge';
import { GameMenu } from '@/features/scoreboard/GameMenu';
import { useHeartsStore } from '@/games/hearts/store';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
  MaterialCommunityIcons: () => null,
}));
jest.mock('@/utils/haptics', () => ({ haptics: { tap: jest.fn() } }));

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockBack = jest.fn();
const mockCanGoBack = jest.fn(() => true);
const mockRedirect = jest.fn();
const mockOpenRules = jest.fn();
jest.mock('expo-router', () => {
  const { useEffect: useMockEffect } = jest.requireActual('react');
  return {
    router: {
      push: (...args: unknown[]) => mockPush(...args),
      replace: (...args: unknown[]) => mockReplace(...args),
      back: () => mockBack(),
      canGoBack: () => mockCanGoBack(),
    },
    Redirect: ({ href }: { href: string }) => {
      mockRedirect(href);
      return null;
    },
    useFocusEffect: (callback: () => void) => useMockEffect(callback, [callback]),
  };
});
jest.mock('@/features/rules/openRules', () => ({
  openRules: (id: string) => mockOpenRules(id),
}));

const portrait = { window: Dimensions.get('window'), screen: Dimensions.get('screen') };
const renderers: ReactTestRenderer[] = [];

async function render(): Promise<ReactTestRenderer> {
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = create(<HeartsScoreboardScreen />);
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
const panels = (renderer: ReactTestRenderer) => renderer.root.findAllByType(HeartsPlayerPanel);
const allText = (renderer: ReactTestRenderer) =>
  renderer.root.findAllByType(Text).map((node) => [node.props.children].flat().join(''));
const menuAction = (renderer: ReactTestRenderer, key: string) =>
  renderer.root
    .findByType(GameMenu)
    .props.actions.find((action: { key: string }) => action.key === key);
const runMenu = (renderer: ReactTestRenderer, key: string) =>
  act(() => {
    menuAction(renderer, key).onPress();
  });
const alertButtons = () =>
  (Alert.alert as jest.Mock).mock.calls.at(-1)![2] as { text: string; onPress?: () => void }[];
const confirm = (text: string) =>
  act(() => {
    alertButtons()
      .find((item) => item.text === text)!
      .onPress?.();
  });

function start(target: 50 | 100 | 150 = 100, firstDealer: 0 | 1 | 2 | 3 = 1) {
  act(() => {
    const started = store().startGame({
      names: ['Alice', 'Bob', 'Cara', 'Dee'],
      target,
      moonRule: 'othersAdd',
      firstDealer,
    });
    if (!started.ok) throw new Error(started.errors.join(' '));
  });
}

function add(hearts: [number, number, number, number], queen: 0 | 1 | 2 | 3) {
  act(() => {
    const added = store().addHand({ hearts, queen });
    if (!added.ok) throw new Error(added.errors.join(' '));
  });
}

beforeEach(async () => {
  jest.clearAllMocks();
  mockCanGoBack.mockReturnValue(true);
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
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

describe('HeartsScoreboardScreen guards and content', () => {
  it('redirects home when there is no game', async () => {
    await render();
    expect(mockRedirect).toHaveBeenCalledWith('/');
  });

  it('shows the next hand, target, four panels and upcoming pass/dealer', async () => {
    start(100, 1);
    const renderer = await render();

    expect(allText(renderer)).toEqual(expect.arrayContaining(['Hearts', 'Hand 1 · game to 100']));
    expect(renderer.root.findByType(PassDirectionBadge).props).toMatchObject({
      handNumber: 1,
      direction: 'left',
    });
    expect(panels(renderer).map((panel) => panel.props)).toEqual([
      expect.objectContaining({
        name: 'Alice',
        total: 0,
        rank: 1,
        leading: true,
        tiedLeader: true,
        dealer: false,
      }),
      expect.objectContaining({
        name: 'Bob',
        total: 0,
        rank: 1,
        leading: true,
        tiedLeader: true,
        dealer: true,
      }),
      expect.objectContaining({
        name: 'Cara',
        total: 0,
        rank: 1,
        leading: true,
        tiedLeader: true,
        dealer: false,
      }),
      expect.objectContaining({
        name: 'Dee',
        total: 0,
        rank: 1,
        leading: true,
        tiedLeader: true,
        dealer: false,
      }),
    ]);
  });

  it('updates totals, ranks, latest points, dealer and pass direction after a hand', async () => {
    start();
    const renderer = await render();
    add([3, 4, 2, 4], 1);

    expect(panels(renderer).map((panel) => [panel.props.total, panel.props.rank])).toEqual([
      [3, 2],
      [17, 4],
      [2, 1],
      [4, 3],
    ]);
    expect(panels(renderer).map((panel) => panel.props.lastHandPoints)).toEqual([3, 17, 2, 4]);
    expect(panels(renderer).map((panel) => panel.props.dealer)).toEqual([
      false,
      false,
      true,
      false,
    ]);
    expect(renderer.root.findByType(PassDirectionBadge).props).toMatchObject({
      handNumber: 2,
      direction: 'right',
    });
    expect(allText(renderer)).toContain('Hand 2 · game to 100');
  });

  it('opens hand entry for a new hand and a history record', async () => {
    start();
    add([3, 4, 2, 4], 1);
    const renderer = await render();

    press(renderer, 'Enter hand');
    const id = store().currentGame!.hands[0].id;
    act(() => {
      renderer.root.findByType(HeartsHistory).props.onPressHand(id);
    });

    expect(mockPush.mock.calls).toEqual([['/hearts/hand'], [`/hearts/hand?handId=${id}`]]);
  });

  it('redirects to game-over when an added hand finishes the game', async () => {
    start(50, 0);
    const renderer = await render();
    add([13, 0, 0, 0], 0);
    add([13, 0, 0, 0], 0);

    expect(store().currentGame?.status).toBe('finished');
    expect(mockReplace).toHaveBeenCalledWith('/hearts/game-over');
    expect(renderer.root).toBeDefined();
  });

  it.each([1.3, 1.5])(
    'keeps the four phone panels and primary action at %s font scale',
    async (fontScale) => {
      Dimensions.set({
        window: { width: 360, height: 740, scale: 2, fontScale },
        screen: { width: 360, height: 740, scale: 2, fontScale },
      });
      start();
      const renderer = await render();

      expect(panels(renderer)).toHaveLength(4);
      expect(button(renderer, 'Enter hand')).toBeDefined();
      expect(renderer.root.findByType(HeartsHistory)).toBeDefined();
    },
  );

  it('places a two-by-two panel column beside history in landscape', async () => {
    Dimensions.set({
      window: { width: 740, height: 360, scale: 2, fontScale: 1 },
      screen: { width: 740, height: 360, scale: 2, fontScale: 1 },
    });
    start();
    const renderer = await render();

    expect(panels(renderer)).toHaveLength(4);
    expect(StyleSheet.flatten(panels(renderer)[0].parent?.props.style)).toMatchObject({
      flexDirection: 'row',
      flexWrap: 'wrap',
    });
    expect(button(renderer, 'Enter hand')).toBeDefined();
    expect(renderer.root.findByType(HeartsHistory)).toBeDefined();
  });
});

describe('HeartsScoreboardScreen menu', () => {
  it('disables undo and ending before the first hand', async () => {
    start();
    const renderer = await render();
    expect(menuAction(renderer, 'undo').disabled).toBe(true);
    expect(menuAction(renderer, 'end').disabled).toBe(true);
    expect(menuAction(renderer, 'abandon').disabled).toBeFalsy();
  });

  it('undoes and ends only after confirmation', async () => {
    start();
    add([3, 4, 2, 4], 1);
    const renderer = await render();

    runMenu(renderer, 'undo');
    confirm('Keep');
    expect(store().currentGame?.hands).toHaveLength(1);
    confirm('Undo');
    expect(store().currentGame?.hands).toHaveLength(0);

    add([3, 4, 2, 4], 1);
    runMenu(renderer, 'end');
    confirm('Keep playing');
    expect(store().currentGame?.status).toBe('inProgress');
    confirm('End game');
    expect(store().currentGame?.status).toBe('finished');
  });

  it('abandons, opens rules and returns to the menu', async () => {
    start();
    const renderer = await render();

    runMenu(renderer, 'abandon');
    confirm('Keep playing');
    expect(store().currentGame).not.toBeNull();
    confirm('Abandon');
    expect(store().currentGame).toBeNull();

    start();
    runMenu(renderer, 'rules');
    expect(mockOpenRules).toHaveBeenCalledWith('hearts');
    runMenu(renderer, 'home');
    expect(mockBack).toHaveBeenCalled();
  });

  it('falls back to home when the header cannot go back', async () => {
    start();
    const renderer = await render();
    mockCanGoBack.mockReturnValue(false);

    act(() => {
      renderer.root.findByProps({ accessibilityLabel: 'Back to menu' }).props.onPress();
    });
    expect(mockReplace).toHaveBeenCalledWith('/');
  });
});
