import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Button } from '@/components/Button';
import { ScreenContainer } from '@/components/ScreenContainer';
import { HandPreviewSummary } from '@/features/spadesHandEntry/HandPreviewSummary';
import { PlayerHandCard } from '@/features/spadesHandEntry/PlayerHandCard';
import {
  canSaveBids,
  canScore,
  initFromDraft,
  initFromHand,
  previewScores,
  setBid,
  setTricks,
  toHandInput,
  validateForm,
  type SpadesHandForm,
} from '@/features/spadesHandEntry/handEntry';
import { useTextScale } from '@/features/scoreboard/useTextScale';
import {
  computeBags,
  computeTotals,
  dealerOf,
  getConfig,
  teamOf,
  teamPlayers,
  type HandRecord,
  type PlayerIndex,
  type TeamIndex,
} from '@/games/spades/engine';
import {
  useSpadesHydrated,
  useSpadesStore,
  type ActionResult,
  type SpadesGame,
} from '@/games/spades/store';
import { MEDIUM_MIN_WIDTH, useResponsive } from '@/hooks/useResponsive';
import { colors as baseColors, radius, spacing, typography, useTheme } from '@/theme';
import { haptics } from '@/utils/haptics';

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

function leaveScreen() {
  if (router.canGoBack()) router.back();
  else router.replace('/spades/setup' as never);
}

function sameForm(left: SpadesHandForm, right: SpadesHandForm): boolean {
  return (
    left.bids.every(
      (choice, player) =>
        choice?.kind === right.bids[player]?.kind && choice?.bid === right.bids[player]?.bid,
    ) && left.tricks.every((value, player) => value === right.tricks[player])
  );
}

/** Add a Spades hand, or edit one when `handId` identifies an existing record. */
export default function SpadesHandScreen() {
  const hydrated = useSpadesHydrated();
  const { handId } = useLocalSearchParams<{ handId?: string | string[] }>();
  if (!hydrated) return <ScreenContainer>{null}</ScreenContainer>;
  return <SpadesHandEntry handId={first(handId)} />;
}

function SpadesHandEntry({ handId }: { handId?: string }) {
  const [snapshot] = useState(() => {
    const game = useSpadesStore.getState().currentGame;
    return {
      game,
      editing: game?.hands.find((hand) => hand.id === handId) ?? null,
    };
  });
  const { game, editing } = snapshot;

  if (!game) return <Redirect href="/spades/setup" />;
  if (handId && !editing) return <Redirect href="/spades/setup" />;
  if (!editing && game.status === 'finished') return <Redirect href="/spades/setup" />;
  return <SpadesHandFormScreen game={game} editing={editing} />;
}

function SpadesHandFormScreen({ game, editing }: { game: SpadesGame; editing: HandRecord | null }) {
  const { colors, styles } = useTheme(baseStyles);
  const addHand = useSpadesStore((state) => state.addHand);
  const updateHand = useSpadesStore((state) => state.updateHand);
  const saveDraftBids = useSpadesStore((state) => state.saveDraftBids);
  const { height, width } = useResponsive();
  const scale = useTextScale();
  const [baseline] = useState<SpadesHandForm>(() =>
    editing ? initFromHand(editing) : initFromDraft(game.draftBids),
  );
  const [form, setForm] = useState<SpadesHandForm>(baseline);
  const [saveErrors, setSaveErrors] = useState<string[]>([]);
  const [allowLeave, setAllowLeave] = useState(false);
  const saved = useRef(false);

  const dirty = !sameForm(form, baseline);
  const disablePrevention = usePreventRemove(dirty && !allowLeave, ({ repeat }) => {
    Alert.alert('Discard changes?', 'This hand has not been saved.', [
      { text: 'Keep editing', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => {
          setAllowLeave(true);
          repeat();
        },
      },
    ]);
  });

  const config = getConfig(game.target, game.blindNil);
  const context = { firstDealer: game.firstDealer, config };
  const handNumber = editing?.number ?? game.hands.length + 1;
  const dealer = dealerOf(handNumber, game.firstDealer);
  const priorHands = editing ? game.hands.slice(0, editing.number - 1) : game.hands;
  const previousTotals = computeTotals(priorHands, context);
  const previousBags = computeBags(priorHands, context);
  const preview = previewScores(form, config, previousBags);
  const errors = validateForm(form, config);
  const bidsStarted = form.bids.some((choice) => choice !== null);
  const tricksStarted = form.tricks.some((value) => value !== null);
  const formReady = canScore(form) && preview !== null;
  const twoColumns = Math.min(width, height) >= MEDIUM_MIN_WIDTH;

  const update = (next: SpadesHandForm) => {
    setForm(next);
    setSaveErrors([]);
  };

  const leave = () => {
    setAllowLeave(true);
    disablePrevention();
    leaveScreen();
  };

  const confirmCancel = () => {
    if (!dirty) {
      leave();
      return;
    }
    Alert.alert('Discard changes?', 'This hand has not been saved.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: leave },
    ]);
  };

  const saveBids = () => {
    if (editing || !canSaveBids(form) || saved.current) return;
    const result = saveDraftBids(form.bids);
    if (!result.ok) {
      setSaveErrors(result.errors);
      haptics.warning();
      return;
    }
    saved.current = true;
    leave();
  };

  const score = () => {
    if (!formReady || saved.current) return;
    const input = toHandInput(form);
    if (!input) return;

    const run = () => {
      const result: ActionResult = editing ? updateHand(editing.id, input) : addHand(input);
      if (!result.ok) {
        setSaveErrors(result.errors);
        haptics.warning();
        return;
      }
      saved.current = true;
      haptics.success();
      leave();
    };

    if (editing && editing.number < game.hands.length) {
      Alert.alert(
        `Save changes to hand ${editing.number}?`,
        'Later hands are recalculated. Hands after a newly deciding hand will be removed.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Score hand', onPress: run },
        ],
      );
    } else {
      run();
    }
  };

  return (
    <ScreenContainer style={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={confirmCancel}
          accessibilityRole="button"
          accessibilityLabel="Cancel"
          hitSlop={8}
          style={styles.iconButton}
        >
          <Ionicons name="close" size={26} color={colors.textPrimary} />
        </Pressable>
        <View style={styles.headerText}>
          <Text
            numberOfLines={1}
            style={[styles.title, { fontSize: scale(typography.heading.fontSize) }]}
          >
            {editing ? `Edit hand ${handNumber}` : `Enter hand ${handNumber}`}
          </Text>
          <Text
            numberOfLines={2}
            style={[styles.subtitle, { fontSize: scale(typography.caption.fontSize) }]}
          >
            Dealer: {game.players[dealer]} · Partners scored together
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View
          testID="spades-team-entry-layout"
          style={[styles.teams, twoColumns && styles.teamsWide]}
        >
          {([0, 1] as const).map((team) => (
            <TeamEntryGroup
              key={team}
              team={team}
              game={game}
              form={form}
              dealer={dealer}
              errors={errors}
              showBidErrors={bidsStarted}
              showTrickErrors={tricksStarted}
              style={twoColumns ? styles.teamWide : undefined}
              onBid={(player, choice) => update(setBid(form, player, choice))}
              onTricks={(player, value) => update(setTricks(form, player, value))}
            />
          ))}
        </View>

        {tricksStarted && errors.form ? (
          <Text style={styles.formError} accessibilityRole="alert">
            {errors.form}
          </Text>
        ) : null}

        <HandPreviewSummary
          players={game.players}
          preview={preview}
          previousTotals={previousTotals}
          saveErrors={saveErrors}
        />
      </ScrollView>

      <View style={styles.actionBar}>
        <Button label="Cancel" variant="secondary" onPress={confirmCancel} style={styles.cancel} />
        {!editing ? (
          <Button
            label="Save bids"
            variant="secondary"
            onPress={saveBids}
            disabled={!canSaveBids(form)}
            style={styles.action}
          />
        ) : null}
        <Button label="Score hand" onPress={score} disabled={!formReady} style={styles.action} />
      </View>
    </ScreenContainer>
  );
}

interface TeamEntryGroupProps {
  team: TeamIndex;
  game: SpadesGame;
  form: SpadesHandForm;
  dealer: PlayerIndex;
  errors: ReturnType<typeof validateForm>;
  showBidErrors: boolean;
  showTrickErrors: boolean;
  style?: StyleProp<ViewStyle>;
  onBid: (player: PlayerIndex, choice: Parameters<typeof setBid>[2]) => void;
  onTricks: (player: PlayerIndex, value: number) => void;
}

function TeamEntryGroup({
  team,
  game,
  form,
  dealer,
  errors,
  showBidErrors,
  showTrickErrors,
  style,
  onBid,
  onTricks,
}: TeamEntryGroupProps) {
  const { styles } = useTheme(baseStyles);
  return (
    <View style={[styles.teamGroup, style]}>
      <View style={styles.teamHeading}>
        <Text style={styles.teamLabel} maxFontSizeMultiplier={1.3}>
          TEAM {team === 0 ? 'A' : 'B'}
        </Text>
        <Text style={styles.teamNames} maxFontSizeMultiplier={1.3}>
          {teamPlayers(team)
            .map((player) => game.players[player])
            .join(' & ')}
        </Text>
      </View>
      {teamPlayers(team).map((player) => (
        <PlayerHandCard
          key={player}
          player={player}
          name={game.players[player]}
          team={teamOf(player)}
          dealer={dealer === player}
          bid={form.bids[player]}
          tricks={form.tricks[player]}
          suggested={form.suggested === player}
          blindNilEnabled={game.blindNil}
          bidError={showBidErrors ? errors.bids[player] : null}
          tricksError={showTrickErrors ? errors.tricks[player] : null}
          onBidChange={(choice) => onBid(player, choice)}
          onTricksChange={(value) => onTricks(player, value)}
        />
      ))}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  container: { gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  iconButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  headerText: { flex: 1, minWidth: 0, gap: spacing.xxs },
  title: { fontWeight: typography.heading.fontWeight, color: baseColors.textPrimary },
  subtitle: { color: baseColors.textSecondary },
  scroll: { flex: 1 },
  content: { gap: spacing.md, paddingBottom: spacing.md },
  teams: { gap: spacing.md },
  teamsWide: { flexDirection: 'row', alignItems: 'flex-start' },
  teamWide: { flex: 1, minWidth: 0 },
  teamGroup: {
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: baseColors.borderStrong,
    backgroundColor: baseColors.feltDark,
  },
  teamHeading: { gap: spacing.xxs, paddingHorizontal: spacing.xs },
  teamLabel: { ...typography.label, color: baseColors.gold },
  teamNames: { ...typography.bodyStrong, color: baseColors.textPrimary },
  formError: { ...typography.bodyStrong, color: baseColors.danger },
  actionBar: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: baseColors.border,
  },
  cancel: { flex: 0.8, paddingHorizontal: spacing.sm },
  action: { flex: 1, paddingHorizontal: spacing.sm },
});
