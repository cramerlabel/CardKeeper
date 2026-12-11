import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  StyleSheet,
  Text,
  View,
  type TextInputInstance,
} from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ScreenContainer } from '@/components/ScreenContainer';
import { SegmentedControl } from '@/components/SegmentedControl';
import { openRules } from '@/features/rules/openRules';
import { DealerChips } from '@/features/setup/DealerChips';
import { NameField } from '@/features/setup/NameField';
import {
  SPADES_NAMES_STORAGE_KEY,
  defaultName,
  loadLastNameList,
  saveLastNameList,
  validateNameList,
} from '@/features/setup/playerNames';
import { buildSetup, type FirstDealerChoice } from '@/features/setup/spadesSetup';
import {
  PLAYER_COUNT,
  TARGET_OPTIONS,
  teamPlayers,
  type PlayerIndex,
  type SpadesTarget,
  type TeamIndex,
} from '@/games/spades/engine';
import { selectHasSavedGame, useSpadesHydrated, useSpadesStore } from '@/games/spades/store';
import { MEDIUM_MIN_WIDTH, useResponsive } from '@/hooks/useResponsive';
import { colors as baseColors, spacing, typography, useTheme } from '@/theme';

const TARGET_SEGMENTS = TARGET_OPTIONS.map((option) => ({
  value: option.value,
  label: String(option.value),
}));

const BLIND_NIL_OPTIONS = [
  { value: 'on', label: 'On' },
  { value: 'off', label: 'Off' },
] as const;

type BlindNilChoice = (typeof BLIND_NIL_OPTIONS)[number]['value'];

const TEAM_INDEXES = [0, 1] as const satisfies readonly TeamIndex[];

export default function SpadesSetupScreen() {
  const { styles } = useTheme(baseStyles);
  const hydrated = useSpadesHydrated();
  const startGame = useSpadesStore((state) => state.startGame);
  const recentPlayers = useSpadesStore((state) => state.history[0]?.players ?? null);
  const { width } = useResponsive();
  const teamCardsSideBySide = width >= MEDIUM_MIN_WIDTH;

  const prefilled = recentPlayers !== null;
  const [rawNames, setRawNames] = useState<string[]>(() =>
    recentPlayers ? [...recentPlayers] : Array<string>(PLAYER_COUNT).fill(''),
  );
  const [target, setTarget] = useState<SpadesTarget>(500);
  const [blindNil, setBlindNil] = useState<BlindNilChoice>('on');
  const [dealer, setDealer] = useState<FirstDealerChoice>('random');
  const inputRefs = useRef<(TextInputInstance | null)[]>([]);
  const edited = useRef(false);

  useEffect(() => {
    let active = true;
    if (prefilled) return () => undefined;
    void loadLastNameList(AsyncStorage, SPADES_NAMES_STORAGE_KEY, PLAYER_COUNT).then((saved) => {
      if (!active || !saved || edited.current) return;
      setRawNames(Array.from({ length: PLAYER_COUNT }, (_, index) => saved[index] ?? ''));
    });
    return () => {
      active = false;
    };
  }, [prefilled]);

  const { valid, errors, names: effectiveNames } = validateNameList(rawNames);
  const selectedTarget = TARGET_OPTIONS.find((option) => option.value === target);

  const begin = () => {
    const setup = buildSetup({
      names: rawNames,
      target,
      blindNil: blindNil === 'on',
      dealer,
    });
    if (!setup.valid) return;

    const result = startGame({
      names: setup.names,
      target: setup.target,
      blindNil: setup.blindNil,
      firstDealer: setup.firstDealer,
    });
    if (!result.ok) {
      Alert.alert('Couldn’t start game', result.errors.join('\n'));
      return;
    }

    void saveLastNameList(
      rawNames.map((name) => name.trim()),
      AsyncStorage,
      SPADES_NAMES_STORAGE_KEY,
    );
    router.replace('/spades/scoreboard' as never);
  };

  const submit = () => {
    if (!valid || !hydrated) return;
    if (selectHasSavedGame(useSpadesStore.getState())) {
      Alert.alert(
        'Start a new game?',
        'This replaces the saved Spades game. This can’t be undone.',
        [
          { text: 'Keep saved game', style: 'cancel' },
          { text: 'Start new game', style: 'destructive', onPress: begin },
        ],
      );
      return;
    }
    begin();
  };

  const changeName = (index: number) => (text: string) => {
    edited.current = true;
    setRawNames((current) => current.map((name, i) => (i === index ? text : name)));
  };

  const changeTarget = (value: SpadesTarget) => {
    edited.current = true;
    setTarget(value);
  };

  const changeBlindNil = (value: BlindNilChoice) => {
    edited.current = true;
    setBlindNil(value);
  };

  const changeDealer = (value: FirstDealerChoice) => {
    edited.current = true;
    setDealer(value);
  };

  const renderNameField = (index: PlayerIndex) => {
    const last = index === PLAYER_COUNT - 1;
    const team = index % 2 === 0 ? 'A' : 'B';
    return (
      <NameField
        key={index}
        label={`Player ${index + 1} · Team ${team}`}
        value={rawNames[index] ?? ''}
        placeholder={defaultName(index)}
        error={errors[index]}
        inputRef={(input) => {
          inputRefs.current[index] = input;
        }}
        onChangeText={changeName(index)}
        returnKeyType={last ? 'done' : 'next'}
        onSubmitEditing={last ? submit : () => inputRefs.current[index + 1]?.focus()}
      />
    );
  };

  return (
    <KeyboardAvoidingView style={styles.avoider} behavior="padding">
      <ScreenContainer scroll style={styles.container}>
        <Text style={styles.title} accessibilityRole="header">
          New Spades game
        </Text>

        {teamCardsSideBySide ? (
          <View style={styles.teamRow}>
            {TEAM_INDEXES.map((team) => (
              <Card
                key={team}
                accessibilityLabel={`Team ${team === 0 ? 'A' : 'B'} players`}
                style={styles.teamCard}
              >
                <Text style={styles.teamLabel}>{`Team ${team === 0 ? 'A' : 'B'}`}</Text>
                <Text style={styles.caption}>Partners sit across from each other</Text>
                {teamPlayers(team).map(renderNameField)}
              </Card>
            ))}
          </View>
        ) : (
          <Card style={styles.card}>
            <Text style={styles.sectionLabel}>Players</Text>
            <Text style={styles.caption}>Partners sit across from each other</Text>
            {rawNames.map((_, index) => renderNameField(index as PlayerIndex))}
          </Card>
        )}

        <Card style={styles.card}>
          <Text style={styles.sectionLabel}>Target</Text>
          <SegmentedControl
            options={TARGET_SEGMENTS}
            value={target}
            onChange={changeTarget}
            accessibilityLabel="Target score"
          />
          <Text style={styles.caption}>{`${selectedTarget?.floorCaption ?? 'Floor'} points`}</Text>

          <Text style={styles.sectionLabel}>Blind Nil</Text>
          <SegmentedControl
            options={BLIND_NIL_OPTIONS}
            value={blindNil}
            onChange={changeBlindNil}
            accessibilityLabel="Blind Nil"
          />
          <Text style={styles.caption}>Blind Nil scores ±200 when made or failed.</Text>

          <Text style={styles.sectionLabel}>First dealer</Text>
          <DealerChips players={effectiveNames} value={dealer} onChange={changeDealer} />
        </Card>

        <View style={styles.actions}>
          <Button label="Start game" onPress={submit} disabled={!valid || !hydrated} />
          <View style={styles.secondaryActions}>
            <Button
              label="How to play"
              variant="secondary"
              style={styles.secondaryButton}
              onPress={() => openRules('spades')}
            />
            <Button
              label="Back"
              variant="secondary"
              style={styles.secondaryButton}
              onPress={() => router.back()}
            />
          </View>
        </View>
      </ScreenContainer>
    </KeyboardAvoidingView>
  );
}

const baseStyles = StyleSheet.create({
  avoider: { flex: 1, backgroundColor: baseColors.felt },
  container: { justifyContent: 'center', gap: spacing.lg },
  title: { ...typography.title, color: baseColors.textPrimary },
  teamRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg },
  teamCard: { flex: 1, gap: spacing.md },
  teamLabel: { ...typography.heading, color: baseColors.textPrimary },
  card: { gap: spacing.md },
  sectionLabel: {
    ...typography.label,
    color: baseColors.textSecondary,
    textTransform: 'uppercase',
  },
  caption: { ...typography.caption, color: baseColors.textSecondary },
  actions: { gap: spacing.md },
  secondaryActions: { flexDirection: 'row', gap: spacing.md },
  secondaryButton: { flex: 1 },
});
