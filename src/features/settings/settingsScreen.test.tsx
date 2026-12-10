import AsyncStorage from '@react-native-async-storage/async-storage';
import { Switch } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import SettingsScreen from '@/app/settings';
import { useSettingsStore } from '@/settings';
import { DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY } from '@/settings/settings';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('@/utils/haptics', () => ({ haptics: { tap: jest.fn() } }));

const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  router: { back: () => mockBack() },
}));

async function render(): Promise<ReactTestRenderer> {
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = create(<SettingsScreen />);
  });
  await act(async () => {});
  return renderer;
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  act(() => {
    useSettingsStore.setState(DEFAULT_SETTINGS);
  });
  await useSettingsStore.persist.rehydrate();
});

describe('SettingsScreen', () => {
  it('selects a persisted color scheme', async () => {
    const renderer = await render();
    const ocean = () =>
      renderer.root.find(
        (option) =>
          option.props.accessibilityLabel === 'Ocean Blue' &&
          typeof option.props.onPress === 'function',
      );

    expect(ocean().props.accessibilityState.selected).toBe(false);
    await act(async () => {
      ocean().props.onPress();
    });

    expect(useSettingsStore.getState().colorScheme).toBe('ocean');
    expect(ocean().props.accessibilityState.selected).toBe(true);
    const stored = JSON.parse((await AsyncStorage.getItem(SETTINGS_STORAGE_KEY))!);
    expect(stored.state.colorScheme).toBe('ocean');
  });

  it('updates haptic feedback and goes back', async () => {
    const renderer = await render();
    const haptics = renderer.root.findByType(Switch);
    const back = renderer.root.find(
      (control) =>
        control.props.accessibilityLabel === 'Go back' &&
        typeof control.props.onPress === 'function',
    );

    expect(haptics.props.value).toBe(true);
    act(() => {
      haptics.props.onValueChange(false);
    });
    expect(useSettingsStore.getState().hapticsEnabled).toBe(false);

    act(() => {
      back.props.onPress();
    });
    expect(mockBack).toHaveBeenCalledTimes(1);
  });
});
