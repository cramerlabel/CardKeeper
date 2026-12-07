import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, Text, type TextInputProps } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import HeartsSetupScreen from '@/app/hearts/setup';
import { Button } from '@/components/Button';
import { SegmentedControl } from '@/components/SegmentedControl';
import { DealerChips } from '@/features/setup/DealerChips';
import { NameField } from '@/features/setup/NameField';
import { HEARTS_NAMES_STORAGE_KEY } from '@/features/setup/playerNames';
import { useHeartsStore } from '@/games/hearts/store';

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

const flush = () => act(async () => {});

async function render(): Promise<ReactTestRenderer> {
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = create(<HeartsSetupScreen />);
  });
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

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  act(() => {
    useHeartsStore.getState().clear();
  });
  await useHeartsStore.persist.rehydrate();
});

describe('HeartsSetupScreen', () => {
  it('starts with four players, the selected options and chosen dealer', async () => {
    const renderer = await render();
    [' Ann ', 'Bob', 'Cy', 'Dee'].forEach((name, index) => type(renderer, index, name));
    act(() => {
      segmented(renderer, 0).props.onChange(150);
      segmented(renderer, 1).props.onChange('shooterSubtracts');
      renderer.root.findByType(DealerChips).props.onChange(2);
    });
    act(() => {
      startButton(renderer).props.onPress();
    });

    expect(useHeartsStore.getState().currentGame).toMatchObject({
      players: ['Ann', 'Bob', 'Cy', 'Dee'],
      target: 150,
      moonRule: 'shooterSubtracts',
      firstDealer: 2,
      hands: [],
      status: 'inProgress',
    });
    expect(mockReplace).toHaveBeenCalledWith('/hearts/scoreboard');
  });

  it('fills blank names with defaults and resolves Random only when starting', async () => {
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

    expect(useHeartsStore.getState().currentGame).toMatchObject({
      players: ['Player 1', 'Player 2', 'Player 3', 'Player 4'],
      target: 100,
      moonRule: 'othersAdd',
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
    expect(useHeartsStore.getState().currentGame).toBeNull();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('preserves typed names when options change', async () => {
    const renderer = await render();
    type(renderer, 0, 'Ann');
    type(renderer, 1, 'Bob');

    act(() => {
      segmented(renderer, 0).props.onChange(50);
      segmented(renderer, 1).props.onChange('shooterSubtracts');
      renderer.root.findByType(DealerChips).props.onChange(1);
    });

    expect(nameFields(renderer).map((field) => field.props.value)).toEqual(['Ann', 'Bob', '', '']);
  });

  it('asks before replacing a saved game and only replaces on confirm', async () => {
    act(() => {
      useHeartsStore.getState().startGame({
        names: ['Old 1', 'Old 2', 'Old 3', 'Old 4'],
        target: 100,
        moonRule: 'othersAdd',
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
    expect(useHeartsStore.getState().currentGame?.players[0]).toBe('Old 1');
    expect(mockReplace).not.toHaveBeenCalled();

    const buttons = alert.mock.calls[0][2]!;
    act(() => {
      buttons.find((button) => button.text === 'Start new game')!.onPress!();
    });
    expect(useHeartsStore.getState().currentGame?.players).toEqual([
      'New',
      'Player 2',
      'Player 3',
      'Player 4',
    ]);
    expect(mockReplace).toHaveBeenCalledWith('/hearts/scoreboard');
    alert.mockRestore();
  });

  it('remembers and prefills the four raw name fields', async () => {
    const renderer = await render();
    type(renderer, 0, ' Ann ');
    type(renderer, 2, 'Cy');
    act(() => {
      startButton(renderer).props.onPress();
    });
    await flush();

    expect(JSON.parse((await AsyncStorage.getItem(HEARTS_NAMES_STORAGE_KEY))!)).toEqual([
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
      const started = useHeartsStore.getState().startGame({
        names: ['Ann', 'Bob', 'Cy', 'Dee'],
        target: 100,
        moonRule: 'othersAdd',
        firstDealer: 0,
      });
      if (!started.ok) throw new Error(started.errors.join(' '));
      const added = useHeartsStore.getState().addHand({ hearts: [3, 4, 2, 4], queen: 1 });
      if (!added.ok) throw new Error(added.errors.join(' '));
      useHeartsStore.getState().finishGame();
      useHeartsStore.getState().abandonGame();
    });

    const renderer = await render();
    expect(
      nameFields(renderer).map((field: { props: TextInputProps }) => field.props.value),
    ).toEqual(['Ann', 'Bob', 'Cy', 'Dee']);
  });

  it('does not overwrite a typed name with late saved-name loading', async () => {
    await AsyncStorage.setItem(
      HEARTS_NAMES_STORAGE_KEY,
      JSON.stringify(['Saved 1', 'Saved 2', 'Saved 3', 'Saved 4']),
    );
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(<HeartsSetupScreen />);
    });
    type(renderer, 0, 'Typed');
    await flush();

    expect(nameFields(renderer)[0].props.value).toBe('Typed');
    expect(nameFields(renderer)[1].props.value).toBe('');
  });

  it('ignores unreadable saved names', async () => {
    await AsyncStorage.setItem(HEARTS_NAMES_STORAGE_KEY, '{not json');
    const renderer = await render();
    expect(nameFields(renderer).map((field) => field.props.value)).toEqual(['', '', '', '']);
  });

  it('shows the selected target and moon-rule captions', async () => {
    const renderer = await render();
    const text = () =>
      renderer.root
        .findAllByType(Text)
        .map((node) => node.props.children)
        .flat()
        .join('|');

    expect(text()).toContain('Standard');
    expect(text()).toContain('every other player scores 26');
    act(() => {
      segmented(renderer, 0).props.onChange(50);
      segmented(renderer, 1).props.onChange('shooterSubtracts');
    });
    expect(text()).toContain('Short');
    expect(text()).toContain('Shooter scores −26; everyone else scores 0.');
  });

  it('opens the Hearts rules and goes back', async () => {
    const renderer = await render();
    const buttons = renderer.root.findAllByType(Button);
    act(() => {
      buttons.find((button) => button.props.label === 'How to play')!.props.onPress();
      buttons.find((button) => button.props.label === 'Back')!.props.onPress();
    });

    expect(mockOpenRules).toHaveBeenCalledWith('hearts');
    expect(mockBack).toHaveBeenCalledTimes(1);
  });
});
