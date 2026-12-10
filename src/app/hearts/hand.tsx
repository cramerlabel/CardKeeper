import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { ScreenContainer } from '@/components/ScreenContainer';
import { HandPreviewSummary } from '@/features/heartsHandEntry/HandPreviewSummary';
import { HeartsStepper } from '@/features/heartsHandEntry/HeartsStepper';
import { MoonShortcut } from '@/features/heartsHandEntry/MoonShortcut';
import { QueenPicker } from '@/features/heartsHandEntry/QueenPicker';
import {
  canScore,
  heartsRemaining,
  initEmpty,
  initFromHand,
  previewScores,
  setHearts,
  setQueen,
  shootMoon,
  toHandInput,
  validateForm,
  type HeartsHandForm,
} from '@/features/heartsHandEntry/handEntry';
import { useTextScale } from '@/features/scoreboard/useTextScale';
import {
  PASS_LABELS,
  computeTotals,
  dealerOf,
  getConfig,
  passDirectionOf,
  type HandRecord,
  type PlayerIndex,
} from '@/games/hearts/engine';
import {
  useHeartsHydrated,
  useHeartsStore,
  type ActionResult,
  type HeartsGame,
} from '@/games/hearts/store';
import { MEDIUM_MIN_WIDTH, useResponsive } from '@/hooks/useResponsive';
import { colors as baseColors, spacing, typography, useTheme } from '@/theme';
import { haptics } from '@/utils/haptics';

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

function leaveScreen() {
  if (router.canGoBack()) router.back();
  else router.replace('/hearts/setup' as never);
}

function sameForm(left: HeartsHandForm, right: HeartsHandForm): boolean {
  return (
    left.queen === right.queen &&
    left.hearts.every((value, player) => value === right.hearts[player])
  );
}

/** Add a Hearts hand, or edit one when `handId` identifies an existing record. */
export default function HeartsHandScreen() {
  const hydrated = useHeartsHydrated();
  const { handId } = useLocalSearchParams<{ handId?: string | string[] }>();
  if (!hydrated) return <ScreenContainer>{null}</ScreenContainer>;
  return <HeartsHandEntry handId={first(handId)} />;
}

function HeartsHandEntry({ handId }: { handId?: string }) {
  const [snapshot] = useState(() => {
    const game = useHeartsStore.getState().currentGame;
    return {
      game,
      editing: game?.hands.find((hand) => hand.id === handId) ?? null,
    };
  });
  const { game, editing } = snapshot;

  if (!game) return <Redirect href="/hearts/setup" />;
  if (handId && !editing) return <Redirect href="/hearts/setup" />;
  if (!editing && game.status === 'finished') return <Redirect href="/hearts/setup" />;
  return <HeartsHandFormScreen game={game} editing={editing} />;
}

function HeartsHandFormScreen({ game, editing }: { game: HeartsGame; editing: HandRecord | null }) {
  const { colors, styles } = useTheme(baseStyles);
  const addHand = useHeartsStore((state) => state.addHand);
  const updateHand = useHeartsStore((state) => state.updateHand);
  const { isLandscape, width } = useResponsive();
  const scale = useTextScale();
  const [baseline] = useState<HeartsHandForm>(() =>
    editing ? initFromHand(editing) : initEmpty(),
  );
  const [form, setForm] = useState<HeartsHandForm>(baseline);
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

  const config = getConfig(game.target, game.moonRule);
  const handNumber = editing?.number ?? game.hands.length + 1;
  const dealer = dealerOf(handNumber, game.firstDealer);
  const direction = passDirectionOf(handNumber);
  const priorHands = editing ? game.hands.slice(0, editing.number - 1) : game.hands;
  const previousTotals = computeTotals(priorHands, { firstDealer: game.firstDealer, config });
  const preview = previewScores(form, config, previousTotals);
  const errors = validateForm(form, config);
  const enteredHearts = form.hearts.filter((value) => value !== null).length;
  const remaining = heartsRemaining(form);
  const completeHearts = enteredHearts === 4;
  const formReady = canScore(form) && preview !== null;
  const twoColumns = isLandscape || width >= MEDIUM_MIN_WIDTH;

  const update = (next: HeartsHandForm) => {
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

  const save = () => {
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
          { text: 'Save hand', onPress: run },
        ],
      );
    } else {
      run();
    }
  };

  const remainingLabel =
    remaining < 0
      ? `${Math.abs(remaining)} ${Math.abs(remaining) === 1 ? 'heart' : 'hearts'} over`
      : `${remaining} ${remaining === 1 ? 'heart' : 'hearts'} remaining`;
  const formMessage = remaining < 0 || completeHearts ? errors.form : null;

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
            {editing ? `Edit hand ${handNumber}` : 'Enter hand'}
          </Text>
          <Text
            numberOfLines={2}
            style={[styles.subtitle, { fontSize: scale(typography.caption.fontSize) }]}
          >
            Hand {handNumber} · {PASS_LABELS[direction]} · Dealer: {game.players[dealer]}
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.sectionHeading}>
          <Text style={styles.sectionLabel}>Hearts taken</Text>
          <Text style={[styles.remaining, remaining < 0 && styles.remainingError]}>
            {remainingLabel}
          </Text>
        </View>
        <View style={[styles.steppers, twoColumns && styles.steppersWide]}>
          {game.players.map((name, index) => {
            const player = index as PlayerIndex;
            return (
              <HeartsStepper
                key={player}
                name={name}
                value={form.hearts[player]}
                dealer={dealer === player}
                suggested={form.suggested === player}
                error={enteredHearts > 0 ? errors.hearts[player] : null}
                onChange={(value) => update(setHearts(form, player, value))}
                style={twoColumns ? styles.stepperWide : undefined}
              />
            );
          })}
        </View>
        {formMessage ? (
          <Text style={styles.formError} accessibilityRole="alert">
            {formMessage}
          </Text>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Queen of spades</Text>
          <QueenPicker
            players={game.players}
            value={form.queen}
            columns={twoColumns ? 4 : 2}
            onChange={(queen) => update(setQueen(form, queen))}
            error={completeHearts ? errors.queen : null}
          />
        </View>

        <MoonShortcut
          players={game.players}
          activePlayer={preview?.isMoon ? preview.shooter : null}
          onSelect={(player) => update(shootMoon(player))}
        />

        <HandPreviewSummary
          players={game.players}
          preview={preview}
          moonRule={game.moonRule}
          saveErrors={saveErrors}
        />
      </ScrollView>

      <View style={styles.actionBar}>
        <Button label="Cancel" variant="secondary" onPress={confirmCancel} style={styles.action} />
        <Button label="Save hand" onPress={save} disabled={!formReady} style={styles.action} />
      </View>
    </ScreenContainer>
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
  section: { gap: spacing.sm },
  sectionHeading: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  sectionLabel: {
    ...typography.label,
    flex: 1,
    color: baseColors.textSecondary,
    textTransform: 'uppercase',
  },
  remaining: { ...typography.caption, color: baseColors.gold, fontWeight: '700' },
  remainingError: { color: baseColors.danger },
  steppers: { gap: spacing.sm },
  steppersWide: { flexDirection: 'row', flexWrap: 'wrap' },
  stepperWide: { width: '49%' },
  formError: { ...typography.bodyStrong, color: baseColors.danger },
  actionBar: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: baseColors.border,
  },
  action: { flex: 1, paddingHorizontal: spacing.sm },
});
