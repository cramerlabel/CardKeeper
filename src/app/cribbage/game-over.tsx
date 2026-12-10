import { Redirect, Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { ScreenContainer } from '@/components/ScreenContainer';
import { CribbageBoard } from '@/features/cribbageBoard/CribbageBoard';
import { ResultsTable, SkunkCallout } from '@/features/cribbageGameOver/ResultsTable';
import { buildCribbageSummary } from '@/features/cribbageGameOver/summary';
import { CribbageHistory } from '@/features/cribbageHistory/CribbageHistory';
import { buildHistorySections } from '@/features/cribbageHistory/history';
import { WinnerBanner } from '@/features/gameOver/WinnerBanner';
import { useTextScale } from '@/features/scoreboard/useTextScale';
import { getConfig } from '@/games/cribbage/engine';
import {
  selectPegs,
  selectResult,
  useCribbageHydrated,
  useCribbageStore,
} from '@/games/cribbage/store';
import { useResponsive } from '@/hooks/useResponsive';
import { colors as baseColors, spacing, typography, useTheme } from '@/theme';

const MAX_BOARD_HEIGHT = 520;

/**
 * Horizontal board box for the single-column layout: as wide as the content (which is
 * `ScreenContainer`'s inner width minus its padding), capped so tablets don't get a huge board.
 */
function portraitBoardSize(contentWidth: number, playerCount: number) {
  const threePlayers = playerCount === 3;
  const boardWidth = Math.min(contentWidth, threePlayers ? 480 : 560);
  return {
    width: boardWidth,
    height: Math.round(boardWidth / (threePlayers ? 1.25 : 1.7)),
    alignSelf: 'center' as const,
  };
}

/**
 * Results screen. The finished game stays in `currentGame` (and in `history`) while this screen is
 * showing; every way out discards `currentGame` or replaces it, so Continue never offers it. When
 * `currentGame` is already gone (e.g. a deep link) the latest finished game from `history` is shown.
 */
export default function CribbageGameOverScreen() {
  const { styles } = useTheme(baseStyles);
  const hydrated = useCribbageHydrated();
  const current = useCribbageStore((s) => s.currentGame);
  const latest = useCribbageStore((s) => s.history[0] ?? null);
  const { isLandscape, isDense, width, height, sizeClass, maxContentWidth } = useResponsive();
  const scale = useTextScale();
  const insets = useSafeAreaInsets();
  // Set before leaving so the guards below don't fire while the screen is transitioning out.
  const [leaving, setLeaving] = useState(false);
  const [reviewing, setReviewing] = useState(false);

  const game = current ? (current.status === 'finished' ? current : null) : latest;

  const summary = useMemo(() => {
    const result = selectResult({ currentGame: game });
    return game && result
      ? buildCribbageSummary(result, game.players, game.target, {
          eventCount: game.events.length,
          deals: game.deal,
        })
      : null;
  }, [game]);

  // The same final positions the board showed, computed from the finished game itself.
  const pegs = useMemo(() => selectPegs({ currentGame: game }), [game]);

  const reviewSections = useMemo(() => {
    if (!reviewing || !game) return [];
    return buildHistorySections({
      events: game.events,
      players: game.players,
      firstDealer: game.firstDealer,
      deal: game.deal,
      target: game.target,
    })
      .filter((section) => section.rows.length > 0)
      .map((section) => ({ ...section, isCurrent: false }));
  }, [reviewing, game]);

  const leave = useCallback((href: string) => {
    setLeaving(true);
    useCribbageStore.getState().abandonGame();
    router.replace(href as never);
  }, []);

  // The hardware back button leaves for the menu instead of returning to the ended game.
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
    return <Redirect href={'/cribbage/board' as never} />;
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
            numberOfLines={1}
            style={[styles.reviewTitle, { fontSize: scale(typography.heading.fontSize) }]}
          >
            All scores
          </Text>
          <Button
            label="Back to result"
            variant="secondary"
            onPress={() => setReviewing(false)}
            style={styles.reviewButton}
          />
        </View>
        <CribbageHistory sections={reviewSections} />
      </ScreenContainer>
    );
  }

  // History-only results (no currentGame) are not reopenable.
  const canUndo = current?.status === 'finished';
  const confirmUndo = () => {
    const last = game.events[game.events.length - 1];
    Alert.alert(
      'Reopen the game?',
      `${game.players[last.player]}'s last score (${last.points}) will be removed and play resumes from the previous scores.`,
      [
        { text: 'Keep result', style: 'cancel' },
        {
          text: 'Undo score',
          style: 'destructive',
          onPress: () => {
            setLeaving(true);
            useCribbageStore.getState().undoLastScore();
            router.replace('/cribbage/board' as never);
          },
        },
      ],
    );
  };

  const actionStyle = isDense ? styles.denseAction : undefined;
  const banner = (
    <WinnerBanner
      headline={summary.headline}
      subline={summary.subline}
      hasChampion={summary.hasChampion}
    />
  );
  const callout = <SkunkCallout notes={summary.skunkNotes} dense={isDense} />;
  const table = <ResultsTable rows={summary.rows} dense={isDense} />;
  const actions = (
    <View style={styles.actions}>
      <View style={isDense ? styles.denseActions : styles.actions}>
        <Button label="New game" onPress={() => leave('/cribbage/setup')} style={actionStyle} />
        <Button
          label="Review scores"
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
      {canUndo ? (
        <Pressable
          onPress={confirmUndo}
          accessibilityRole="button"
          accessibilityLabel="Undo last score and reopen the game"
          style={styles.link}
        >
          <Text maxFontSizeMultiplier={1.3} style={styles.linkText}>
            Undo last score
          </Text>
        </Pressable>
      ) : null}
    </View>
  );

  const boardStyle = isLandscape
    ? {
        height: isDense
          ? Math.max(240, height - insets.top - insets.bottom - 2 * spacing.sm)
          : Math.min(Math.max(Math.round(height * 0.7), 300), MAX_BOARD_HEIGHT),
      }
    : portraitBoardSize(
        Math.min(width - insets.left - insets.right, maxContentWidth) -
          2 * (sizeClass === 'compact' ? spacing.lg : spacing.xl),
        game.players.length,
      );
  const board = (
    <View style={boardStyle}>
      <CribbageBoard
        key={game.id}
        pegs={pegs}
        playerNames={game.players}
        config={getConfig(game.target)}
        animate={false}
      />
    </View>
  );

  return (
    <ScreenContainer scroll style={isDense ? styles.containerDense : styles.container}>
      {/* Swipe-back would return to an ended game. */}
      <Stack.Screen options={{ gestureEnabled: false }} />
      {isLandscape ? (
        <View style={[styles.columns, isDense && styles.columnsDense]}>
          <View style={[styles.column, isDense && styles.columnDense]}>
            {banner}
            {table}
            {callout}
            {actions}
          </View>
          <View style={styles.column}>{board}</View>
        </View>
      ) : (
        <>
          {banner}
          {callout}
          {table}
          {actions}
          {board}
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
  actions: { gap: spacing.md },
  denseActions: { flexDirection: 'row', gap: spacing.sm },
  denseAction: { flex: 1, paddingHorizontal: spacing.sm },
  link: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  linkText: {
    ...typography.bodyStrong,
    color: baseColors.textSecondary,
    textDecorationLine: 'underline',
  },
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
