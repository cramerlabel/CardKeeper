import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { BidKind } from '@/games/spades/engine';
import { colors as baseColors, radius, spacing, typography, useTheme } from '@/theme';
import { haptics } from '@/utils/haptics';

import type { BidChoice } from './handEntry';

interface BidPickerProps {
  name: string;
  value: BidChoice | null;
  blindNilEnabled: boolean;
  onChange: (choice: BidChoice) => void;
  error?: string | null;
}

const numericChoices = Array.from({ length: 13 }, (_, index) => ({
  kind: 'bid' as const,
  bid: index + 1,
}));

export function BidPicker({ name, value, blindNilEnabled, onChange, error }: BidPickerProps) {
  const { styles } = useTheme(baseStyles);
  const specialChoices: BidChoice[] = [{ kind: 'nil', bid: 0 }];
  if (blindNilEnabled) specialChoices.push({ kind: 'blindNil', bid: 0 });

  return (
    <View style={styles.root}>
      <View
        style={styles.specialRow}
        accessibilityRole="radiogroup"
        accessibilityLabel={`${name} bid`}
      >
        {specialChoices.map((choice) => (
          <BidChip
            key={choice.kind}
            name={name}
            choice={choice}
            selected={sameChoice(value, choice)}
            onPress={onChange}
          />
        ))}
      </View>
      {[numericChoices.slice(0, 7), numericChoices.slice(7)].map((row, index) => (
        <ScrollView
          key={index}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.numberRow}
          accessibilityRole="radiogroup"
          accessibilityLabel={`${name} numeric bid row ${index + 1}`}
        >
          {row.map((choice) => (
            <BidChip
              key={choice.bid}
              name={name}
              choice={choice}
              selected={sameChoice(value, choice)}
              onPress={onChange}
            />
          ))}
        </ScrollView>
      ))}
      {error ? (
        <Text style={styles.error} accessibilityRole="alert" maxFontSizeMultiplier={1.3}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

function sameChoice(left: BidChoice | null, right: BidChoice): boolean {
  return left?.kind === right.kind && left.bid === right.bid;
}

function bidLabel(kind: BidKind, bid: number): string {
  if (kind === 'nil') return 'Nil';
  if (kind === 'blindNil') return 'Blind Nil';
  return String(bid);
}

interface BidChipProps {
  name: string;
  choice: BidChoice;
  selected: boolean;
  onPress: (choice: BidChoice) => void;
}

function BidChip({ name, choice, selected, onPress }: BidChipProps) {
  const { styles } = useTheme(baseStyles);
  const label = bidLabel(choice.kind, choice.bid);
  return (
    <Pressable
      onPress={() => {
        haptics.selection();
        onPress(choice);
      }}
      accessibilityRole="radio"
      accessibilityLabel={`${name} bid ${label}`}
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        choice.kind !== 'bid' && styles.specialChip,
        selected && styles.selected,
        pressed && styles.pressed,
      ]}
    >
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        maxFontSizeMultiplier={1.2}
        style={[styles.chipText, selected && styles.selectedText]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const baseStyles = StyleSheet.create({
  root: { gap: spacing.xs },
  specialRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  numberRow: { flexDirection: 'row', gap: spacing.xs, paddingRight: spacing.xs },
  chip: {
    minWidth: 48,
    minHeight: 48,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: baseColors.borderStrong,
    backgroundColor: baseColors.feltDark,
  },
  specialChip: { minWidth: 96 },
  selected: { borderColor: baseColors.gold, backgroundColor: baseColors.gold },
  pressed: { opacity: 0.8 },
  chipText: { ...typography.bodyStrong, color: baseColors.textPrimary },
  selectedText: { color: baseColors.textOnAccent },
  error: { ...typography.caption, color: baseColors.danger },
});
