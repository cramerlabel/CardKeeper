import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { ContinueGameCard } from '@/features/home/ContinueGameCard';
import { GameGrid } from '@/features/home/GameGrid';
import { buildSavedGames, type SavedGameId } from '@/features/home/savedGames';
import {
  selectHasSavedGame as selectHasSavedCribbage,
  selectTotals as selectCribbageTotals,
  useCribbageHydrated,
  useCribbageStore,
} from '@/games/cribbage/store';
import {
  selectHasSavedGame as selectHasSavedHearts,
  selectTotals as selectHeartsTotals,
  useHeartsHydrated,
  useHeartsStore,
} from '@/games/hearts/store';
import {
  selectHasSavedGame as selectHasSavedSpades,
  selectTotals as selectSpadesTotals,
  useSpadesHydrated,
  useSpadesStore,
} from '@/games/spades/store';
import {
  selectHasSavedGame as selectHasSavedGin,
  selectTotals as selectGinTotals,
  useGinHydrated,
  useGinStore,
} from '@/games/ginRummy/store';
import { games } from '@/games/registry';
import type { GameDefinition } from '@/games/types';
import { openRules } from '@/features/rules/openRules';
import { useResponsive } from '@/hooks/useResponsive';
import { colors as baseColors, radius, spacing, typography, useTheme } from '@/theme';

const heartsAvailable = games.find((game) => game.id === 'hearts')?.available === true;
const spadesAvailable = games.find((game) => game.id === 'spades')?.available === true;

export default function HomeScreen() {
  const { colors, styles } = useTheme(baseStyles);
  const { scale, width, height } = useResponsive();
  // Size the title from the short side so landscape phones don't get a huge heading.
  const titleSize = Math.min(
    scale(typography.display.fontSize),
    (Math.min(width, height) / 360) * 44,
  );
  const ginHydrated = useGinHydrated();
  const ginSaved = useGinStore(selectHasSavedGin);
  const ginGame = useGinStore((s) => s.currentGame);
  const ginTotals = useGinStore(selectGinTotals);
  const cribbageHydrated = useCribbageHydrated();
  const cribbageSaved = useCribbageStore(selectHasSavedCribbage);
  const cribbageGame = useCribbageStore((s) => s.currentGame);
  const cribbageTotals = useCribbageStore(selectCribbageTotals);
  const heartsHydrated = useHeartsHydrated();
  const heartsSaved = useHeartsStore(selectHasSavedHearts);
  const heartsGame = useHeartsStore((s) => s.currentGame);
  const heartsTotals = useHeartsStore(selectHeartsTotals);
  const spadesHydrated = useSpadesHydrated();
  const spadesSaved = useSpadesStore(selectHasSavedSpades);
  const spadesGame = useSpadesStore((s) => s.currentGame);
  const spadesTotals = useSpadesStore(selectSpadesTotals);

  const savedGames = useMemo(
    () =>
      buildSavedGames({
        ginRummy:
          ginHydrated && ginSaved && ginGame
            ? { players: ginGame.players, totals: ginTotals, handCount: ginGame.hands.length }
            : null,
        cribbage:
          cribbageHydrated && cribbageSaved && cribbageGame
            ? { players: cribbageGame.players, totals: cribbageTotals, deal: cribbageGame.deal }
            : null,
        hearts:
          heartsAvailable && heartsHydrated && heartsSaved && heartsGame
            ? {
                players: heartsGame.players,
                totals: heartsTotals,
                handCount: heartsGame.hands.length,
              }
            : null,
        spades:
          spadesAvailable && spadesHydrated && spadesSaved && spadesGame
            ? {
                players: spadesGame.players,
                totals: spadesTotals,
                handCount: spadesGame.hands.length,
              }
            : null,
      }),
    [
      ginHydrated,
      ginSaved,
      ginGame,
      ginTotals,
      cribbageHydrated,
      cribbageSaved,
      cribbageGame,
      cribbageTotals,
      heartsHydrated,
      heartsSaved,
      heartsGame,
      heartsTotals,
      spadesHydrated,
      spadesSaved,
      spadesGame,
      spadesTotals,
    ],
  );

  const discardActions: Record<SavedGameId, () => void> = {
    ginRummy: () => useGinStore.getState().abandonGame(),
    cribbage: () => useCribbageStore.getState().abandonGame(),
    hearts: () => useHeartsStore.getState().abandonGame(),
    spades: () => useSpadesStore.getState().abandonGame(),
  };
  const openGame = (game: GameDefinition) => {
    if (game.available) router.push(game.route as never);
  };

  return (
    <ScreenContainer scroll>
      <View style={styles.header} accessibilityRole="header">
        <View style={styles.logo}>
          <MaterialCommunityIcons
            name="cards-playing-outline"
            size={scale(32)}
            color={colors.gold}
          />
        </View>
        <View style={styles.headerText}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
            style={[styles.title, { fontSize: titleSize, lineHeight: titleSize * 1.18 }]}
          >
            Card Keeper
          </Text>
          <Text style={styles.subtitle}>Score keeping for your card games</Text>
        </View>
        <Pressable
          onPress={() => router.push('/settings' as never)}
          accessibilityRole="button"
          accessibilityLabel="Settings"
          hitSlop={4}
          style={styles.iconButton}
        >
          <MaterialCommunityIcons name="cog-outline" size={24} color={colors.gold} />
        </Pressable>
      </View>

      {savedGames.map((saved) => (
        <View key={saved.gameId} style={styles.section}>
          <ContinueGameCard
            gameName={saved.gameName}
            players={saved.players}
            totals={saved.totals}
            progressLabel={saved.progressLabel}
            onContinue={() => router.push(saved.continueRoute as never)}
            onDiscard={discardActions[saved.gameId]}
          />
        </View>
      ))}

      <Text style={styles.sectionLabel} accessibilityRole="header">
        CHOOSE A GAME
      </Text>
      <GameGrid games={games} onSelect={openGame} onShowRules={(game) => openRules(game.id)} />
    </ScreenContainer>
  );
}

const baseStyles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.xl,
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: radius.lg,
    backgroundColor: baseColors.feltDark,
    borderWidth: 1.5,
    borderColor: baseColors.goldDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: { flex: 1 },
  iconButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  title: { color: baseColors.cream, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { ...typography.body, color: baseColors.textSecondary },
  section: { marginBottom: spacing.xl },
  sectionLabel: { ...typography.label, color: baseColors.gold, marginBottom: spacing.md },
});
