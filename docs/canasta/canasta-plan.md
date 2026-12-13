# Canasta — overview and step index

Status: planned (Steps 1–10 not started).

Read this file first in **every** step session, then the step's own `canasta-step-NN.md`.

## Goal

Add Canasta to Card Keeper (Expo SDK 58 / React Native / Expo Router / Zustand). Like the existing games, this is a **score keeper** rather than a card-play simulator. After each hand, players enter scoring components and Card Keeper calculates the two sides' scores, tracks totals and game statistics, applies the initial-meld rules, and detects the winner.

Canasta supports two Classic variants selected when a game starts:

1. **Four-player partnership Canasta**: four players in two fixed partnerships, 11-card hands, standard one-card draw, one canasta required to go out, target fixed at 5,000.
2. **Two-player Canasta**: every player for themselves, 15-card hands, standard two-card draw and one-card discard, two canastas required to go out, target fixed at 5,000.

## Confirmed product decisions

- The app records completed hands only. It does not simulate dealing, drawing, discarding, melding, the discard pile, turns, or the legality of individual card combinations.
- Both modes use two standard 52-card decks plus four jokers.
- Four-player seating order is clockwise. Partners sit across: side 0 is players 0 and 2; side 1 is players 1 and 3.
- The setup screen selects the variant, unique player names, and a specific/random first dealer. There is no target selector.
- Both modes play to a fixed **5,000**. (8,500 is the Modern American four-player target, not a Classic two-player rule, so it is intentionally not offered.)
- Dealer rotation is derived from the hand number and first dealer; no separate dealer state is stored.
- A hand can be edited by stable id, and the last hand can be undone. All later totals and initial-meld requirements are always recomputed from the hand inputs.
- **Initial-meld rules are advisory.** Card Keeper shows each side's requirement and flags a positive meld below it, but never blocks a save, rejects an edit, or drops a replayed game because of it. Only structural/plausibility errors block. A side that goes out concealed is exempt from the minimum.
- An edit that makes an earlier hand decide the game discards the later hands (as Hearts/Spades do); the hand-entry screen must ask for confirmation before saving such an edit.
- A game ends only after a completed hand when at least one side reaches the target **and the totals are not tied**. If the totals tie, play continues.
- Result metrics include hands played, natural canastas, mixed canastas, red threes, times out, concealed outs, best/worst hand, final totals, winner, and margin.
- The game remains `available: false` until Step 8 has working setup, hand-entry, scoreboard, and persistence flows.

## Classic rules the engine implements

### Targets and variants

| Mode | Players | Scoring sides | Deal/draw note | Canastas needed to go out | Target |
|---|---:|---:|---|---:|---:|
| Four-player partnership | 4 | 2 fixed teams | 11 cards; one card drawn per turn | 1 | 5,000 |
| Two-player individual | 2 | 2 individuals | 15 cards; two cards drawn, one discarded | 2 | 5,000 |

The deal and draw notes are informational rules content. Card Keeper does not simulate them.

### Card values

| Cards | Value |
|---|---:|
| 3–7 | 5 points |
| 8–King | 10 points |
| Ace and deuce | 20 points |
| Joker | 50 points |

The hand-entry screen can offer an optional card-value calculator, but the persisted engine input is the resulting points in melds and cards remaining.

### Initial meld requirement

The requirement is based on a side's cumulative score **before the hand**:

| Score before the hand | Initial meld |
|---:|---:|
| below 0 | 15 |
| 0–1,495 | 50 |
| 1,500–2,995 | 90 |
| 3,000 or more | 120 |

A side may have no meld (`meldedCardPoints = 0`). Red-three and canasta bonuses do not count toward the initial meld. The check is **advisory**: a positive `meldedCardPoints` below the requirement produces an `InitialMeldWarning` (highlighted in hand entry and flagged in history) but the hand is still saved and scored. A side that goes out **concealed** (whole hand melded in one turn, including a canasta) is exempt from the minimum and never warned. Editing an earlier hand recomputes every later hand's pre-hand totals, requirement, and warnings; later hands are never rejected because a requirement changed.

### Bonuses and deductions

- Natural canasta: **+500**
- Mixed canasta: **+300**
- Going out: **+100**
- Concealed out: **200 total** out bonus (not 100 + 200)
- Cards remaining in a player's/side's hand: subtract their entered point value

Going out requires the outgoing side to have recorded at least **one** natural or mixed canasta in four-player mode and **two** in two-player mode (concealed outs included). The app enforces plausible scoring constraints, not card-by-card legality.

Entry semantics: `meldedCardPoints` is the value of **every** card the side has melded, including the cards inside canastas (canasta bonuses are added separately and are not part of it). In four-player mode `cardsRemainingPoints` includes the partner's hand.

### Plausibility limits (hard validation errors)

These are arithmetic impossibilities for two 52-card decks plus four jokers, not rules judgments:

- all point and count fields are finite safe non-negative integers;
- red threes per side 0–4, both sides together at most 4;
- at most 15 canastas per side;
- `meldedCardPoints` of at least 35 per canasta (so any canasta implies a meld);
- `meldedCardPoints + cardsRemainingPoints` at most 1,180 per side and across both sides combined (the total card value of the deck excluding red threes: 36 cards × 5 + 48 × 10 + 16 × 20 + 4 × 50);
- in two-player mode the side that went out has `cardsRemainingPoints = 0` (in four-player mode the partner's cards may remain);
- the out side has the required number of canastas.

### Red threes

Across the two scoring sides there are four red threes:

- Each side records `0–4`; the two counts together cannot exceed 4.
- If the side has melded, each red three scores **+100**.
- If all four red threes are on one melded side, that side scores **800 total**, not 400.
- If the side has not melded (`meldedCardPoints = 0`), each red three scores **−100**, and all four on one unmelded side score **−800 total**.
- Red threes never count toward the initial meld.

### Hand scoring

For each side:

```text
melded card points
+ 500 for each natural canasta
+ 300 for each mixed canasta
+ red-three points
+ regular/concealed going-out bonus, if that side went out
- points of cards remaining in the hand
```

If the stock is exhausted, neither side receives an out bonus. `finish` permits exactly one of:

```text
stock exhausted
side 0 out regularly
side 0 out concealed
side 1 out regularly
side 1 out concealed
```

## Existing patterns to mirror

| Layer | Reference |
|---|---|
| Engine | `src/games/ginRummy/engine/*`, `src/games/hearts/engine/*`, `src/games/spades/engine/*` |
| Store | `src/games/ginRummy/store/*`, `src/games/cribbage/store/*`, `src/games/hearts/store/*`, `src/games/spades/store/*` |
| Screens | `src/app/hearts/*` and `src/app/spades/*` |
| Setup/home features | `src/features/setup/*`, `src/features/home/*` |
| Scoreboard/entry/result UI | `src/features/heartsScoreboard`, `src/features/heartsHandEntry`, `src/features/heartsGameOver`, plus the Spades equivalents |
| Registry/rules | `src/games/registry.ts`, `src/games/rules/*` |
| Root reset/navigation | `src/app/_layout.tsx` |
| Release and QA | `README.md`, `docs/hearts/hearts-step-10.md`, `docs/spades/spades-step-10.md` |

The planning overview and each completed Handoff are contracts. Current code and the latest Handoff take precedence when a step's original assumptions differ.

## Shared contracts

The numbered step that implements a contract is its source of truth. It must record the actual API in its Handoff and patch dependent step files if the API differs from this overview.

### Engine — `@/games/canasta/engine`

```ts
type CanastaMode = 'twoPlayer' | 'fourPlayerTeams';
type TeamIndex = 0 | 1;
type PlayerIndex = 0 | 1 | 2 | 3;
type CardValueCategory = 'threeToSeven' | 'eightToKing' | 'aceOrDeuce' | 'joker';

type HandFinish =
  | { kind: 'stockExhausted' }
  | { kind: 'out'; side: TeamIndex; concealed: boolean };

interface CanastaConfig {
  mode: CanastaMode;
  target: number; // always TARGET_SCORE (5,000)
  canastasToGoOut: 1 | 2; // 1 in fourPlayerTeams, 2 in twoPlayer
  naturalCanastaBonus: number;
  mixedCanastaBonus: number;
  goingOutBonus: number;
  concealedOutBonus: number;
  redThreeBonus: number;
  allRedThreesBonus: number;
}

interface SideHandInput {
  meldedCardPoints: number;
  naturalCanastas: number;
  mixedCanastas: number;
  redThrees: number;
  cardsRemainingPoints: number;
}

interface HandInput {
  sides: readonly [SideHandInput, SideHandInput];
  finish: HandFinish;
}

interface SideHandScore {
  side: TeamIndex;
  meldedCardPoints: number;
  naturalCanastaPoints: number;
  mixedCanastaPoints: number;
  redThreePoints: number;
  outPoints: number;
  cardsRemainingPoints: number;
  points: number;
}

interface HandRecord {
  id: string;
  number: number;
  input: HandInput;
}

interface GameContext {
  firstDealer: PlayerIndex;
  config: CanastaConfig; // the mode lives only in config.mode
}

interface InitialMeldWarning {
  side: TeamIndex;
  required: number;
  melded: number; // the side's meldedCardPoints
  message: string; // stable WARNING_* copy
}

class InvalidHandError extends Error {
  readonly errors: string[]; // thrown by createHandRecord/rebuildHands, like Hearts/Spades
}

// Proposed aggregation shapes; Step 2 records the actual ones.
interface SideHandResult extends SideHandScore {
  totalBefore: number;
  totalAfter: number;
  initialMeldRequired: number;
}
interface HandResult {
  id: string;
  number: number;
  dealer: PlayerIndex;
  input: HandInput;
  sides: readonly [SideHandResult, SideHandResult];
  warnings: readonly InitialMeldWarning[];
}
interface Outcome {
  winner: TeamIndex | null;
}
interface SideStats {
  naturalCanastas: number;
  mixedCanastas: number;
  redThrees: number;
  timesOut: number;
  concealedOuts: number;
  bestHand: number | null;
  worstHand: number | null;
}
interface GameResult {
  winner: TeamIndex | null;
  totals: readonly [number, number];
  margin: number;
  handsPlayed: number;
  stats: readonly [SideStats, SideStats];
}

getConfig(mode): CanastaConfig
getCardValue(category): number
initialMeldRequirement(total): 15 | 50 | 90 | 120
dealerOf(handNumber, firstDealer, mode): PlayerIndex
teamOf(player, mode): TeamIndex
teamPlayers(side, mode): readonly PlayerIndex[]
validateHand(input, context): string[] // structural + plausibility; state-free
initialMeldWarnings(input, context, totalsBefore): InitialMeldWarning[] // advisory only
scoreHand(input, context): readonly [SideHandScore, SideHandScore] // state-free
createHandRecord(id, number, input, context): HandRecord // throws InvalidHandError
rebuildHands(entries: readonly Pick<HandRecord, 'id' | 'input'>[], context): HandRecord[] // throws InvalidHandError
computeHandResults(hands, context): HandResult[]
computeTotals(hands, context): readonly [number, number]
getOutcome(totals, config): Outcome
isGameOver(hands, context): boolean
computeResult(hands, context): GameResult
```

`validateHand` must collect all independent errors rather than fail on the first one. Export stable `ERROR_*` constants or formatter functions for UI copy, and stable `WARNING_*` copy for initial-meld warnings. The engine must be deterministic and have no React, React Native, Expo, storage, or navigation imports.

`validateHand`, `scoreHand`, and `createHandRecord` are state-free (no `totalsBefore`), as in Hearts/Spades, so replay can only fail on structurally corrupt data. Only `initialMeldWarnings` reads pre-hand totals. `rebuildHands` replays in order, renumbers from 1, and drops hands after the deciding hand without validating them; `entries.length - result.length` is the number of discarded hands.

### Store — `@/games/canasta/store`

```ts
type GameStatus = 'inProgress' | 'finished';
type ActionResult = { ok: true } | { ok: false; errors: string[] };

type CanastaGame = {
  id: string;
  startedAt: number;
  hands: HandRecord[];
  status: GameStatus;
} & (
  | { mode: 'twoPlayer'; players: [string, string]; firstDealer: 0 | 1 }
  | { mode: 'fourPlayerTeams'; players: [string, string, string, string]; firstDealer: PlayerIndex }
);

type StartGameOptions =
  | { mode: 'twoPlayer'; names: readonly [string, string]; firstDealer: 0 | 1 }
  | {
      mode: 'fourPlayerTeams';
      names: readonly [string, string, string, string];
      firstDealer: PlayerIndex;
    };

actions:
  startGame(options: StartGameOptions)
  addHand(input)
  updateHand(id, input)
  undoLastHand()
  finishGame()
  abandonGame()
  clear()

selectors:
  useCanastaStore
  useCanastaHydrated
  selectContext
  selectHandResults
  selectTotals
  selectDealer
  selectHandNumber
  selectInitialMeldRequirements
  selectResult
  selectIsGameOver
  selectHasSavedGame
```

Persistence uses `card-keeper/canasta`, begins at storage version 1, sanitizes and replays persisted hands, and caps finished history at 20 newest-first. Every write-capable action returns the existing `ActionResult` shape; `abandonGame` and `clear` return `void`.

Selectors that derive arrays or objects must return stable references. Reuse the WeakMap/cache patterns used by Hearts and Spades; never allocate a new array/object inside a Zustand selector.

### Routes

```text
/canasta/setup
/canasta/scoreboard
/canasta/hand
/canasta/hand?handId=<id>
/canasta/game-over
/rules/canasta
```

Route files live only in `src/app/canasta/`. Screen tests live under `src/features/<feature>/` and import route modules. Typed routes are not globally enabled, so routes that do not yet exist use the documented `as never` navigation pattern.

## Step index

Each numbered step is intended for one separate chat session. Run in order and do not start the next step in the same session.

| # | File | Builds | Depends on |
|---|---|---|---|
| 1 | [canasta-step-01.md](./canasta-step-01.md) | types, config, mode/player helpers, initial meld, one-hand validation/scoring + tests | — |
| 2 | [canasta-step-02.md](./canasta-step-02.md) | replay, totals, game outcome, history results, stats + tests | 1 |
| 3 | [canasta-step-03.md](./canasta-step-03.md) | persisted Zustand store, selectors, hydration, migrations + tests | 1, 2 |
| 4 | [canasta-step-04.md](./canasta-step-04.md) | rules, registry coming-soon route (`playerCount` list type), shared home/reset integration, names memory | 1–3 |
| 5 | [canasta-step-05.md](./canasta-step-05.md) | `/canasta/setup` | 3, 4 |
| 6 | [canasta-step-06.md](./canasta-step-06.md) | scoreboard panels/history builders and components | 2–4 |
| 7 | [canasta-step-07.md](./canasta-step-07.md) | hand-entry helpers, components, live preview, `/canasta/hand` | 2, 3, 6 |
| 8 | [canasta-step-08.md](./canasta-step-08.md) | `/canasta/scoreboard`, Continue card, menus, `available: true` | 3–7 |
| 9 | [canasta-step-09.md](./canasta-step-09.md) | result summary and `/canasta/game-over` | 2, 3, 8 |
| 10 | [canasta-step-10.md](./canasta-step-10.md) | full QA, polish, docs, regression, and release build | all |

## Session protocol

Every implementation session must:

1. Read this overview, its own step file, and the **Handoff** sections of all completed Canasta steps.
2. Inspect `git status`, recent `git log`, `package.json`, and any sibling-game Handoff that affects shared files.
3. Read the current files before editing. Preserve unrelated work; stop and ask if new work conflicts with the step.
4. Before touching Expo, EAS, or React Native APIs, read the `expo` major version in `package.json` and fetch the matching SDK documentation plus `https://docs.expo.dev/llms.txt`. Do not rely on remembered Expo APIs.
5. Keep screens thin. Pure rules, transforms, validation, and summary logic belong in `src/games/...` or `src/features/...` and receive Jest tests beside them.
6. Use the `@/` alias, theme tokens, `ScreenContainer`, `Button`, `Card`, `SegmentedControl`, responsive/text-scale helpers, and existing haptics utilities where semantically correct.
7. Do not use `any`, broad catches, silent fallback success, hard-coded colors, or route tests inside `src/app/`.
8. Keep 48dp touch targets, 320–360dp phones, tablets, portrait/landscape, font scale 1.5, contrast, and screen-reader labels in scope.
9. Run the full `npm run lint && npm run typecheck && npm test` before finishing (iterate with `npm test -- canasta` while developing).
10. Fill the step's Handoff, patch dependent step files with real API/behavior changes, commit only that step, and stop. Never start the next step in the same session.

## Mandatory Handoff standard

Every completed step must fill its Handoff section before ending. It must include:

1. **Scope completed and deferred** — exact step goals delivered, omissions, and why.
2. **Files changed** — source, tests, docs, screenshots, and config.
3. **Public contracts** — actual TypeScript signatures, exported types/constants/functions, routes/search params, storage key/version, and selector names.
4. **Behavioral decisions** — rule interpretations, validation order, tie/edit/undo semantics, migrations, and deviations from this overview.
5. **User-visible copy** — exact error messages and important rules/result text consumed by later steps.
6. **Verification** — exact commands, pass/fail counts, coverage when relevant, device/emulator checks, and failed attempts that expose real constraints.
7. **Known issues and gotchas** — unresolved bugs, layout/accessibility/performance risks, native-build impact, and merge-sensitive files.
8. **Next-step updates** — every dependent step file patched and what changed.
9. **Commit** — a step-specific subject and the standard `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>` trailer.

An unexplained API mismatch is a blocker. The session that discovers it must repair the next step documents rather than leave stale examples.

## Quality bar

- Strict, explicit TypeScript without unsafe casts; only documented Expo Router gaps may use `as never`.
- Deterministic engine and resilient persistence boundaries.
- Stable Zustand selectors and no derived allocation during normal selection.
- Focused tests for new behavior, not tests that only restate constants or framework behavior.
- No duplicate scoring logic in UI; previews and displays call or receive engine/store calculations.
- No hard-coded scoring constants outside the engine/rules synchronization boundary.
- No new native dependency is expected. If one becomes necessary, use `npx expo install <package>`, verify compatibility, record the rebuild requirement, and do not edit `android/` or `ios/` by hand.
- Reuse shared components only when their semantics are still clear; create Canasta-specific components rather than bending Gin/Hearts/Spades UI into incorrect labels.

## Plan review resolutions (2026-12-13)

A review against Classic Canasta rules (Pagat) and the Hearts/Spades code produced these decisions. Every step file was patched to match; they take precedence over any older wording.

| # | Decision |
|---|---|
| 1 | Two canastas to go out in two-player, one in four-player (`config.canastasToGoOut`). |
| 2 | A concealed out is exempt from the initial-meld minimum. |
| 3 | Initial-meld enforcement is advisory (`initialMeldWarnings`); `validateHand`/`scoreHand`/`createHandRecord`/`rebuildHands` are state-free. |
| 4 | Fixed 5,000 target in both modes; the 8,500 option, `TargetScore`, and the target selector are removed. |
| 5 | Hard plausibility limits (see "Plausibility limits"). |
| 6 | Setup memory: one key `card-keeper/canasta/last-names`; list length 2 or 4 encodes the mode; length 3 is rejected; load with max 4. |
| 7 | `GameDefinition.playerCount` also accepts `{ oneOf: number[] }`; Canasta shows "2 or 4 players". |
| 8 | Hand entry confirms before saving an edit that decides the game earlier and discards later hands (recommended default accepted). |
| 9 | All four red threes on an unmelded side score −800; `CanastaGame`/`StartGameOptions` are discriminated unions; shared contracts and entry semantics spelled out; Step 3/protocol test-command wording aligned; Step 10 bumps to 1.4.0 / versionCode 5; Step 4's audit starts from the Spades reuse verdict. |

## Merge-sensitive files

Re-read these at the start of any step that touches them:

- `src/games/registry.ts`
- `src/games/rules/index.ts`
- `src/app/_layout.tsx`
- `src/app/index.tsx`
- `src/features/home/*`
- `src/features/setup/playerNames.ts`
- `README.md`

