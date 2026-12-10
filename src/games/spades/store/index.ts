import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { createSpadesStore } from './createSpadesStore';

export const useSpadesStore = createSpadesStore(AsyncStorage);

/** False until the persisted game has been loaded from storage; wait before reading `currentGame`. */
export function useSpadesHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useSpadesStore.persist.onFinishHydration(onChange),
    () => useSpadesStore.persist.hasHydrated(),
    () => false,
  );
}

export { createSpadesStore } from './createSpadesStore';
export {
  selectBags,
  selectContext,
  selectDealer,
  selectHandNumber,
  selectHandResults,
  selectHasSavedGame,
  selectIsGameOver,
  selectResult,
  selectTotals,
} from './selectors';
export type {
  ActionResult,
  DraftBid,
  GameStatus,
  SpadesActions,
  SpadesGame,
  SpadesState,
  SpadesStore,
  StartGameOptions,
} from './types';
