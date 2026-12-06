# Step 4 — Rules refresh, registry route, shared UI for 4 players

Read [hearts-plan.md](./hearts-plan.md) first, then the Handoffs of steps [1](./hearts-step-01.md)–[3](./hearts-step-03.md) **and the Handoff of cribbage step 4** (`docs/cribbage/step-04-rules-and-shared-ui/plan.md`). If Spades step 4 has landed, also read `docs/spades/spades-step-04.md` (Handoff) — it solves most of the same shared-UI problems.

## Context from previous steps
- **Prerequisite:** cribbage step 4 is committed. It generalised `ContinueGameCard` (`players`/`totals` arrays, built for 2–3 columns), added a saved-games builder (`src/features/home/savedGames.ts`), list-based name helpers (`validateNameList`, `loadLastNames(storage, key)`), `NameField` (`src/features/setup/NameField.tsx`) and the cribbage `clear()` call in the `_layout.tsx` ErrorBoundary. If any of that is missing or named differently, read the cribbage Handoff and the current code first; **extend those helpers, do not duplicate them**. If cribbage step 4 is genuinely not done, stop and tell the user.
- If Spades step 4 landed first, its changes (4-name support, spades storage key, ContinueGameCard behaviour for 4 columns, reuse verdict) already exist — add Hearts alongside, don't redo them.
- Hearts rules page already exists (`src/games/rules/hearts.ts`, registered in `rules/index.ts`). `rules.test.ts` requires sections titled exactly `Goal` and `Winning the game` and at least one section with `scoring` rows for every registry game, plus per-game sync checks (see the gin/cribbage ones).
- Registry entry `hearts` currently has `route: '/hearts'`, `playerCount: 4`, `available: false`.
- Store API (step 3): persisted `useHeartsStore`, `useHeartsHydrated`, and the typed `HeartsGame` `{ id, startedAt, players: [string,string,string,string], target, moonRule, firstDealer, hands, status }`. `startGame`, `addHand`, `updateHand`, `undoLastHand` and `finishGame` return `ActionResult`; `abandonGame`/`clear` return `void`. Exported selectors are `selectContext`, `selectHandResults`, `selectTotals`, `selectResult`, `selectDealer`, `selectHandNumber`, `selectPassDirection`, `selectIsGameOver` and `selectHasSavedGame`; the dealer/number/pass selectors describe the next hand and return `null` when no game exists. Saved-game wiring can use `useHeartsStore.getState().clear()` for resets and `abandonGame()` for discard.

## Goal
Everything that must exist before building Hearts screens, without making Hearts playable (it stays `available: false`; nothing may link to a missing route).

## Tasks
1. Rules page `src/games/rules/hearts.ts`: keep the existing content but make it match the engine — **pull 50/100/150 targets and the 1/13/26 point constants from engine config** so rules and engine cannot drift. Fix/expand: the 4-hand pass cycle (left, right, across, hold) wording; both shoot-the-moon variants (default "others +26", option "shooter −26") described as an app setting; the **tie-for-lowest rule** (play on until the lowest is unique); a "Using Card Keeper" section (enter hearts each player took + who took the queen of spades, "Shot the moon" shortcut, edit/undo, dealer rotation and pass direction hints). Keep `Goal` and `Winning the game` titles. Add a hearts sync test to `rules.test.ts` like the gin/cribbage ones (e.g. an engine worked example matches a documented example).
2. Registry: set the `hearts` route to `/hearts/setup`; refine the description if helpful ("Lowest score wins. Track hearts, the queen and shooting the moon."). Keep `available: false`; keep `registry.test.ts` and `grid.test.ts` green.
3. Saved games: add hearts to the saved-games builder (title "Hearts", continue route `/hearts/scoreboard`, discard → `useHeartsStore.getState().abandonGame()`), passing four player names and `selectTotals`. **Generalise `ContinueGameCard` to 4 players** if not already done (a 2×2 grid of name + total, or a compact row that wraps; no visual change for 2–3 players; must survive font scale 1.5 and 320dp). Update accessibility label (all four names/totals). Unit-test the hearts path of the builder (it never shows until step 8 flips availability — still wire and test it).
4. Name helpers: allow 4 names with a hearts storage key `card-keeper/hearts/last-names` (extend the list helpers rather than adding new ones; existing gin/cribbage/spades behaviour and tests unchanged). Make sure `validateNameList` reports duplicate names (case-insensitive) on the later field for 4 names.
5. `_layout.tsx`: ErrorBoundary `onReset` also clears the hearts store. (Stack screen options for hearts routes are added in steps 7 and 9.)
6. Check `ScorePanel`, `HandHistory`, `GameMenu`, `WinnerBanner`, `ScoreBreakdown` and decide which are generic enough for Hearts (4 individual-player panels; a 4-column points history; a ranked 4-player result). Record the verdict + any small generalisations (props, no visual change for the other games) in the Handoff so steps 6–9 know what to reuse vs build. Prefer reusing whatever Spades already generalised.
7. Do **not** touch the README "playable" sentence (step 8/10).

## Acceptance criteria
- Hearts shows as "coming soon" with an accurate Rules page; other games unchanged visually and behaviourally.
- No reachable references to missing routes.
- New pure helpers have tests; existing tests only changed for generalised signatures.

## Verify
`npm run lint && npm run typecheck && npm test`

## Handoff (fill in when done)
- Files created/changed: `src/games/rules/hearts.ts`, `src/games/rules/rules.test.ts`, `src/games/registry.ts` (+ test), `src/features/home/savedGames.ts` (+ test), `src/features/home/ContinueGameCard.tsx` (+ test), `src/features/setup/playerNames.ts` (+ test), `src/app/index.tsx`, and `src/app/_layout.tsx`.
- Final signatures:
  - `buildSavedGames({ ginRummy, cribbage, hearts }): SavedGameSummary[]`; Hearts input is `{ players: readonly string[], totals: readonly number[], handCount: number }`, and its output route is `/hearts/scoreboard`. `SavedGameId` now includes `'hearts'`, ordered after gin and cribbage.
  - `ContinueGameCard({ gameName, players: readonly string[], totals: readonly number[], progressLabel, onContinue, onDiscard })` now accepts 2–4 players. Two- and three-player rendering is unchanged; four players use a wrapping 2×2 grid, all names/totals remain in the accessibility label, and action buttons still stack at enlarged font scale.
  - Name helpers now export `HEARTS_NAMES_STORAGE_KEY = 'card-keeper/hearts/last-names'`. `loadLastNameList(storage, key, maxPlayers = MAX_LIST_PLAYERS)` keeps Cribbage's existing 2–3 default; Hearts calls it with `maxPlayers = 4`. `validateNameList` accepts any list length and flags a duplicate on the later field.
  - Home subscribes to `useHeartsHydrated`, `selectHasSavedGame`, `selectTotals`, and `currentGame`; discard calls `useHeartsStore.getState().abandonGame()`. The saved card is withheld while the Hearts registry entry is unavailable, so Step 8's `available` flip unlocks it. The root ErrorBoundary reset also calls `clear()`.
- Reuse verdict:
  - `ScorePanel`: do not reuse for Hearts. Its `handsWon`, "higher is better" leading state and target progress are Gin-specific; build a Hearts player panel for lowest-wins and danger progress.
  - `HandHistory`: do not reuse. Its row model and table labels are specific to Gin deadwood, two-player winner/points and two totals; build `HeartsHistory`.
  - `GameMenu`: reuse unchanged; its action-list API is game-neutral.
  - `WinnerBanner`: reuse unchanged; `headline`, `subline` and `hasChampion` support a four-player result.
  - `ScoreBreakdown`: do not reuse. It is a two-column table typed around Gin's `BreakdownRow`/`Pair`; Hearts step 9 should build a four-player ranked result.
- Gotchas: Hearts stays `available: false`, so the registry card remains coming soon even though the home saved-game path is wired. Four-name persistence must pass `4` as the third `loadLastNameList` argument; omitting it intentionally preserves Cribbage's 2–3 player limit. Hearts rule constants, target choices, moon captions and the documented scoring example are all derived from the engine.
- Updates made to later step plans: `hearts-step-05.md`, `hearts-step-06.md`, `hearts-step-08.md`, and `hearts-step-09.md` now record the actual helper signatures and component reuse verdict.

**Before ending:** update `hearts-step-05.md`, `hearts-step-06.md`, `hearts-step-08.md`, `hearts-step-09.md` with real signatures and the reuse verdict; commit `Hearts step 4: rules, registry, shared UI`.
