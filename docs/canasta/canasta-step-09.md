# Step 9 — Game-over result and review

Read [canasta-plan.md](./canasta-plan.md) first, then the Handoffs of steps [2](./canasta-step-02.md), [3](./canasta-step-03.md), and [8](./canasta-step-08.md).

## Context from previous steps

- Step 2 `computeResult` supplies winner, totals, margin, hands, and stats; Step 3 exposes the finished game/history and undo action.
- Step 8 redirects finished games to `/canasta/game-over` from focus and records the exact finished-game clearing/navigation behavior.
- Step 6 provides read-only-capable history UI and Step 4 records whether the shared `WinnerBanner` is suitable.
- Finished games remain in newest-first history, and a finished `currentGame` must not make the home Continue card appear.
- Reference: `src/app/hearts/game-over.tsx`, `src/app/spades/game-over.tsx`, and their summary builders/tests.
- Replace proposed shapes below with the actual engine/store/component contracts from Handoffs.

## Goal

Celebrate the winning side or accurately summarize an early end, show the scoring highlights, and support history review/new-game navigation.

## Tasks

1. Add:
   - `src/features/canastaGameOver/summary.ts`
   - `src/features/canastaGameOver/summary.test.ts`
   - a Canasta-specific result table/component if shared UI is unsuitable
   - `src/features/canastaGameOver/canastaGameOverScreen.test.tsx`
   - `src/app/canasta/game-over.tsx`
2. `buildCanastaSummary(result, game)` returns view-ready:
   - winner side/player/team or `null`;
   - headline;
   - subline with target/end reason/margin/hands;
   - final rows with side labels and totals;
   - highlighting;
   - canasta/red-three/out/concealed/best/worst statistics;
3. Copy must distinguish:
   - two-player winner (`Alice wins!`);
   - four-player partnership winner (`Alice & Carol win!`);
   - unique winner at the fixed 5,000 target;
   - early finish with a unique leader;
   - early finish with tied leaders;
   - negative totals.
4. Do not imply an engine winner for `finishGame()` early. If no winner exists, use "Game ended early" and describe the leading side/tie.
5. Result screen:
   - `WinnerBanner` only if Step 4 judged its copy/API semantic;
   - final totals/result rows;
   - hand/stat highlights;
   - **Review hands** (read-only `CanastaHistory` on the same screen);
   - **Undo last hand** when the current finished game can be reopened;
   - **New game** → `/canasta/setup`; the finished game's mode and names are restored by the Step 4/5 last-names memory (list length encodes the mode);
   - **Back to menu**.
6. Read-only review:
   - rows are not editable;
   - Back/hardware back closes the review before leaving the result;
   - full keyboard/screen-reader access to review content.
7. Guards:
   - no current finished game → use latest matching `history[0]` where the route can support that intentionally;
   - no result/history → home;
   - in-progress current game → scoreboard.
8. Leaving:
   - clear `currentGame` without deleting finished history;
   - keep `selectHasSavedGame` false;
   - do not make a history-only deep link into a Continue card.
9. Undo:
   - confirmation when required;
   - call `undoLastHand`;
   - navigate to scoreboard after reopening;
   - remove the old history entry according to Step 3 behavior.
10. Register `<Stack.Screen name="canasta/game-over" options={{ animation: 'fade' }} />` in `_layout.tsx`.
11. Test:
   - two-player winner at 5,000;
   - four-player partnership winner;
   - automatic and early finish;
   - tied early leaders;
   - negative totals;
   - review/back behavior;
   - history-only fallback;
   - hidden Continue card after leaving;
   - New game prefill;
   - undo reopens.

## Acceptance criteria

- Result copy and totals exactly match the engine for both modes.
- Early finish never displays an invented winner.
- Review, undo, New game, and menu flows are complete and persistent.
- Font scale and landscape layouts remain readable.
- `npm run lint && npm run typecheck && npm test` is green.

## Verify

```bash
npm run lint && npm run typecheck && npm test
```

Manual test on fast paths to 5,000 in each mode, plus an early finish and a history-only result.

## Handoff (fill in when done)

- Scope completed/deferred:
- Files created/changed:
- Final summary/result types:
- Winner/tie/early-finish copy:
- Result/leave/history fallback navigation:
- Review and hardware-back behavior:
- Undo/new-game behavior:
- Accessibility and responsive decisions:
- Tests run, counts, screenshots, and device checks:
- Known issues/gotchas and QA gaps:
- Step 10 files updated with all result QA obligations:
- Commit:

**Before ending:** patch `canasta-step-10.md`; commit `Canasta step 9: game over`. Do not start Step 10.

