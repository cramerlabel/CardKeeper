import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, Dimensions, StyleSheet, Text } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import SpadesScoreboardScreen from '@/app/spades/scoreboard';
import { Button } from '@/components/Button';
import { GameMenu } from '@/features/scoreboard/GameMenu';
import { SpadesHistory } from '@/features/spadesScoreboard/SpadesHistory';
import { SpadesTeamPanel } from '@/features/spadesScoreboard/SpadesTeamPanel';
import { type HandInput } from '@/games/spades/engine';
import { useSpadesStore } from '@/games/spades/store';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('@/utils/haptics', () => ({
  haptics: { tap: jest.fn(), success: jest.fn(), warning: jest.fn() },
}));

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
    renderer = create(<SpadesScoreboardScreen />);
  });
  renderers.push(renderer);
  await act(async () => {});
  return renderer;
}

const store = () => useSpadesStore.getState();
const game = () => store().currentGame!;
const button = (renderer: ReactTestRenderer, label: string) =>
  renderer.root.findAllByType(Button).find((item) => item.props.label === label)!;
const press = (renderer: ReactTestRenderer, label: string) =>
  act(() => {
    button(renderer, label).props.onPress();
  });
const panels = (renderer: ReactTestRenderer) => renderer.root.findAllByType(SpadesTeamPanel);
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

const hand: HandInput = [
  { kind: 'bid', bid: 4, tricks: 4 },
  { kind: 'bid', bid: 3, tricks: 3 },
  { kind: 'bid', bid: 3, tricks: 3 },
  { kind: 'bid', bid: 3, tricks: 3 },
];

const draftBids = [
  { kind: 'bid' as const, bid: 4 },
  { kind: 'bid' as const, bid: 3 },
  { kind: 'nil' as const, bid: 0 },
  { kind: 'bid' as const, bid: 3 },
];

function start(target: 500 | 300 | 200 = 500, firstDealer: 0 | 1 | 2 | 3 = 1) {
  act(() => {
    const started = store().startGame({
      names: ['Alice', 'Bob', 'Cara', 'Dee'],
      target,
      blindNil: true,
      firstDealer,
    });
    if (!started.ok) throw new Error(started.errors.join(' '));
  });
}

function addHand(input: HandInput = hand) {
  act(() => {
    const result = store().addHand(input);
    if (!result.ok) throw new Error(result.errors.join(' '));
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

describe('SpadesScoreboardScreen guards and content', () => {
  it('redirects home when there is no game', async () => {
    await render();
    expect(mockRedirect).toHaveBeenCalledWith('/');
  });

  it('shows the next hand, target, team panels, dealer and lead player', async () => {
    start(300, 1);
    const renderer = await render();

    expect(allText(renderer)).toEqual(
      expect.arrayContaining(['Spades', 'Hand 1 · first to 300', 'Dealer: Bob · Cara leads']),
    );
    expect(panels(renderer).map((panel) => panel.props)).toEqual([
      expect.objectContaining({
        team: 0,
        total: 0,
        bags: 0,
        target: 300,
        floor: -150,
        leading: false,
        dealer: 1,
      }),
      expect.objectContaining({
        team: 1,
        total: 0,
        bags: 0,
        target: 300,
        floor: -150,
        leading: false,
        dealer: 1,
      }),
    ]);
    expect(button(renderer, 'Enter bids')).toBeDefined();
    expect(button(renderer, 'Change bids')).toBeDefined();
  });

  it('shows saved drafts on both panels and offers results as the primary action', async () => {
    start();
    act(() => {
      const result = store().saveDraftBids(draftBids);
      if (!result.ok) throw new Error(result.errors.join(' '));
    });
    const renderer = await render();

    expect(button(renderer, 'Enter results')).toBeDefined();
    expect(panels(renderer).map((panel) => panel.props.draftBids)).toEqual([draftBids, draftBids]);

    press(renderer, 'Enter results');
    press(renderer, 'Change bids');
    expect(mockPush.mock.calls).toEqual([['/spades/hand'], ['/spades/hand']]);
  });

  it('updates totals, bags, dealer, leader and history after scoring a hand', async () => {
    start();
    const renderer = await render();
    addHand();

    expect(panels(renderer).map((panel) => [panel.props.total, panel.props.leading])).toEqual([
      [70, true],
      [60, false],
    ]);
    expect(allText(renderer)).toContain('Hand 2 · first to 500');
    expect(allText(renderer)).toContain('Dealer: Cara · Dee leads');
    const history = renderer.root.findByType(SpadesHistory);
    expect(history.props.rows).toHaveLength(1);

    const id = game().hands[0].id;
    act(() => {
      history.props.onPressHand(id);
    });
    expect(mockPush).toHaveBeenCalledWith(`/spades/hand?handId=${id}`);
  });

  it('redirects to game-over while focused after the game finishes', async () => {
    start();
    addHand();
    const renderer = await render();

    act(() => {
      store().finishGame();
    });

    expect(game().status).toBe('finished');
    expect(mockReplace).toHaveBeenCalledWith('/spades/game-over');
    expect(renderer.root).toBeDefined();
  });

  it.each([1.3, 1.5])(
    'keeps both phone panels and hand actions at %s font scale',
    async (fontScale) => {
      Dimensions.set({
        window: { width: 360, height: 740, scale: 2, fontScale },
        screen: { width: 360, height: 740, scale: 2, fontScale },
      });
      start();
      const renderer = await render();

      expect(panels(renderer)).toHaveLength(2);
      expect(button(renderer, 'Enter bids')).toBeDefined();
      expect(button(renderer, 'Change bids')).toBeDefined();
      expect(renderer.root.findByType(SpadesHistory)).toBeDefined();
    },
  );

  it('places the team panels and actions beside history in landscape', async () => {
    Dimensions.set({
      window: { width: 740, height: 360, scale: 2, fontScale: 1 },
      screen: { width: 740, height: 360, scale: 2, fontScale: 1 },
    });
    start();
    const renderer = await render();

    expect(StyleSheet.flatten(panels(renderer)[0].parent?.props.style)).toMatchObject({
      flexDirection: 'row',
    });
    expect(button(renderer, 'Enter bids')).toBeDefined();
    expect(renderer.root.findByType(SpadesHistory)).toBeDefined();
  });
});

describe('SpadesScoreboardScreen menu', () => {
  it('disables undo and ending before the first hand and can clear a draft', async () => {
    start();
    act(() => {
      store().saveDraftBids(draftBids);
    });
    const renderer = await render();

    expect(menuAction(renderer, 'undo').disabled).toBe(true);
    expect(menuAction(renderer, 'end').disabled).toBe(true);
    runMenu(renderer, 'clear-bids');
    expect(game().draftBids).toBeNull();
    expect(menuAction(renderer, 'clear-bids')).toBeUndefined();
  });

  it('undoes and ends only after confirmation', async () => {
    start();
    addHand();
    const renderer = await render();

    runMenu(renderer, 'undo');
    confirm('Keep');
    expect(game().hands).toHaveLength(1);
    confirm('Undo');
    expect(game().hands).toHaveLength(0);

    addHand();
    runMenu(renderer, 'end');
    confirm('Keep playing');
    expect(game().status).toBe('inProgress');
    confirm('End game');
    expect(game().status).toBe('finished');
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
    expect(mockOpenRules).toHaveBeenCalledWith('spades');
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
