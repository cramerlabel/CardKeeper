import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { ScreenContainer } from '@/components/ScreenContainer';
import { HeartsHistory } from '@/features/heartsScoreboard/HeartsHistory';
import { HeartsPlayerPanel } from '@/features/heartsScoreboard/HeartsPlayerPanel';
import { PassDirectionBadge } from '@/features/heartsScoreboard/PassDirectionBadge';
import { buildHeartsHistory } from '@/features/heartsScoreboard/history';
import { openRules } from '@/features/rules/openRules';
import { GameMenu, type MenuAction } from '@/features/scoreboard/GameMenu';
import { useTextScale } from '@/features/scoreboard/useTextScale';
import {
  selectDealer,
  selectHandNumber,
  selectHandResults,
  selectPassDirection,
  selectResult,
  selectTotals,
  useHeartsHydrated,
  useHeartsStore,
} from '@/games/hearts/store';
import { MEDIUM_MIN_WIDTH, useResponsive } from '@/hooks/useResponsive';
import { colors as baseColors, spacing, typography, useTheme } from '@/theme';

const goHome = () => (router.canGoBack() ? router.back() : router.replace('/'));
const openHandEntry = (handId?: string) =>
  router.push(
    (handId ? `/hearts/hand?handId=${encodeURIComponent(handId)}` : '/hearts/hand') as never,
  );

export default function HeartsScoreboardScreen() {
  const { colors, styles } = useTheme(baseStyles);
  const hydrated = useHeartsHydrated();
  const game = useHeartsStore((state) => state.currentGame);
  const totals = useHeartsStore(selectTotals);
  const handResults = useHeartsStore(selectHandResults);
  const result = useHeartsStore(selectResult);
  const nextDealer = useHeartsStore(selectDealer);
  const nextHandNumber = useHeartsStore(selectHandNumber);
  const nextPass = useHeartsStore(selectPassDirection);
  const undoLastHand = useHeartsStore((state) => state.undoLastHand);
  const finishGame = useHeartsStore((state) => state.finishGame);
  const abandonGame = useHeartsStore((state) => state.abandonGame);
  const [menuOpen, setMenuOpen] = useState(false);
  const { width, isLandscape, isDense } = useResponsive();
  const scale = useTextScale();

  const status = game?.status;
  useFocusEffect(
    useCallback(() => {
      if (status === 'finished') router.replace('/hearts/game-over' as never);
    }, [status]),
  );

  const players = game?.players;
  const historyRows = useMemo(
    () => (players ? buildHeartsHistory(handResults, players) : []),
    [handResults, players],
  );

  if (!hydrated) return <ScreenContainer>{null}</ScreenContainer>;
  if (!game || !result || nextDealer === null || nextHandNumber === null || nextPass === null) {
    return <Redirect href="/" />;
  }

  const wideLayout = width >= MEDIUM_MIN_WIDTH || isLandscape;
  const stackedPanels = !wideLayout || isLandscape;
  const latestHand = handResults[handResults.length - 1];
  const leaders = result.ranking.filter((entry) => entry.rank === 1);
  const tiedLeader = leaders.length > 1;

  const confirmUndo = () => {
    const last = game.hands[game.hands.length - 1];
    Alert.alert(`Undo hand ${last.number}?`, 'The last hand will be removed and scores restored.', [
      { text: 'Keep', style: 'cancel' },
      { text: 'Undo', style: 'destructive', onPress: () => undoLastHand() },
    ]);
  };

  const confirmEnd = () =>
    Alert.alert(
      'End game now?',
      'The game finishes with the hands played so far and final scores are calculated.',
      [
        { text: 'Keep playing', style: 'cancel' },
        { text: 'End game', onPress: () => finishGame() },
      ],
    );

  const confirmAbandon = () =>
    Alert.alert('Abandon game?', 'This discards the game without saving it to history.', [
      { text: 'Keep playing', style: 'cancel' },
      { text: 'Abandon', style: 'destructive', onPress: () => abandonGame() },
    ]);

  const hasHands = game.hands.length > 0;
  const actions: MenuAction[] = [
    { key: 'undo', label: 'Undo last hand', onPress: confirmUndo, disabled: !hasHands },
    { key: 'end', label: 'End game now', onPress: confirmEnd, disabled: !hasHands },
    { key: 'abandon', label: 'Abandon game', onPress: confirmAbandon, destructive: true },
    { key: 'rules', label: 'How to play', onPress: () => openRules('hearts') },
    { key: 'home', label: 'Back to menu', onPress: goHome },
  ];

  const enterHand = (
    <Button
      label="Enter hand"
      onPress={() => openHandEntry()}
      style={wideLayout ? styles.headerAction : undefined}
    />
  );
  const passBadge = (
    <PassDirectionBadge
      handNumber={nextHandNumber}
      direction={nextPass}
      dense={wideLayout && !isLandscape}
    />
  );
  const panels = ([0, 1, 2, 3] as const).map((player) => {
    const ranking = result.ranking.find((entry) => entry.player === player)!;
    const leading = ranking.rank === 1;
    return (
      <HeartsPlayerPanel
        key={player}
        name={game.players[player]}
        total={totals[player]}
        target={game.target}
        rank={ranking.rank}
        leading={leading}
        tiedLeader={leading && tiedLeader}
        dealer={nextDealer === player}
        lastHandPoints={latestHand?.points[player]}
        dense={isDense}
        style={stackedPanels ? styles.stackedPanel : styles.widePanel}
      />
    );
  });
  const history = (
    <HeartsHistory rows={historyRows} players={game.players} onPressHand={openHandEntry} />
  );

  return (
    <ScreenContainer style={[styles.container, isDense && styles.denseContainer]}>
      <View style={styles.header}>
        <Pressable
          onPress={goHome}
          accessibilityRole="button"
          accessibilityLabel="Back to menu"
          hitSlop={8}
          style={styles.iconButton}
        >
          <Ionicons name="chevron-back" size={26} color={colors.textPrimary} />
        </Pressable>
        <View style={styles.titleBlock}>
          <Text
            maxFontSizeMultiplier={1.2}
            numberOfLines={1}
            style={[styles.title, { fontSize: scale(typography.heading.fontSize) }]}
          >
            Hearts
          </Text>
          <Text
            maxFontSizeMultiplier={1.2}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            style={styles.subtitle}
          >
            Hand {nextHandNumber} · game to {game.target}
          </Text>
        </View>
        {wideLayout ? passBadge : null}
        {wideLayout ? enterHand : null}
        <Pressable
          onPress={() => setMenuOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Game menu"
          hitSlop={8}
          style={styles.iconButton}
        >
          <Ionicons name="ellipsis-vertical" size={24} color={colors.textPrimary} />
        </Pressable>
      </View>

      {isLandscape ? (
        <View style={styles.bodyRow}>
          <View style={styles.leftColumn}>
            <View style={styles.panelsGrid}>{panels}</View>
          </View>
          <View style={styles.rightColumn}>{history}</View>
        </View>
      ) : wideLayout ? (
        <>
          <View style={styles.panelsRow}>{panels}</View>
          <View style={styles.historyWide}>{history}</View>
        </>
      ) : (
        <>
          {passBadge}
          <View style={styles.panelsGrid}>{panels}</View>
          {enterHand}
          <View style={styles.historyPhone}>{history}</View>
        </>
      )}

      <GameMenu visible={menuOpen} actions={actions} onClose={() => setMenuOpen(false)} />
    </ScreenContainer>
  );
}

const baseStyles = StyleSheet.create({
  container: { gap: spacing.md },
  denseContainer: { gap: spacing.sm, paddingVertical: spacing.xs },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  iconButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: { flex: 1, minWidth: 0 },
  title: { fontWeight: typography.heading.fontWeight, color: baseColors.textPrimary },
  subtitle: { ...typography.caption, color: baseColors.textSecondary },
  headerAction: { minHeight: 48, paddingHorizontal: spacing.md },
  panelsRow: { flexDirection: 'row', gap: spacing.sm },
  panelsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  bodyRow: { flex: 1, flexDirection: 'row', gap: spacing.md },
  leftColumn: { flex: 2, justifyContent: 'center' },
  rightColumn: { flex: 3 },
  widePanel: { flex: 1, minWidth: 0 },
  stackedPanel: { width: '48.5%' },
  historyPhone: { flex: 1, minHeight: 160 },
  historyWide: { flex: 1, minHeight: 160 },
});
