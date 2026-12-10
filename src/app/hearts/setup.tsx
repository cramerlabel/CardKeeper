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
import { buildSetup, type FirstDealerChoice } from '@/features/setup/heartsSetup';
import { NameField } from '@/features/setup/NameField';
import {
  HEARTS_NAMES_STORAGE_KEY,
  defaultName,
  loadLastNameList,
  saveLastNameList,
  validateNameList,
} from '@/features/setup/playerNames';
import {
  DEFAULT_MOON_RULE,
  DEFAULT_TARGET,
  MOON_RULE_OPTIONS,
  PLAYER_COUNT,
  TARGET_OPTIONS,
  type MoonRule,
  type TargetScore,
} from '@/games/hearts/engine';
import { selectHasSavedGame, useHeartsHydrated, useHeartsStore } from '@/games/hearts/store';
import { MEDIUM_MIN_WIDTH, useResponsive } from '@/hooks/useResponsive';
import { colors as baseColors, spacing, typography, useTheme } from '@/theme';

const TARGET_SEGMENTS = TARGET_OPTIONS.map((option) => ({
  value: option.value,
  label: String(option.value),
}));

export default function HeartsSetupScreen() {
  const { styles } = useTheme(baseStyles);
  const hydrated = useHeartsHydrated();
  const startGame = useHeartsStore((state) => state.startGame);
  const recentPlayers = useHeartsStore((state) => state.history[0]?.players ?? null);
  const { width, isLandscape } = useResponsive();
  const sideBySide = isLandscape || width >= MEDIUM_MIN_WIDTH;

  const prefilled = recentPlayers !== null;
  const [rawNames, setRawNames] = useState<string[]>(() =>
    recentPlayers ? [...recentPlayers] : Array<string>(PLAYER_COUNT).fill(''),
  );
  const [target, setTarget] = useState<TargetScore>(DEFAULT_TARGET);
  const [moonRule, setMoonRule] = useState<MoonRule>(DEFAULT_MOON_RULE);
  const [dealer, setDealer] = useState<FirstDealerChoice>('random');
  const inputRefs = useRef<(TextInputInstance | null)[]>([]);
  const edited = useRef(false);

  useEffect(() => {
    let active = true;
    if (prefilled) return () => undefined;
    void loadLastNameList(AsyncStorage, HEARTS_NAMES_STORAGE_KEY, PLAYER_COUNT).then((saved) => {
      if (!active || !saved || edited.current) return;
      setRawNames(Array.from({ length: PLAYER_COUNT }, (_, index) => saved[index] ?? ''));
    });
    return () => {
      active = false;
    };
  }, [prefilled]);

  const { valid, errors, names: effectiveNames } = validateNameList(rawNames);
  const targetCaption =
    TARGET_OPTIONS.find((option) => option.value === target)?.label.split(' · ')[1] ?? '';
  const moonCaption = MOON_RULE_OPTIONS.find((option) => option.value === moonRule)?.caption ?? '';

  const begin = () => {
    const setup = buildSetup({ names: rawNames, target, moonRule, dealer });
    if (!setup.valid) return;

    const result = startGame({
      names: setup.names,
      target: setup.target,
      moonRule: setup.moonRule,
      firstDealer: setup.firstDealer,
    });
    if (!result.ok) {
      Alert.alert('Couldn’t start game', result.errors.join('\n'));
      return;
    }

    void saveLastNameList(
      rawNames.map((name) => name.trim()),
      AsyncStorage,
      HEARTS_NAMES_STORAGE_KEY,
    );
    router.replace('/hearts/scoreboard' as never);
  };

  const submit = () => {
    if (!valid || !hydrated) return;
    if (selectHasSavedGame(useHeartsStore.getState())) {
      Alert.alert(
        'Start a new game?',
        'This replaces the saved Hearts game. This can’t be undone.',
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

  const changeTarget = (value: TargetScore) => {
    edited.current = true;
    setTarget(value);
  };

  const changeMoonRule = (value: MoonRule) => {
    edited.current = true;
    setMoonRule(value);
  };

  const changeDealer = (value: FirstDealerChoice) => {
    edited.current = true;
    setDealer(value);
  };

  const columnStyle = sideBySide ? styles.column : null;

  return (
    <KeyboardAvoidingView style={styles.avoider} behavior="padding">
      <ScreenContainer scroll style={styles.container}>
        <Text style={styles.title} accessibilityRole="header">
          New Hearts game
        </Text>
        <View style={[styles.sections, sideBySide && styles.sectionsRow]}>
          <Card style={[styles.card, columnStyle]}>
            <Text style={styles.sectionLabel}>Players</Text>
            <Text style={styles.caption}>Enter players in seating order, clockwise</Text>
            {rawNames.map((name, index) => {
              const last = index === rawNames.length - 1;
              return (
                <NameField
                  key={index}
                  label={`Player ${index + 1}`}
                  value={name}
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
            })}
          </Card>
          <Card style={[styles.card, columnStyle]}>
            <Text style={styles.sectionLabel}>Target</Text>
            <SegmentedControl
              options={TARGET_SEGMENTS}
              value={target}
              onChange={changeTarget}
              accessibilityLabel="Target score"
            />
            <Text style={styles.caption}>{targetCaption}</Text>

            <Text style={styles.sectionLabel}>Shoot the moon</Text>
            <SegmentedControl
              options={MOON_RULE_OPTIONS}
              value={moonRule}
              onChange={changeMoonRule}
              accessibilityLabel="Shoot the moon rule"
            />
            <Text style={styles.caption}>{moonCaption}</Text>

            <Text style={styles.sectionLabel}>First dealer</Text>
            <DealerChips players={effectiveNames} value={dealer} onChange={changeDealer} />
          </Card>
        </View>
        <View style={styles.actions}>
          <Button label="Start game" onPress={submit} disabled={!valid || !hydrated} />
          <View style={styles.secondaryActions}>
            <Button
              label="How to play"
              variant="secondary"
              style={styles.secondaryButton}
              onPress={() => openRules('hearts')}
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
  sections: { gap: spacing.lg },
  sectionsRow: { flexDirection: 'row', alignItems: 'flex-start' },
  column: { flex: 1 },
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
