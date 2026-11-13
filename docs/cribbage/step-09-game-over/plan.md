# Step 9 — Game-over screen and skunk result

Read [../plan.md](../plan.md) first, then the Handoffs of steps [2](../step-02-store/plan.md), [6](../step-06-board-component/plan.md), [8](../step-08-board-screen/plan.md).

## Context from previous steps
- Engine `computeResult(events, ctx)` => `{ winner, totals, skunk[], margin }`; store `selectResult`, `finishGame`, `abandonGame`, `startGame`.
- `CribbageBoard` (step 6; real API): `{ pegs: PegPosition[]; playerNames: string[]; config: CribbageConfig; dealer?: PlayerIndex; style?; animate?: boolean }`, imported from `@/features/cribbageBoard/CribbageBoard`. For the final position pass `animate={false}`, key it by the game id, give it a definite size (it fills its container; >= 360x370 dp for 3 players, >= 300x180 dp for 2), and build `pegs` with `pegPositions(events, ctx)` from the finished game (use `history[0]` data when `currentGame` was cleared; `selectPegs` only works on `currentGame`). Omit `dealer` (or pass the last dealer) as you prefer; omitting hides the badge. Skunk lines are always drawn on the board, so the result screen can point to them.
- Board screen (step 8, `src/app/cribbage/board.tsx`) already redirects to `/cribbage/game-over` (focus effect, `router.replace('/cribbage/game-over' as never)`) when `currentGame.status === 'finished'`; until this step lands that route is an "Unmatched Route". The board has the "End game now" menu action (`finishGame()`), so the early-end variant is reachable. Do not add a second redirect on the board.
- Reusable from step 8 for "Review scores": `buildHistorySections({ events, players, firstDealer, deal, target })` and `CribbageHistory({ sections, onSelectScore })` (`@/features/cribbageHistory/{history,CribbageHistory}`; pass a no-op `onSelectScore` for a read-only list — editing a finished game is guarded by the score modal), `leaderOf(totals)`, `laneColor(i)` for swatches.
- Route tests must live outside `src/app` (Expo Router would treat them as routes and break the Metro bundle); put them in `src/features/<feature>/*Screen.test.tsx` and import `@/app/cribbage/game-over`. In tests, wrap store actions in a block body `act(() => { store.action(); })` (zustand persist `set` returns a promise, so an expression-bodied `act(() => abandonGame())` triggers "act(async) without await").
- Reference: `src/app/gin/game-over.tsx`, `src/features/gameOver/{WinnerBanner,ScoreBreakdown,summary}.ts*` and `summary.test.ts`.
- Register in `src/app/_layout.tsx`: `<Stack.Screen name="cribbage/game-over" options={{ animation: 'fade' }} />`.
- Real store API (step 2): `finishGame()` requires ≥1 event and returns `ActionResult`; a game reaching the target auto-finishes and is pushed to `history` (newest first, max 20). `selectResult(state)` is `GameResult | null` (stable per events array); `selectIsGameOver` is false for early-finished games, so use `currentGame.status === 'finished'` plus `result.winner` (may be `null` when ended early with nobody at target — check this).

## Goal
Celebrate the result, show final positions on the board, and offer next actions.

## Tasks
1. Pure `src/features/cribbageGameOver/summary.ts` (+ test): `buildCribbageSummary(result, players, target, eventCount)` => headline ("Alice wins!", or "Game ended early" / tie when no one reached the target), subline (margin, "by N points", deals played), per-player rows (name, final points, skunk status, `Skunked!` / `Double skunk!` labels), emphasis flags. Handle early finish (no winner; leader by points, no skunk applied) and 3 players (two losers, each evaluated).
2. Screen `src/app/cribbage/game-over.tsx`: `WinnerBanner`-style header (reuse the gin component if it is generic enough, else generalise it without changing gin output), skunk callout, results table, a static (non-animated, `animate={false}`) `CribbageBoard` showing final peg positions, buttons "New game" (-> `/cribbage/setup`, remembers names), "Back to menu", and "Review scores" (back to board history in read-only mode **or** just show the history list; pick the simpler and document it).
3. Guards: `Redirect` to home if there is no finished game; use the latest finished game from `history[0]` when `currentGame` was cleared.
4. Make sure the finished game appears in history (store already does) and the home "Continue" card no longer shows it (`selectHasSavedGame` false).
5. Haptic/sound feedback consistent with gin game-over (haptics only).

## Acceptance criteria
- Reaching 121 (or 61) from score entry lands here with the correct winner, margin and skunk labels; ending early shows the no-winner variant.
- Works for 2 and 3 players, portrait/landscape.
- Summary builder tests cover: normal win, skunk, double skunk, 61-game skunk, 3-player mixed skunk, early end, tie.

## Verify
`npm run lint && npm run typecheck && npm test`; emulator walkthrough.

## Handoff
- Files created/changed:
  - New: `src/app/cribbage/game-over.tsx` (the screen); `src/features/cribbageGameOver/{summary.ts, summary.test.ts (15 tests), ResultsTable.tsx, cribbageGameOverScreen.test.tsx (15 screen tests against the real store)}`.
  - Changed: `src/app/_layout.tsx` (`cribbage/game-over` registered with `animation: 'fade'`), `src/features/cribbageHistory/CribbageHistory.tsx` (`onSelectScore` is now optional: omit it for a read-only list, rows then render as plain accessible text instead of "opens this score for editing" buttons).
  - QA screenshots (Pixel 7 emulator 1080x2400 @420, and the same emulator resized to 1600x2560 @240 for the tablet): `docs/qa/cribbage-gameover-{phone-portrait-3p-double, phone-portrait-2p-tie, phone-portrait-3p-review, phone-landscape-3p-skunk, phone-landscape-2p-61-skunk, phone-landscape-3p-early, tablet-portrait-3p-skunk, tablet-landscape-3p-skunk}.png`. The tablet-landscape shot shows the dev-only "configured linking in multiple places" toast. The temporary seed route used to produce the states was deleted.
- Public pieces:
  - `buildCribbageSummary(result, players, target, { eventCount, deals })` (+ the plan's 4th argument became a `{ eventCount, deals }` object because the subline also reports deals) => `{ winner, leaders, hasChampion, headline, subline, skunkNotes: string[], rows: SummaryRow[] }`. Rows are sorted winner/best first (`{ player, name, points, place (ties share a place), skunk, skunkLabel ('Skunked!' | 'Double skunk!' | null), winner, emphasis }`). Headlines: "Alice wins!", "Game ended early" (single leader, "Alice leads by N points ... no skunk applies"), "It's a tie!" (level on top after an early end). `deals` is `game.deal` (the deal the game ended in).
  - `ResultsTable({ rows, dense })`, `SkunkCallout({ notes, dense })`, `describeRow(row)`; `WinnerBanner` from `@/features/gameOver/WinnerBanner` is generic already and is reused unchanged (it also fires the success haptic, so haptics match gin; no sound).
- Behaviour / decisions:
  - Guards: no game and empty history => `Redirect` home; `currentGame` still `inProgress` => `Redirect` to `/cribbage/board`; `currentGame` null => shows `history[0]`. Every way out (`New game`, `Back to menu`, hardware back) sets a `leaving` flag first (blank screen, so neither the redirects nor the `history[0]` fallback flash) and calls `abandonGame()`; the finished game stays in `history`. `selectHasSavedGame` is false the whole time, so Continue never offers it. Swipe-back is disabled like gin.
  - The history fallback works with the existing selectors because they only read `{ currentGame }`: `selectResult({ currentGame: game })` / `selectPegs({ currentGame: game })` are memoised by `game.events`, so they are stable for a `history[0]` game too.
  - **"Review scores" decision**: the simpler option, an in-screen toggle (no navigation, no new route). It swaps the result for a read-only `CribbageHistory` ("All scores" + "Back to result" button); deals without scores (including the empty current deal) are dropped and every header says "dealt". Hardware back closes the list first, then leaves for the menu.
  - Board: `animate={false}`, keyed by game id, no `dealer`. Portrait: single column banner -> skunk callout -> table -> buttons -> board (buttons come before the board so they are reachable without scrolling on a phone; the top of the board peeks below them). Box = content width (capped 480 for 3 players, 560 for 2) with an aspect ratio of 1.25 / 1.7 computed in JS (Yoga applies `aspectRatio` before `maxWidth`, so a capped width kept the uncapped height). Landscape: two columns (banner + table + callout + buttons | board). Dense landscape (phones on their side): skunk label inline with the name, compact callout without the hint line, buttons in one row, and the board box exactly fills the safe-area height, so everything fits a 411 dp tall phone without scrolling.
  - "New game" goes to `/cribbage/setup`, which already prefills the last-used names (saved by setup on start).
- Known issues:
  - No "undo last score" on this screen (gin has one for hands); a mistaken winning score can currently only be fixed by starting over. Worth considering in step 10 or later: `undoLastScore()` already reopens a finished game.
  - Early-end `deals` counts the deal in progress, so "after 1 deal" is also shown for a game ended during the first deal.
  - Not checked: TalkBack output (row labels come from `describeRow`: "Bob: 90 points, skunked."), font scale 1.5, and the real score-entry path to 121 on the emulator (the screen was reached through a temporary seed route that wrote the same store state; the redirect from the board is covered by `cribbageBoardScreen.test.tsx`).
- Updates made to later step plans: step 10 "Context from previous steps" (game-over notes, screenshots, open items).

**Before ending:** update `step-10-qa-and-release/plan.md`; commit `Cribbage step 9: game over`.
