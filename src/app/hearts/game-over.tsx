import { Redirect, Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { BackHandler, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { ScreenContainer } from '@/components/ScreenContainer';
import { HeartsHighlights, HeartsResults } from '@/features/heartsGameOver/HeartsResults';
import { buildHeartsSummary } from '@/features/heartsGameOver/summary';
import { WinnerBanner } from '@/features/gameOver/WinnerBanner';
import { HeartsHistory } from '@/features/heartsScoreboard/HeartsHistory';
import { buildHeartsHistory } from '@/features/heartsScoreboard/history';
import { useTextScale } from '@/features/scoreboard/useTextScale';
import { getConfig } from '@/games/hearts/engine';
import {
  selectHandResults,
  selectResult,
  useHeartsHydrated,
  useHeartsStore,
} from '@/games/hearts/store';
import { useResponsive } from '@/hooks/useResponsive';
import { colors as baseColors, spacing, typography, useTheme } from '@/theme';

/**
 * The finished game remains in `currentGame` and `history` while results are visible. Every
 * route out clears the current game, so Continue never offers a completed game. A history-only
 * deep link can still show the latest completed result.
 */
export default function HeartsGameOverScreen() {
  const { styles } = useTheme(baseStyles);
  const hydrated = useHeartsHydrated();
  const current = useHeartsStore((state) => state.currentGame);
  const latest = useHeartsStore((state) => state.history[0] ?? null);
  const { isLandscape, isDense } = useResponsive();
  const scale = useTextScale();
  const [leaving, setLeaving] = useState(false);
  const [reviewing, setReviewing] = useState(false);

  const game = current ? (current.status === 'finished' ? current : null) : latest;
  const summary = useMemo(() => {
    if (!game) return null;
    const result = selectResult({ currentGame: game });
    return result
      ? buildHeartsSummary(result, game.players, getConfig(game.target, game.moonRule))
      : null;
  }, [game]);
  const historyRows = useMemo(() => {
    if (!game) return [];
    const results = selectHandResults({ currentGame: game });
    return buildHeartsHistory(results, game.players);
  }, [game]);

  const leave = useCallback((href: string) => {
    setLeaving(true);
    useHeartsStore.getState().abandonGame();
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
    return <Redirect href={'/hearts/scoreboard' as never} />;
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
        <HeartsHistory rows={historyRows} players={game.players} />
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
      <HeartsResults rows={summary.rows} dense={isDense} />
      <HeartsHighlights highlights={summary.highlights} dense={isDense} />
    </View>
  );
  const actionStyle = isDense ? styles.denseAction : undefined;
  const actions = (
    <View style={isDense ? styles.actionsDense : styles.actions}>
      <Button label="New game" onPress={() => leave('/hearts/setup')} style={actionStyle} />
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
