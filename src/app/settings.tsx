import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { Card } from '@/components/Card';
import { ScreenContainer } from '@/components/ScreenContainer';
import { useSettingsStore } from '@/settings';
import {
  COLOR_SCHEMES,
  colorPalettes,
  colors as baseColors,
  radius,
  spacing,
  typography,
  useTheme,
  type ColorScheme,
} from '@/theme';
import { haptics } from '@/utils/haptics';

export default function SettingsScreen() {
  const { colors, styles } = useTheme(baseStyles);
  const colorScheme = useSettingsStore((settings) => settings.colorScheme);
  const setColorScheme = useSettingsStore((settings) => settings.setColorScheme);
  const hapticsEnabled = useSettingsStore((settings) => settings.hapticsEnabled);
  const setHapticsEnabled = useSettingsStore((settings) => settings.setHapticsEnabled);

  const chooseScheme = (scheme: ColorScheme) => {
    setColorScheme(scheme);
    haptics.tap();
  };

  const toggleHaptics = (enabled: boolean) => {
    setHapticsEnabled(enabled);
    if (enabled) haptics.tap();
  };

  return (
    <ScreenContainer>
      <View style={styles.header} accessibilityRole="header">
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.iconButton}
          hitSlop={4}
        >
          <Ionicons name="chevron-back" size={26} color={colors.textPrimary} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.title}>Settings</Text>
          <Text style={styles.subtitle}>Make Card Keeper feel at home.</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <Text style={styles.sectionLabel} accessibilityRole="header">
            COLOR SCHEME
          </Text>
          <Card style={styles.card}>
            <View
              style={styles.schemeList}
              accessibilityRole="radiogroup"
              accessibilityLabel="Color scheme"
            >
              {COLOR_SCHEMES.map((scheme) => {
                const selected = colorScheme === scheme.id;
                const preview = colorPalettes[scheme.id];
                return (
                  <Pressable
                    key={scheme.id}
                    accessibilityRole="radio"
                    accessibilityLabel={scheme.label}
                    accessibilityState={{ selected }}
                    onPress={() => chooseScheme(scheme.id)}
                    style={({ pressed }) => [
                      styles.schemeOption,
                      selected && styles.schemeSelected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.preview} importantForAccessibility="no-hide-descendants">
                      <View style={[styles.previewColor, { backgroundColor: preview.feltDark }]} />
                      <View
                        style={[styles.previewColor, { backgroundColor: preview.surfaceRaised }]}
                      />
                      <View style={[styles.previewColor, { backgroundColor: preview.gold }]} />
                    </View>
                    <View style={styles.optionText}>
                      <Text style={styles.optionLabel}>{scheme.label}</Text>
                      <Text style={styles.optionDescription}>{scheme.description}</Text>
                    </View>
                    <Ionicons
                      name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                      size={24}
                      color={selected ? colors.gold : colors.textSecondary}
                    />
                  </Pressable>
                );
              })}
            </View>
          </Card>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel} accessibilityRole="header">
            FEEDBACK
          </Text>
          <Card>
            <View style={styles.settingRow}>
              <View style={styles.settingText}>
                <Text style={styles.optionLabel}>Haptic feedback</Text>
                <Text style={styles.optionDescription}>
                  Vibrate for buttons and score confirmations.
                </Text>
              </View>
              <Switch
                value={hapticsEnabled}
                onValueChange={toggleHaptics}
                accessibilityRole="switch"
                accessibilityLabel="Haptic feedback"
                trackColor={{ false: colors.border, true: colors.goldDark }}
                thumbColor={hapticsEnabled ? colors.gold : colors.textSecondary}
                ios_backgroundColor={colors.border}
              />
            </View>
          </Card>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const baseStyles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  iconButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: { flex: 1, minWidth: 0 },
  title: { ...typography.title, color: baseColors.textPrimary },
  subtitle: { ...typography.body, color: baseColors.textSecondary },
  scroll: { flex: 1, width: '100%' },
  content: { gap: spacing.xl, paddingBottom: spacing.xl },
  section: { gap: spacing.md },
  sectionLabel: { ...typography.label, color: baseColors.gold },
  card: { padding: spacing.xs },
  schemeList: { gap: spacing.xs },
  schemeOption: {
    minHeight: 80,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 2,
    borderColor: 'transparent',
    borderRadius: radius.md,
  },
  schemeSelected: { borderColor: baseColors.gold, backgroundColor: baseColors.surfaceRaised },
  pressed: { opacity: 0.75 },
  preview: {
    width: 58,
    height: 48,
    flexDirection: 'row',
    overflow: 'hidden',
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: baseColors.borderStrong,
  },
  previewColor: { flex: 1 },
  optionText: { flex: 1, minWidth: 0 },
  optionLabel: { ...typography.bodyStrong, color: baseColors.textPrimary },
  optionDescription: { ...typography.caption, color: baseColors.textSecondary, marginTop: 2 },
  settingRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  settingText: { flex: 1, minWidth: 0 },
});
