# Step 6 — Scoreboard components and history builder

Read [hearts-plan.md](./hearts-plan.md) first, then the Handoffs of steps [2](./hearts-step-02.md), [3](./hearts-step-03.md) and [4](./hearts-step-04.md) (especially the reuse verdict for `ScorePanel`/`HandHistory`/`GameMenu`).

## Context from previous steps
- Engine: `computeHandResults` (per-hand dealer, pass direction, raw/points, shooter, totals), `computeResult` (ranking, stats), `dealerOf`, `passDirectionOf`, `PASS_LABELS`; store selectors `selectHandResults`, `selectTotals`, `selectDealer`, `selectHandNumber`, `selectPassDirection`, `selectResult`.
- Reference UI: `src/features/scoreboard/{ScorePanel,HandHistory,GameMenu,history,useTextScale}.ts*` (+ `history.test.ts`), and Spades' `src/features/spadesScoreboard/*` if landed.
- Step 4 reuse verdict: build separate `HeartsPlayerPanel` / `HeartsHistory` components because the existing `ScorePanel` and `HandHistory` encode Gin's higher-score progress, `handsWon`, deadwood and two-player row shape. Reuse `GameMenu` unchanged.
- No screen is built in this step — step 8 assembles these pieces. Build and unit-test the pure logic, and build the presentational components so they can be dropped into the screen.
- **Hearts is lowest-wins**: "leader" = lowest total; progress toward the target is a *danger* indicator (the closer to the target, the worse). Don't reuse gin's "progress to win" styling as-is.

## Goal
The reusable scoreboard building blocks for Hearts: four player score panels and a pure history builder.

## Tasks
1. Pure `src/features/heartsScoreboard/history.ts` (+ test): `buildHeartsHistory(handResults, players)` ⇒ rows newest first, each with hand number, dealer name, pass label, per-player `{ points (signed), total }`, who took the queen, and flags (`shooter?: PlayerIndex`, `cleanPlayers`). Also `rankPlayers(totals)` ⇒ per-player `{ rank, leading, tiedLeader }` (lowest total leads; ties share the rank), and `dangerLevel(total, target)` ⇒ `'none' | 'warning' | 'danger'` (e.g. ≥ 75 % / ≥ 90 % of the target; negative totals are always `none`; check the thresholds with the user-facing 50 and 150 targets). Tests: normal row, moon row (both rules), negative totals, ties for lead, empty list, danger thresholds.
2. `HeartsPlayerPanel` component (or generalise `ScorePanel` if step 4 judged it generic): name, big total, rank/leader crown for the lowest, dealer badge, a "progress to target" bar in warning/danger colours, optional "last hand +N" delta chip. Accessibility label summarising everything ("Alice: 42 points, leading, dealer"); 48dp targets; `maxFontSizeMultiplier`; must fit in a 2×2 grid at 360dp and in a single row on tablets (accept a `dense` prop like gin).
3. `PassDirectionBadge` / banner: "Hand 3 · Pass across" with an icon (arrows: left/right/across/none); also `DealerBadge` if not part of the panel.
4. `HeartsHistory` component: list from the builder; compact table — hand # / four points columns / (optional) totals line; icons for queen (♠ Q) and moon; each row tappable (`onPressHand(handId)`); scrolls independently (FlatList); empty state; column headers are the four names (truncated) and stay readable at font scale 1.3 on 360dp (reduce to initials/short names if necessary and document the rule).
5. Components must be theme-token only (`@/theme`), work from 320dp to tablet widths, and respect `useTextScale`.

## Acceptance criteria
- Pure builders fully tested; components typecheck and lint clean and render without a screen (add a render smoke test only if the repo already has component-test infrastructure, as `ErrorFallback.test.tsx` does).
- No gin/cribbage/spades visual change if shared components were generalised.
- Contrast test (`src/theme/contrast.test.ts`) still green; any warning/danger colours used on panels meet contrast on the card background.

## Verify
`npm run lint && npm run typecheck && npm test`

## Handoff (fill in when done)
- Files created/changed: `src/features/heartsScoreboard/{history.ts,history.test.ts,HeartsPlayerPanel.tsx,PassDirectionBadge.tsx,DealerBadge.tsx,HeartsHistory.tsx,components.test.tsx}`; extended `HandResult` with `queen` in the Hearts engine and carried it through `computeHandResults`.
- Component props (final signatures):
  - `HeartsPlayerPanel({ name, total, target, rank, leading, tiedLeader, dealer, lastHandPoints?, dense?, style? })`
  - `PassDirectionBadge({ handNumber, direction, dense? })`
  - `DealerBadge({ name?, dense? })`
  - `HeartsHistory({ rows, players: readonly [string,string,string,string], onPressHand, showTotals? })`; `showTotals` defaults to `true`.
  - Pure helpers: `buildHeartsHistory(handResults, players)`, `rankPlayers(totals)`, `dangerLevel(total, target)`.
- History row shape:
  ```ts
  {
    id; handNumber; dealer; dealerName; pass; passLabel;
    queen; queenTakerName;
    scores: [{ points; total }, { points; total }, { points; total }, { points; total }];
    shooter?: PlayerIndex; cleanPlayers: PlayerIndex[];
  }
  ```
  Rows are newest first. Positive/negative points remain numeric and are formatted with a sign only in the UI. `cleanPlayers` means the player's moon-rule-adjusted score was `0` or less.
- Whether `ScorePanel` was reused or a separate panel built, and why: a separate `HeartsPlayerPanel` was built. Gin's panel models a higher-is-better target and `handsWon`; Hearts needs lowest-total leader state and warning/danger target progress.
- Gotchas:
  - `HandResult.queen` is now explicit. It cannot be reconstructed reliably from `raw` because a 13-heart non-queen hand can make the raw points ambiguous.
  - `rankPlayers` uses competition ranks (`1, 1, 3, 4`), and every tied lowest player gets `leading: true` plus `tiedLeader: true`.
  - Danger starts at 75% of the target and becomes danger at 90% (50: 38/45, 100: 75/90, 150: 113/135); negative totals remain `none`.
  - Compact history headers use two initials for multi-word names and the first three characters (uppercased when shortened) for one-word names. This rule is used below 600dp or at system font scale above 1.15; full names remain in accessibility labels.
  - The panel's crown and leader border use the warning colour, while positive progress/deltas and danger fills preserve the tested contrast on the card/track tokens.
- Updates made to later step plans: `hearts-step-08.md` now names the exact imports/props and explains how to feed ranks, latest deltas and the newest-first history rows.

**Before ending:** update `hearts-step-08.md` with the real component props; commit `Hearts step 6: scoreboard components`.
