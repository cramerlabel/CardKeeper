import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, Dimensions, Text, type TextInputProps } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import SpadesSetupScreen from '@/app/spades/setup';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { SegmentedControl } from '@/components/SegmentedControl';
import { DealerChips } from '@/features/setup/DealerChips';
import { NameField } from '@/features/setup/NameField';
import { SPADES_NAMES_STORAGE_KEY } from '@/features/setup/playerNames';
import { useSpadesStore } from '@/games/spades/store';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('@/utils/haptics', () => ({ haptics: { tap: jest.fn() } }));

const mockReplace = jest.fn();
const mockBack = jest.fn();
const mockOpenRules = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    replace: (...args: unknown[]) => mockReplace(...args),
    back: () => mockBack(),
  },
}));
jest.mock('@/features/rules/openRules', () => ({
  openRules: (id: string) => mockOpenRules(id),
}));

const savedWindowDimensions = Dimensions.get('window');
const savedScreenDimensions = Dimensions.get('screen');
const phoneDimensions = { width: 360, height: 740, scale: 2, fontScale: 1.3 };
const tabletDimensions = { width: 800, height: 1000, scale: 2, fontScale: 1.3 };
const flush = () => act(async () => {});
const mountedRenderers: ReactTestRenderer[] = [];

async function render(): Promise<ReactTestRenderer> {
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = create(<SpadesSetupScreen />);
  });
  mountedRenderers.push(renderer);
  await flush();
  return renderer;
}

const nameFields = (renderer: ReactTestRenderer) => renderer.root.findAllByType(NameField);
const startButton = (renderer: ReactTestRenderer) =>
  renderer.root.findAllByType(Button).find((button) => button.props.label === 'Start game')!;
const segmented = (renderer: ReactTestRenderer, index: number) =>
  renderer.root.findAllByType(SegmentedControl)[index];

function type(renderer: ReactTestRenderer, index: number, text: string) {
  act(() => {
    nameFields(renderer)[index].props.onChangeText(text);
  });
}

beforeAll(() => {
  Dimensions.set({ window: phoneDimensions, screen: phoneDimensions });
});

afterAll(() => {
  Dimensions.set({
    window: savedWindowDimensions,
    screen: savedScreenDimensions,
  });
});

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  act(() => {
    useSpadesStore.getState().clear();
  });
  await useSpadesStore.persist.rehydrate();
});

afterEach(() => {
  act(() => {
    mountedRenderers.splice(0).forEach((renderer) => {
      renderer.unmount();
    });
  });
  Dimensions.set({ window: phoneDimensions, screen: phoneDimensions });
  jest.restoreAllMocks();
});

describe('SpadesSetupScreen', () => {
  it('starts with the names, target, Blind Nil setting and chosen dealer', async () => {
    const renderer = await render();
    [' Ann ', 'Bob', 'Cy', 'Dee'].forEach((name, index) => type(renderer, index, name));
    act(() => {
      segmented(renderer, 0).props.onChange(300);
      segmented(renderer, 1).props.onChange('off');
      renderer.root.findByType(DealerChips).props.onChange(2);
    });
    act(() => {
      startButton(renderer).props.onPress();
    });

    expect(useSpadesStore.getState().currentGame).toMatchObject({
      players: ['Ann', 'Bob', 'Cy', 'Dee'],
      target: 300,
      blindNil: false,
      firstDealer: 2,
      hands: [],
      status: 'inProgress',
    });
    expect(mockReplace).toHaveBeenCalledWith('/spades/scoreboard');
  });

  it('fills blanks and resolves Random only when starting', async () => {
    const random = jest.spyOn(Math, 'random').mockReturnValue(0.99);
    try {
      const renderer = await render();
      expect(random).not.toHaveBeenCalled();
      act(() => {
        startButton(renderer).props.onPress();
      });
      expect(random).toHaveBeenCalled();
    } finally {
      random.mockRestore();
    }

    expect(useSpadesStore.getState().currentGame).toMatchObject({
      players: ['Player 1', 'Player 2', 'Player 3', 'Player 4'],
      target: 500,
      blindNil: true,
      firstDealer: 3,
    });
  });

  it('blocks Start and shows inline errors for duplicate names', async () => {
    const renderer = await render();
    type(renderer, 0, 'Sam');
    type(renderer, 3, ' sAM ');

    expect(nameFields(renderer)[3].props.error).toBe('Players must have different names.');
    expect(startButton(renderer).props.disabled).toBe(true);
    act(() => {
      startButton(renderer).props.onPress();
    });
    expect(useSpadesStore.getState().currentGame).toBeNull();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('preserves typed names and seating labels when options change', async () => {
    const renderer = await render();
    type(renderer, 0, 'Ann');
    type(renderer, 1, 'Bob');
    act(() => {
      segmented(renderer, 0).props.onChange(200);
      segmented(renderer, 1).props.onChange('off');
      renderer.root.findByType(DealerChips).props.onChange(1);
    });

    expect(nameFields(renderer).map((field) => field.props.label)).toEqual([
      'Player 1 · Team A',
      'Player 2 · Team B',
      'Player 3 · Team A',
      'Player 4 · Team B',
    ]);
    expect(nameFields(renderer).map((field) => field.props.value)).toEqual(['Ann', 'Bob', '', '']);
  });

  it('asks before replacing a saved game and only replaces on confirm', async () => {
    act(() => {
      useSpadesStore.getState().startGame({
        names: ['Old 1', 'Old 2', 'Old 3', 'Old 4'],
        target: 500,
        blindNil: true,
        firstDealer: 0,
      });
    });
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const renderer = await render();
    type(renderer, 0, 'New');
    act(() => {
      startButton(renderer).props.onPress();
    });

    expect(alert).toHaveBeenCalledTimes(1);
    expect(useSpadesStore.getState().currentGame?.players[0]).toBe('Old 1');
    expect(mockReplace).not.toHaveBeenCalled();

    const buttons = alert.mock.calls[0][2]!;
    act(() => {
      buttons.find((button) => button.text === 'Start new game')!.onPress!();
    });
    expect(useSpadesStore.getState().currentGame?.players).toEqual([
      'New',
      'Player 2',
      'Player 3',
      'Player 4',
    ]);
    expect(mockReplace).toHaveBeenCalledWith('/spades/scoreboard');
  });

  it('remembers and prefills the four raw name fields', async () => {
    const renderer = await render();
    type(renderer, 0, ' Ann ');
    type(renderer, 2, 'Cy');
    act(() => {
      startButton(renderer).props.onPress();
    });
    await flush();

    expect(JSON.parse((await AsyncStorage.getItem(SPADES_NAMES_STORAGE_KEY))!)).toEqual([
      'Ann',
      '',
      'Cy',
      '',
    ]);

    const again = await render();
    expect(nameFields(again).map((field: { props: TextInputProps }) => field.props.value)).toEqual([
      'Ann',
      '',
      'Cy',
      '',
    ]);
  });

  it('prefills the latest finished game players after its current game is cleared', async () => {
    act(() => {
      useSpadesStore.getState().startGame({
        names: ['Ann', 'Bob', 'Cy', 'Dee'],
        target: 200,
        blindNil: true,
        firstDealer: 0,
      });
      useSpadesStore.getState().addHand([
        { kind: 'blindNil', bid: 0, tricks: 0 },
        { kind: 'bid', bid: 13, tricks: 13 },
        { kind: 'blindNil', bid: 0, tricks: 0 },
        { kind: 'nil', bid: 0, tricks: 0 },
      ]);
      useSpadesStore.getState().abandonGame();
    });

    const renderer = await render();
    expect(
      nameFields(renderer).map((field: { props: TextInputProps }) => field.props.value),
    ).toEqual(['Ann', 'Bob', 'Cy', 'Dee']);
  });

  it('does not overwrite a typed name with late saved-name loading', async () => {
    await AsyncStorage.setItem(
      SPADES_NAMES_STORAGE_KEY,
      JSON.stringify(['Saved 1', 'Saved 2', 'Saved 3', 'Saved 4']),
    );
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(<SpadesSetupScreen />);
    });
    mountedRenderers.push(renderer);
    type(renderer, 0, 'Typed');
    await flush();

    expect(nameFields(renderer)[0].props.value).toBe('Typed');
    expect(nameFields(renderer)[1].props.value).toBe('');
  });

  it('shows the selected floor and Blind Nil explanation', async () => {
    const renderer = await render();
    const text = () =>
      renderer.root
        .findAllByType(Text)
        .map((node) => node.props.children)
        .flat()
        .join('|');

    expect(text()).toContain('Floor −200 points');
    expect(text()).toContain('±200');
    act(() => {
      segmented(renderer, 0).props.onChange(200);
    });
    expect(text()).toContain('Floor −100 points');
  });

  it('lays the partnerships out as side-by-side team cards on tablets', async () => {
    Dimensions.set({ window: tabletDimensions, screen: tabletDimensions });
    const renderer = await render();
    const cards = renderer.root.findAllByType(Card);

    expect(cards.map((card) => card.props.accessibilityLabel)).toEqual([
      'Team A players',
      'Team B players',
      undefined,
    ]);
    expect(
      nameFields(renderer)
        .filter((field) => field.props.label.includes('Team A'))
        .map((field) => field.props.label),
    ).toEqual(['Player 1 · Team A', 'Player 3 · Team A']);
  });

  it('opens Spades rules and goes back', async () => {
    const renderer = await render();
    const buttons = renderer.root.findAllByType(Button);
    act(() => {
      buttons.find((button) => button.props.label === 'How to play')!.props.onPress();
      buttons.find((button) => button.props.label === 'Back')!.props.onPress();
    });
    expect(mockOpenRules).toHaveBeenCalledWith('spades');
    expect(mockBack).toHaveBeenCalledTimes(1);
  });
});
