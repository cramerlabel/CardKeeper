import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, BackHandler, Dimensions, Text } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import CribbageGameOverScreen from '@/app/cribbage/game-over';
import { Button } from '@/components/Button';
import { CribbageBoard } from '@/features/cribbageBoard/CribbageBoard';
import { CribbageHistory } from '@/features/cribbageHistory/CribbageHistory';
import { WinnerBanner } from '@/features/gameOver/WinnerBanner';
import { selectHasSavedGame, useCribbageStore } from '@/games/cribbage/store';

import { ResultsTable, SkunkCallout } from './ResultsTable';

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

const flush = () => act(async () => {});
const renderers: ReactTestRenderer[] = [];

async function render(): Promise<ReactTestRenderer> {
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = create(<CribbageGameOverScreen />);
  });
  renderers.push(renderer);
  await flush();
  return renderer;
}

const store = () => useCribbageStore.getState();
const press = (r: ReactTestRenderer, label: string) =>
  act(() => {
    r.root
      .findAllByType(Button)
      .find((b) => b.props.label === label)!
      .props.onPress();
  });
const hasButton = (r: ReactTestRenderer, label: string) =>
  r.root.findAllByType(Button).some((b) => b.props.label === label);
const findUndo = (r: ReactTestRenderer) =>
  r.root.findAll(
    (node) =>
      node.props.accessibilityLabel === 'Undo last score and reopen the game' &&
      typeof node.props.onPress === 'function',
  )[0];
const pressUndo = (r: ReactTestRenderer) =>
  act(() => {
    findUndo(r)!.props.onPress();
  });
const allText = (r: ReactTestRenderer) =>
  r.root.findAllByType(Text).map((node) => [node.props.children].flat().join(''));

function startGame(names = ['Ann', 'Bob', 'Cy'], target: 121 | 61 = 121) {
  act(() => {
    store().startGame({ names, target, firstDealer: 0 });
  });
}

function add(player: 0 | 1 | 2, points: number, deal?: number) {
  act(() => {
    const result = store().addScore({ player, kind: 'other', points, deal });
    if (!result.ok) throw new Error(result.errors.join(' '));
  });
}

/** Gives a player `total` points in events of at most 29. */
function give(player: 0 | 1 | 2, total: number) {
  for (let left = total; left > 0; left -= 29) add(player, Math.min(left, 29));
}

function finishWithAnnWinning(annTotal = 121, bobTotal = 80, cyTotal = 50) {
  startGame();
  give(1, bobTotal);
  give(2, cyTotal);
  give(0, annTotal);
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  store().clear();
  await useCribbageStore.persist.rehydrate();
});

afterEach(async () => {
  await act(async () => {
    renderers.splice(0).forEach((renderer) => renderer.unmount());
  });
  Dimensions.set(portrait);
  jest.restoreAllMocks();
});

describe('CribbageGameOverScreen guards', () => {
  it('redirects home when there is no game at all', async () => {
    await render();
    expect(mockRedirect).toHaveBeenCalledWith('/');
  });

  it('sends a game that is still in progress back to the board', async () => {
    startGame();
    add(0, 10);
    await render();
    expect(mockRedirect).toHaveBeenCalledWith('/cribbage/board');
  });

  it('shows the latest finished game from history when the current game was cleared', async () => {
    finishWithAnnWinning();
    act(() => {
      store().abandonGame();
    });
    expect(store().currentGame).toBeNull();
    const r = await render();
    expect(mockRedirect).not.toHaveBeenCalled();
    expect(r.root.findByType(WinnerBanner).props.headline).toBe('Ann wins!');
  });
});

describe('CribbageGameOverScreen result', () => {
  it('celebrates the winner with margin, skunk labels and the final board', async () => {
    finishWithAnnWinning();
    const r = await render();

    const banner = r.root.findByType(WinnerBanner);
    expect(banner.props.headline).toBe('Ann wins!');
    expect(banner.props.subline).toContain('Won by 41 points over Bob');
    expect(banner.props.hasChampion).toBe(true);

    const rows = r.root.findByType(ResultsTable).props.rows;
    expect(rows.map((row: { name: string; points: number }) => [row.name, row.points])).toEqual([
      ['Ann', 121],
      ['Bob', 80],
      ['Cy', 50],
    ]);
    expect(allText(r)).toEqual(expect.arrayContaining(['Skunked!', 'Double skunk!']));
    expect(r.root.findByType(SkunkCallout).props.notes).toEqual([
      'Bob was skunked, finishing below 91.',
      'Cy was double skunked, finishing below 61.',
    ]);

    const board = r.root.findByType(CribbageBoard);
    expect(board.props.animate).toBe(false);
    expect(board.props.playerNames).toEqual(['Ann', 'Bob', 'Cy']);
    expect(board.props.config).toMatchObject({ target: 121, skunkLine: 91 });
    expect(board.props.pegs.map((p: { front: number }) => p.front)).toEqual([121, 80, 50]);
    expect(board.props.dealer).toBeUndefined();
  });

  it('has no skunk callout when the loser finished above the line', async () => {
    finishWithAnnWinning(121, 100, 95);
    const r = await render();
    expect(r.root.findByType(SkunkCallout).props.notes).toEqual([]);
    expect(allText(r)).not.toContain('Skunked!');
  });

  it('works for a 2-player 61 game', async () => {
    startGame(['Ann', 'Bob'], 61);
    give(1, 20);
    give(0, 61);
    const r = await render();
    expect(r.root.findByType(WinnerBanner).props.headline).toBe('Ann wins!');
    expect(r.root.findByType(SkunkCallout).props.notes).toEqual([
      'Bob was skunked, finishing below 31.',
    ]);
    expect(r.root.findByType(CribbageBoard).props.config).toMatchObject({ target: 61 });
  });

  it('shows the no-winner variant when the game is ended early', async () => {
    startGame();
    give(0, 60);
    give(1, 30);
    act(() => {
      store().finishGame();
    });
    const r = await render();
    const banner = r.root.findByType(WinnerBanner);
    expect(banner.props.headline).toBe('Game ended early');
    expect(banner.props.subline).toContain('Ann leads by 30 points');
    expect(r.root.findByType(SkunkCallout).props.notes).toEqual([]);
    expect(allText(r)).not.toContain('Skunked!');
  });

  it('shows a tie when the game is ended early on level points', async () => {
    startGame(['Ann', 'Bob']);
    give(0, 40);
    give(1, 40);
    act(() => {
      store().finishGame();
    });
    const r = await render();
    const banner = r.root.findByType(WinnerBanner);
    expect(banner.props.headline).toBe("It's a tie!");
    expect(banner.props.hasChampion).toBe(false);
  });

  it('renders in a landscape phone window', async () => {
    const landscape = { width: 740, height: 360, scale: 2, fontScale: 1 };
    Dimensions.set({ window: landscape, screen: landscape });
    finishWithAnnWinning();
    const r = await render();
    expect(r.root.findByType(WinnerBanner).props.headline).toBe('Ann wins!');
    expect(r.root.findByType(CribbageBoard)).toBeTruthy();
    expect(hasButton(r, 'New game')).toBe(true);
  });
});

describe('CribbageGameOverScreen actions', () => {
  it('keeps the finished game out of "Continue" and in history', async () => {
    finishWithAnnWinning();
    await render();
    expect(selectHasSavedGame(store())).toBe(false);
    expect(store().history).toHaveLength(1);
    expect(store().history[0].id).toBe(store().currentGame!.id);
  });

  it('"New game" discards the finished game and opens setup', async () => {
    finishWithAnnWinning();
    const r = await render();
    press(r, 'New game');
    expect(mockReplace).toHaveBeenCalledWith('/cribbage/setup');
    expect(store().currentGame).toBeNull();
    expect(store().history).toHaveLength(1);
    expect(selectHasSavedGame(store())).toBe(false);
    // The screen goes blank instead of redirecting or flashing the history fallback.
    expect(mockRedirect).not.toHaveBeenCalled();
    expect(r.root.findAllByType(WinnerBanner)).toHaveLength(0);
  });

  it('"Back to menu" leaves for the home screen', async () => {
    finishWithAnnWinning();
    const r = await render();
    press(r, 'Back to menu');
    expect(mockReplace).toHaveBeenCalledWith('/');
    expect(store().currentGame).toBeNull();
    expect(mockRedirect).not.toHaveBeenCalled();
    expect(r.root.findAllByType(WinnerBanner)).toHaveLength(0);
  });

  it('"Undo last score" reopens the game after confirming and returns to the board', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    finishWithAnnWinning();
    const eventsBefore = store().currentGame!.events.length;
    const r = await render();

    pressUndo(r);
    expect(alert).toHaveBeenCalledTimes(1);
    const [title, message, buttons] = alert.mock.calls[0];
    expect(title).toBe('Reopen the game?');
    expect(message).toContain("Ann's last score");
    // Nothing changes until the destructive button is chosen.
    expect(store().currentGame!.status).toBe('finished');

    act(() => {
      buttons!.find((b) => b.style === 'destructive')!.onPress!();
    });
    expect(store().currentGame!.status).toBe('inProgress');
    expect(store().currentGame!.events).toHaveLength(eventsBefore - 1);
    expect(store().history).toHaveLength(0);
    expect(mockReplace).toHaveBeenCalledWith('/cribbage/board');
    expect(r.root.findAllByType(WinnerBanner)).toHaveLength(0);
  });

  it('"Undo last score" keeps the result when the confirmation is cancelled', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    finishWithAnnWinning();
    const r = await render();
    pressUndo(r);
    const buttons = alert.mock.calls[0][2]!;
    expect(buttons.find((b) => b.style === 'cancel')!.onPress).toBeUndefined();
    expect(store().currentGame!.status).toBe('finished');
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('offers no undo for a result that only exists in history', async () => {
    finishWithAnnWinning();
    act(() => {
      store().abandonGame();
    });
    const r = await render();
    expect(r.root.findByType(WinnerBanner).props.headline).toBe('Ann wins!');
    expect(findUndo(r)).toBeUndefined();
  });

  it('"Review scores" shows a read-only list of every score and goes back to the result', async () => {
    startGame(['Ann', 'Bob']);
    add(0, 10);
    act(() => {
      store().nextDeal();
    });
    add(1, 7);
    act(() => {
      store().nextDeal();
    });
    give(0, 111);
    const r = await render();

    press(r, 'Review scores');
    expect(hasButton(r, 'New game')).toBe(false);
    const history = r.root.findByType(CribbageHistory);
    expect(history.props.onSelectScore).toBeUndefined();
    const sections = history.props.sections as {
      deal: number;
      isCurrent: boolean;
      rows: unknown[];
    }[];
    expect(sections.map((s) => s.deal)).toEqual([3, 2, 1]);
    expect(sections.every((s) => !s.isCurrent && s.rows.length > 0)).toBe(true);

    press(r, 'Back to result');
    expect(r.root.findAllByType(CribbageHistory)).toHaveLength(0);
    expect(r.root.findByType(WinnerBanner).props.headline).toBe('Ann wins!');
  });

  it('omits deals without scores from the review list', async () => {
    startGame(['Ann', 'Bob']);
    add(0, 10);
    act(() => {
      store().nextDeal();
    });
    act(() => {
      store().finishGame();
    });
    const r = await render();
    press(r, 'Review scores');
    const sections = r.root.findByType(CribbageHistory).props.sections as { deal: number }[];
    expect(sections.map((s) => s.deal)).toEqual([1]);
  });

  it('hardware back leaves for the menu, or closes the review list first', async () => {
    const handlers: (() => boolean | undefined)[] = [];
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      handlers.push(handler as () => boolean | undefined);
      return { remove: jest.fn() };
    });
    finishWithAnnWinning();
    const r = await render();

    press(r, 'Review scores');
    act(() => {
      expect(handlers.at(-1)!()).toBe(true);
    });
    expect(r.root.findAllByType(CribbageHistory)).toHaveLength(0);
    expect(mockReplace).not.toHaveBeenCalled();

    act(() => {
      expect(handlers.at(-1)!()).toBe(true);
    });
    expect(mockReplace).toHaveBeenCalledWith('/');
    expect(store().currentGame).toBeNull();
  });
});
