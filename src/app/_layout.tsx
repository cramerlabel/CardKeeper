import { useKeepAwake } from 'expo-keep-awake';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ErrorFallback } from '@/components/ErrorFallback';
import { useCribbageStore } from '@/games/cribbage/store';
import { useGinStore } from '@/games/ginRummy/store';
import { useHeartsStore } from '@/games/hearts/store';
import { useSpadesStore } from '@/games/spades/store';
import { useTheme } from '@/theme';

SplashScreen.setOptions({ duration: 300, fade: true });

/** Expo Router renders this in place of the layout when any screen throws. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <ErrorFallback
        error={error}
        onRetry={() => void retry()}
        onReset={() => {
          useGinStore.getState().clear();
          useCribbageStore.getState().clear();
          useHeartsStore.getState().clear();
          useSpadesStore.getState().clear();
          void retry();
        }}
      />
    </SafeAreaProvider>
  );
}

export default function RootLayout() {
  const { colors } = useTheme();
  useKeepAwake();

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.felt).catch((error: unknown) => {
      console.warn('Card Keeper: could not update the system background', error);
    });
  }, [colors.felt]);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.felt },
          animation: 'slide_from_right',
          animationDuration: 250,
        }}
      >
        <Stack.Screen name="gin/game-over" options={{ animation: 'fade' }} />
        <Stack.Screen name="gin/hand" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="cribbage/score" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="cribbage/game-over" options={{ animation: 'fade' }} />
        <Stack.Screen name="hearts/hand" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="hearts/game-over" options={{ animation: 'fade' }} />
        <Stack.Screen name="spades/hand" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="spades/game-over" options={{ animation: 'fade' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
