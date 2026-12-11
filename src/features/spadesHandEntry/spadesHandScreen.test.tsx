import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, StyleSheet } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import SpadesHandScreen from '@/app/spades/hand';
import { Button } from '@/components/Button';
import { HandPreviewSummary } from '@/features/spadesHandEntry/HandPreviewSummary';
import { PlayerHandCard } from '@/features/spadesHandEntry/PlayerHandCard';
import { useSpadesStore } from '@/games/spades/store';
import * as responsive from '@/hooks/useResponsive';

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
    renderer = create(<SpadesHandScreen />);
  });
  return renderer;
}

const start = (blindNil = true) => {
  useSpadesStore.getState().startGame({
    names: ['Alice', 'Bob', 'Cara', 'Dee'],
    target: 500,
    blindNil,
    firstDealer: 1,
  });
};

const playerCard = (renderer: ReactTestRenderer, player: number) =>
  renderer.root.findAllByType(PlayerHandCard).find((card) => card.props.player === player)!;

const button = (renderer: ReactTestRenderer, label: string) =>
  renderer.root.findAllByType(Button).find((item) => item.props.label === label)!;

beforeEach(async () => {
  jest.clearAllMocks();
  mockParams = {};
  await AsyncStorage.clear();
  act(() => {
    useSpadesStore.getState().clear();
  });
  await useSpadesStore.persist.rehydrate();
});

describe('Spades hand-entry screen', () => {
  it('saves complete bids and restores them on return', async () => {
    act(start);
    const renderer = await render();
    act(() => {
      playerCard(renderer, 0).props.onBidChange({ kind: 'bid', bid: 4 });
    });
    act(() => {
      playerCard(renderer, 1).props.onBidChange({ kind: 'nil', bid: 0 });
    });
    act(() => {
      playerCard(renderer, 2).props.onBidChange({ kind: 'bid', bid: 3 });
    });
    act(() => {
      playerCard(renderer, 3).props.onBidChange({ kind: 'blindNil', bid: 0 });
    });

    expect(button(renderer, 'Save bids').props.disabled).toBe(false);
    act(() => {
      button(renderer, 'Save bids').props.onPress();
    });

    expect(useSpadesStore.getState().currentGame?.draftBids).toEqual([
      { kind: 'bid', bid: 4 },
      { kind: 'nil', bid: 0 },
      { kind: 'bid', bid: 3 },
      { kind: 'blindNil', bid: 0 },
    ]);
    expect(mockBack).toHaveBeenCalledTimes(1);

    act(() => renderer.unmount());
    const returned = await render();
    expect(playerCard(returned, 0).props.bid).toEqual({ kind: 'bid', bid: 4 });
    expect(playerCard(returned, 3).props.bid).toEqual({ kind: 'blindNil', bid: 0 });
  });

  it('scores an all-taps hand after auto-completing the fourth trick count', async () => {
    act(start);
    const renderer = await render();
    act(() => {
      playerCard(renderer, 0).props.onBidChange({ kind: 'bid', bid: 3 });
    });
    act(() => {
      playerCard(renderer, 1).props.onBidChange({ kind: 'bid', bid: 3 });
    });
    act(() => {
      playerCard(renderer, 2).props.onBidChange({ kind: 'bid', bid: 3 });
    });
    act(() => {
      playerCard(renderer, 3).props.onBidChange({ kind: 'bid', bid: 4 });
    });
    act(() => {
      playerCard(renderer, 0).props.onTricksChange(4);
    });
    act(() => {
      playerCard(renderer, 1).props.onTricksChange(3);
    });
    act(() => {
      playerCard(renderer, 2).props.onTricksChange(2);
    });

    expect(playerCard(renderer, 3).props).toMatchObject({ tricks: 4, suggested: true });
    expect(button(renderer, 'Score hand').props.disabled).toBe(false);
    act(() => {
      button(renderer, 'Score hand').props.onPress();
    });

    expect(useSpadesStore.getState().currentGame?.hands[0].input).toEqual([
      { kind: 'bid', bid: 3, tricks: 4 },
      { kind: 'bid', bid: 3, tricks: 3 },
      { kind: 'bid', bid: 3, tricks: 2 },
      { kind: 'bid', bid: 4, tricks: 4 },
    ]);
    expect(useSpadesStore.getState().currentGame?.draftBids).toBeNull();
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('uses bags before an edited hand and round-trips the corrected hand', async () => {
    act(() => {
      start(false);
      useSpadesStore.getState().addHand([
        { kind: 'bid', bid: 1, tricks: 6 },
        { kind: 'bid', bid: 1, tricks: 1 },
        { kind: 'bid', bid: 1, tricks: 5 },
        { kind: 'bid', bid: 1, tricks: 1 },
      ]);
      useSpadesStore.getState().addHand([
        { kind: 'bid', bid: 3, tricks: 4 },
        { kind: 'bid', bid: 3, tricks: 4 },
        { kind: 'bid', bid: 2, tricks: 3 },
        { kind: 'bid', bid: 2, tricks: 2 },
      ]);
    });
    const edited = useSpadesStore.getState().currentGame!.hands[1];
    mockParams = { handId: edited.id };
    const renderer = await render();

    expect(renderer.root.findByType(HandPreviewSummary).props.previousTotals).toEqual([29, 20]);
    expect(renderer.root.findByType(HandPreviewSummary).props.preview.teams[0]).toMatchObject({
      bagPenalty: 100,
      bagsAfter: 1,
      pointsWithPenalty: -48,
    });

    act(() => {
      playerCard(renderer, 0).props.onTricksChange(3);
    });
    act(() => {
      playerCard(renderer, 3).props.onTricksChange(3);
    });
    act(() => {
      button(renderer, 'Score hand').props.onPress();
    });

    expect(useSpadesStore.getState().currentGame?.hands[1]).toMatchObject({
      id: edited.id,
      number: 2,
      input: [
        { kind: 'bid', bid: 3, tricks: 3 },
        { kind: 'bid', bid: 3, tricks: 4 },
        { kind: 'bid', bid: 2, tricks: 3 },
        { kind: 'bid', bid: 2, tricks: 3 },
      ],
    });
  });

  it('confirms cancellation only after the form changes', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    act(() => start(false));
    const renderer = await render();
    act(() => {
      button(renderer, 'Cancel').props.onPress();
    });
    expect(alert).not.toHaveBeenCalled();

    act(() => {
      playerCard(renderer, 0).props.onBidChange({ kind: 'bid', bid: 2 });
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

  it('stacks teams in short landscape so neither partnership is clipped', async () => {
    const responsiveSpy = jest.spyOn(responsive, 'useResponsive').mockReturnValue({
      width: 740,
      height: 360,
      sizeClass: 'medium',
      isLandscape: true,
      isDense: true,
      scale: (value) => value,
      maxContentWidth: 720,
    });
    act(start);

    try {
      const renderer = await render();
      const layout = renderer.root.findByProps({ testID: 'spades-team-entry-layout' });
      expect(StyleSheet.flatten(layout.props.style).flexDirection).toBeUndefined();
      act(() => renderer.unmount());
    } finally {
      responsiveSpy.mockRestore();
    }
  });

  it('keeps tablet partnerships side by side in portrait', async () => {
    const responsiveSpy = jest.spyOn(responsive, 'useResponsive').mockReturnValue({
      width: 800,
      height: 1280,
      sizeClass: 'medium',
      isLandscape: false,
      isDense: false,
      scale: (value) => value,
      maxContentWidth: 720,
    });
    act(start);

    try {
      const renderer = await render();
      const layout = renderer.root.findByProps({ testID: 'spades-team-entry-layout' });
      expect(StyleSheet.flatten(layout.props.style).flexDirection).toBe('row');
      act(() => renderer.unmount());
    } finally {
      responsiveSpy.mockRestore();
    }
  });
});
