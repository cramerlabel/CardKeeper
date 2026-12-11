import { Redirect, Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { BackHandler, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { ScreenContainer } from '@/components/ScreenContainer';
import { WinnerBanner } from '@/features/gameOver/WinnerBanner';
import { useTextScale } from '@/features/scoreboard/useTextScale';
import { SpadesHighlights, SpadesResults } from '@/features/spadesGameOver/SpadesResults';
import { buildSpadesSummary } from '@/features/spadesGameOver/summary';
import { SpadesHistory } from '@/features/spadesScoreboard/SpadesHistory';
import { buildSpadesHistory } from '@/features/spadesScoreboard/history';
import { getConfig } from '@/games/spades/engine';
import {
  selectHandResults,
  selectResult,
  useSpadesHydrated,
  useSpadesStore,
} from '@/games/spades/store';
import { useResponsive } from '@/hooks/useResponsive';
import { colors as baseColors, spacing, typography, useTheme } from '@/theme';

/**
 * Finished games stay in `currentGame` and `history` while this screen is visible. Leaving
 * clears only `currentGame`, preserving the completed game while keeping Continue hidden.
 */
export default function SpadesGameOverScreen() {
  const { styles } = useTheme(baseStyles);
  const hydrated = useSpadesHydrated();
  const current = useSpadesStore((state) => state.currentGame);
  const latest = useSpadesStore((state) => state.history[0] ?? null);
  const { isLandscape, isDense } = useResponsive();
  const scale = useTextScale();
  const [leaving, setLeaving] = useState(false);
  const [reviewing, setReviewing] = useState(false);

  const game = current ? (current.status === 'finished' ? current : null) : latest;
  const summary = useMemo(() => {
    if (!game) return null;
    const result = selectResult({ currentGame: game });
    return result
      ? buildSpadesSummary(result, game.players, getConfig(game.target, game.blindNil))
      : null;
  }, [game]);
  const historyRows = useMemo(() => {
    if (!game) return [];
    return buildSpadesHistory(selectHandResults({ currentGame: game }), game.players);
  }, [game]);

  const leave = useCallback((href: string) => {
    setLeaving(true);
    useSpadesStore.getState().abandonGame();
    router.replace(href as never);
  }, []);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (reviewing) setReviewing(false);
        else leave('/');
        return true;
      });
      return () => subscription.remove();
    }, [leave, reviewing]),
  );

  if (!hydrated || leaving) return <ScreenContainer>{null}</ScreenContainer>;
  if (current && current.status !== 'finished') {
    return <Redirect href={'/spades/scoreboard' as never} />;
  }
  if (!game || !summary) return <Redirect href="/" />;

  if (reviewing) {
    return (
      <ScreenContainer style={styles.review}>
        <Stack.Screen options={{ gestureEnabled: false }} />
        <View style={styles.reviewHeader}>
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={1.3}
            style={[styles.reviewTitle, { fontSize: scale(typography.heading.fontSize) }]}
          >
            All hands
          </Text>
          <Button
            label="Back to result"
            variant="secondary"
            onPress={() => setReviewing(false)}
            style={styles.reviewButton}
          />
        </View>
        <SpadesHistory rows={historyRows} />
      </ScreenContainer>
    );
  }

  const banner = (
    <WinnerBanner
      headline={summary.headline}
      subline={summary.subline}
      hasChampion={summary.hasChampion}
    />
  );
  const results = (
    <View style={styles.results}>
      <SpadesResults rows={summary.rows} dense={isDense} />
      <SpadesHighlights highlights={summary.highlights} dense={isDense} />
    </View>
  );
  const actionStyle = isDense ? styles.denseAction : undefined;
  const actions = (
    <View style={isDense ? styles.actionsDense : styles.actions}>
      <Button label="New game" onPress={() => leave('/spades/setup')} style={actionStyle} />
      <Button
        label="Review hands"
        variant="secondary"
        onPress={() => setReviewing(true)}
        style={actionStyle}
      />
      <Button
        label="Back to menu"
        variant="secondary"
        onPress={() => leave('/')}
        style={actionStyle}
      />
    </View>
  );

  return (
    <ScreenContainer scroll style={isDense ? styles.containerDense : styles.container}>
      <Stack.Screen options={{ gestureEnabled: false }} />
      {isLandscape ? (
        <View style={[styles.columns, isDense && styles.columnsDense]}>
          <View style={[styles.column, isDense && styles.columnDense]}>
            {banner}
            {actions}
          </View>
          <View style={[styles.column, isDense && styles.columnDense]}>{results}</View>
        </View>
      ) : (
        <>
          {banner}
          {results}
          {actions}
        </>
      )}
    </ScreenContainer>
  );
}

const baseStyles = StyleSheet.create({
  container: { gap: spacing.lg, justifyContent: 'center' },
  containerDense: { gap: spacing.sm, justifyContent: 'center', paddingVertical: spacing.sm },
  columns: { flexDirection: 'row', gap: spacing.xl, alignItems: 'center' },
  columnsDense: { gap: spacing.lg },
  column: { flex: 1, gap: spacing.lg },
  columnDense: { gap: spacing.sm },
  results: { gap: spacing.md },
  actions: { gap: spacing.md },
  actionsDense: { gap: spacing.sm },
  denseAction: { minHeight: 48, paddingHorizontal: spacing.sm },
  review: { gap: spacing.md },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  reviewTitle: { flexShrink: 1, color: baseColors.textPrimary, fontWeight: '700' },
  reviewButton: { flexShrink: 0 },
});
