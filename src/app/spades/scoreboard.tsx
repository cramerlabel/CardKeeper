import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { ScreenContainer } from '@/components/ScreenContainer';
import { openRules } from '@/features/rules/openRules';
import { GameMenu, type MenuAction } from '@/features/scoreboard/GameMenu';
import { useTextScale } from '@/features/scoreboard/useTextScale';
import { SpadesHistory } from '@/features/spadesScoreboard/SpadesHistory';
import { SpadesTeamPanel } from '@/features/spadesScoreboard/SpadesTeamPanel';
import { buildSpadesHistory } from '@/features/spadesScoreboard/history';
import { effectiveName } from '@/features/setup/playerNames';
import { getConfig, nextPlayer } from '@/games/spades/engine';
import {
  selectBags,
  selectDealer,
  selectHandNumber,
  selectHandResults,
  selectTotals,
  useSpadesHydrated,
  useSpadesStore,
  type ActionResult,
} from '@/games/spades/store';
import { MEDIUM_MIN_WIDTH, useResponsive } from '@/hooks/useResponsive';
import { colors as baseColors, spacing, typography, useTheme } from '@/theme';

const goHome = () => (router.canGoBack() ? router.back() : router.replace('/'));
const openHandEntry = (handId?: string) =>
  router.push(
    (handId ? `/spades/hand?handId=${encodeURIComponent(handId)}` : '/spades/hand') as never,
  );

function showFailure(result: ActionResult) {
  if (!result.ok) Alert.alert('Couldn’t do that', result.errors.join('\n'));
}

export default function SpadesScoreboardScreen() {
  const { colors, styles } = useTheme(baseStyles);
  const hydrated = useSpadesHydrated();
  const game = useSpadesStore((state) => state.currentGame);
  const totals = useSpadesStore(selectTotals);
  const bags = useSpadesStore(selectBags);
  const handResults = useSpadesStore(selectHandResults);
  const dealer = useSpadesStore(selectDealer);
  const handNumber = useSpadesStore(selectHandNumber);
  const undoLastHand = useSpadesStore((state) => state.undoLastHand);
  const finishGame = useSpadesStore((state) => state.finishGame);
  const saveDraftBids = useSpadesStore((state) => state.saveDraftBids);
  const abandonGame = useSpadesStore((state) => state.abandonGame);
  const { width, isLandscape, isDense } = useResponsive();
  const scale = useTextScale();
  const [menuOpen, setMenuOpen] = useState(false);

  const status = game?.status;
  useFocusEffect(
    useCallback(() => {
      if (status === 'finished') router.replace('/spades/game-over' as never);
    }, [status]),
  );

  const players = game?.players;
  const historyRows = useMemo(
    () => (players ? buildSpadesHistory(handResults, players) : []),
    [handResults, players],
  );

  if (!hydrated) return <ScreenContainer>{null}</ScreenContainer>;
  if (!game || dealer === null || handNumber === null) return <Redirect href="/" />;

  const config = getConfig(game.target, game.blindNil);
  const hasHands = game.hands.length > 0;
  const hasDraft = game.draftBids !== null;
  const leader = totals[0] === totals[1] ? null : totals[0] > totals[1] ? 0 : 1;
  const leadPlayer = nextPlayer(dealer);
  const wideLayout = width >= MEDIUM_MIN_WIDTH || isLandscape;

  const confirmUndo = () => {
    const last = game.hands[game.hands.length - 1];
    if (!last) return;
    Alert.alert(`Undo hand ${last.number}?`, 'The last hand will be removed and scores restored.', [
      { text: 'Keep', style: 'cancel' },
      { text: 'Undo', style: 'destructive', onPress: () => showFailure(undoLastHand()) },
    ]);
  };

  const confirmEnd = () =>
    Alert.alert(
      'End game now?',
      'The game finishes with the hands played so far and final scores are calculated.',
      [
        { text: 'Keep playing', style: 'cancel' },
        { text: 'End game', onPress: () => showFailure(finishGame()) },
      ],
    );

  const confirmAbandon = () =>
    Alert.alert('Abandon game?', 'This discards the game without saving it to history.', [
      { text: 'Keep playing', style: 'cancel' },
      { text: 'Abandon', style: 'destructive', onPress: abandonGame },
    ]);

  const actions: MenuAction[] = [
    { key: 'undo', label: 'Undo last hand', onPress: confirmUndo, disabled: !hasHands },
    { key: 'end', label: 'End game now', onPress: confirmEnd, disabled: !hasHands },
    ...(hasDraft
      ? [
          {
            key: 'clear-bids',
            label: 'Clear saved bids',
            onPress: () => showFailure(saveDraftBids(null)),
          },
        ]
      : []),
    { key: 'abandon', label: 'Abandon game', onPress: confirmAbandon, destructive: true },
    { key: 'rules', label: 'How to play', onPress: () => openRules('spades') },
    { key: 'home', label: 'Back to menu', onPress: goHome },
  ];

  const panels = ([0, 1] as const).map((team) => (
    <SpadesTeamPanel
      key={team}
      team={team}
      players={game.players}
      total={totals[team]}
      bags={bags[team]}
      target={game.target}
      floor={config.floor}
      leading={leader === team}
      dealer={dealer}
      draftBids={game.draftBids}
      dense={isDense || !wideLayout}
      style={styles.panelSlot}
    />
  ));

  const currentHand = (
    <Text
      maxFontSizeMultiplier={1.3}
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.8}
      style={[
        styles.currentHand,
        { fontSize: scale(typography.bodyStrong.fontSize), lineHeight: scale(20) },
      ]}
    >
      Dealer: {effectiveName(game.players[dealer], dealer)} ·{' '}
      {effectiveName(game.players[leadPlayer], leadPlayer)} leads
    </Text>
  );

  const handActions = (
    <View style={styles.actionsRow}>
      <Button
        label={hasDraft ? 'Enter results' : 'Enter bids'}
        onPress={() => openHandEntry()}
        style={styles.primaryAction}
      />
      <Button
        label="Change bids"
        variant="secondary"
        onPress={() => openHandEntry()}
        style={styles.secondaryAction}
      />
    </View>
  );

  const history = <SpadesHistory rows={historyRows} onPressHand={openHandEntry} />;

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
            maxFontSizeMultiplier={1.3}
            numberOfLines={1}
            style={[styles.title, { fontSize: scale(typography.heading.fontSize) }]}
          >
            Spades
          </Text>
          <Text
            maxFontSizeMultiplier={1.3}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            style={styles.subtitle}
          >
            Hand {handNumber} · first to {game.target}
          </Text>
        </View>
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

      {wideLayout ? (
        <View style={styles.bodyRow}>
          <View style={styles.leftColumn}>
            <View style={styles.panelsRow}>{panels}</View>
            {currentHand}
            {handActions}
          </View>
          <View style={styles.rightColumn}>{history}</View>
        </View>
      ) : (
        <>
          <View style={styles.panelsRow}>{panels}</View>
          {currentHand}
          {handActions}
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
  panelsRow: { flexDirection: 'row', alignItems: 'stretch', gap: spacing.sm },
  panelSlot: { flex: 1, minWidth: 0 },
  currentHand: {
    color: baseColors.textSecondary,
    fontWeight: typography.bodyStrong.fontWeight,
    textAlign: 'center',
  },
  actionsRow: { flexDirection: 'row', gap: spacing.sm },
  primaryAction: { flex: 1.15 },
  secondaryAction: { flex: 1 },
  historyPhone: { flex: 1, minHeight: 180 },
  bodyRow: { flex: 1, flexDirection: 'row', gap: spacing.md },
  leftColumn: { flex: 4, minWidth: 0, justifyContent: 'center', gap: spacing.sm },
  rightColumn: { flex: 3, minWidth: 0 },
});
