import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import HeartsHandScreen from '@/app/hearts/hand';
import { Button } from '@/components/Button';
import { HandPreviewSummary } from '@/features/heartsHandEntry/HandPreviewSummary';
import { HeartsStepper } from '@/features/heartsHandEntry/HeartsStepper';
import { MoonShortcut } from '@/features/heartsHandEntry/MoonShortcut';
import { QueenPicker } from '@/features/heartsHandEntry/QueenPicker';
import { useHeartsStore } from '@/games/hearts/store';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('@/utils/haptics', () => ({
  haptics: {
    tap: jest.fn(),
    selection: jest.fn(),
    success: jest.fn(),
    warning: jest.fn(),
  },
}));

let mockParams: { handId?: string } = {};
const mockBack = jest.fn();
const mockReplace = jest.fn();
const mockDisablePrevention = jest.fn();
jest.mock('expo-router', () => ({
  Redirect: () => null,
  router: {
    back: () => mockBack(),
    replace: (...args: unknown[]) => mockReplace(...args),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => mockParams,
  usePreventRemove: () => mockDisablePrevention,
}));

async function render(): Promise<ReactTestRenderer> {
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = create(<HeartsHandScreen />);
  });
  return renderer;
}

const start = () => {
  useHeartsStore.getState().startGame({
    names: ['Alice', 'Bob', 'Cara', 'Dee'],
    target: 100,
    moonRule: 'othersAdd',
    firstDealer: 1,
  });
};

const button = (renderer: ReactTestRenderer, label: string) =>
  renderer.root.findAllByType(Button).find((item) => item.props.label === label)!;

beforeEach(async () => {
  jest.clearAllMocks();
  mockParams = {};
  await AsyncStorage.clear();
  act(() => {
    useHeartsStore.getState().clear();
  });
  await useHeartsStore.persist.rehydrate();
});

describe('Hearts hand-entry screen', () => {
  it('saves a tapped normal hand after auto-completing its fourth value', async () => {
    act(start);
    const renderer = await render();

    act(() => {
      renderer.root.findAllByType(HeartsStepper)[0].props.onChange(3);
    });
    act(() => {
      renderer.root.findAllByType(HeartsStepper)[1].props.onChange(4);
    });
    act(() => {
      renderer.root.findAllByType(HeartsStepper)[2].props.onChange(2);
    });
    expect(renderer.root.findAllByType(HeartsStepper)[3].props).toMatchObject({
      value: 4,
      suggested: true,
    });
    act(() => {
      renderer.root.findByType(QueenPicker).props.onChange(1);
    });

    expect(button(renderer, 'Save hand').props.disabled).toBe(false);
    act(() => {
      button(renderer, 'Save hand').props.onPress();
    });

    expect(useHeartsStore.getState().currentGame?.hands).toHaveLength(1);
    expect(useHeartsStore.getState().currentGame?.hands[0].input).toEqual({
      hearts: [3, 4, 2, 4],
      queen: 1,
    });
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('uses the totals before an edited hand and round-trips the edit', async () => {
    act(() => {
      start();
      useHeartsStore.getState().addHand({ hearts: [3, 4, 2, 4], queen: 1 });
      useHeartsStore.getState().addHand({ hearts: [1, 2, 5, 5], queen: 2 });
    });
    const edited = useHeartsStore.getState().currentGame!.hands[1];
    mockParams = { handId: edited.id };
    const renderer = await render();

    expect(renderer.root.findByType(HandPreviewSummary).props.preview).toMatchObject({
      newTotals: [4, 19, 20, 9],
    });
    act(() => {
      renderer.root.findAllByType(HeartsStepper)[0].props.onChange(2);
    });
    act(() => {
      renderer.root.findAllByType(HeartsStepper)[1].props.onChange(1);
    });
    act(() => {
      button(renderer, 'Save hand').props.onPress();
    });

    expect(useHeartsStore.getState().currentGame?.hands[1]).toMatchObject({
      id: edited.id,
      number: 2,
      input: { hearts: [2, 1, 5, 5], queen: 2 },
    });
    expect(renderer.root.findByType(HandPreviewSummary).props.preview.newTotals).toEqual([
      5, 18, 20, 9,
    ]);
  });

  it('applies the moon shortcut with the configured scoring', async () => {
    act(start);
    const renderer = await render();
    act(() => {
      renderer.root.findByType(MoonShortcut).props.onSelect(2);
    });

    expect(renderer.root.findByType(HandPreviewSummary).props.preview).toMatchObject({
      points: [26, 26, 0, 26],
      isMoon: true,
      shooter: 2,
    });
    expect(button(renderer, 'Save hand').props.disabled).toBe(false);
  });

  it('confirms discard only after the form changes', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    act(start);
    const renderer = await render();
    act(() => {
      button(renderer, 'Cancel').props.onPress();
    });
    expect(alert).not.toHaveBeenCalled();

    act(() => {
      renderer.root.findAllByType(HeartsStepper)[0].props.onChange(1);
    });
    act(() => {
      button(renderer, 'Cancel').props.onPress();
    });
    expect(alert).toHaveBeenCalledWith(
      'Discard changes?',
      'This hand has not been saved.',
      expect.any(Array),
    );
    alert.mockRestore();
  });
});
