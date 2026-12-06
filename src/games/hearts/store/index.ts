import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { createHeartsStore } from './createHeartsStore';

export const useHeartsStore = createHeartsStore(AsyncStorage);

/** False until the persisted game has been loaded from storage; wait before reading `currentGame`. */
export function useHeartsHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useHeartsStore.persist.onFinishHydration(onChange),
    () => useHeartsStore.persist.hasHydrated(),
    () => false,
  );
}

export { createHeartsStore } from './createHeartsStore';
export {
  selectContext,
  selectDealer,
  selectHandNumber,
  selectHandResults,
  selectHasSavedGame,
  selectIsGameOver,
  selectPassDirection,
  selectResult,
  selectTotals,
} from './selectors';
export type {
  ActionResult,
  GameStatus,
  HeartsActions,
  HeartsGame,
  HeartsState,
  HeartsStore,
  StartGameOptions,
} from './types';
