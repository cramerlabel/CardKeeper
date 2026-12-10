import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { createSafeStorage } from '@/storage/safeStorage';

import {
  DEFAULT_SETTINGS,
  SETTINGS_STORAGE_KEY,
  SETTINGS_VERSION,
  sanitizeSettings,
  type Settings,
} from './settings';

interface SettingsStore extends Settings {
  setHapticsEnabled: (enabled: boolean) => void;
  setColorScheme: (scheme: Settings['colorScheme']) => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      setHapticsEnabled: (hapticsEnabled) => set({ hapticsEnabled }),
      setColorScheme: (colorScheme) => set({ colorScheme }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: SETTINGS_VERSION,
      storage: createJSONStorage(() => createSafeStorage(AsyncStorage)),
      partialize: ({ hapticsEnabled, colorScheme }): Settings => ({ hapticsEnabled, colorScheme }),
      merge: (persisted, current) => ({ ...current, ...sanitizeSettings(persisted) }),
    },
  ),
);
