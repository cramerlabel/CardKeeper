# Step 6 — Scoreboard components and history builder

Read [canasta-plan.md](./canasta-plan.md) first, then the Handoffs of steps [2](./canasta-step-02.md), [3](./canasta-step-03.md), and [4](./canasta-step-04.md).

## Context from previous steps

- Engine `HandResult`, totals, result, and stats come from Step 2. Do not recompute score formulas in the UI.
- Store selectors and memoized data shapes come from Step 3.
- Step 4 records the reuse verdict for shared score panels, history, menu, winner, and Continue-card components.
- Both modes always display **two scoring sides**:
  - two-player: one player name per side;
  - four-player: two partnership names per side.
- Reference UI: `src/features/heartsScoreboard/*`, `src/features/spadesScoreboard/*`, `src/features/scoreboard/*`, and `useTextScale`.
- No screen is built here. Step 8 will assemble the tested components.

## Goal

Build the pure history model and presentational scoreboard pieces for two-side Canasta scoring.

## Tasks

1. Add under `src/features/canastaScoreboard/`:
   - `history.ts`
   - `history.test.ts`
   - `CanastaSidePanel.tsx`
   - `CanastaHistory.tsx`
   - mode/initial-meld/dealer badges or a compact header component as needed
   - `components.test.tsx`
2. Pure helper `buildCanastaHistory(handResults, sideLabels)` returns newest-first rows with:
   - hand id/number;
   - dealer name;
   - both side labels;
   - net points for each side;
   - running totals after the hand;
   - natural/mixed canasta counts;
   - red-three counts;
   - remaining-card deductions;
   - regular/concealed/stock-exhausted finish;
   - a per-side flag from the engine's `HandResult.warnings` when the initial meld was short (advisory; plain-language accessible text such as "Initial meld below 90");
   - accessible summary text.
3. Pure helper `sideStatus` or equivalent derives:
   - leader/tied/behind;
   - target progress clamped for display;
   - initial-meld requirement;
   - danger/near-target state if the product uses it.
4. `CanastaSidePanel` props should include:
   - side label(s);
   - total;
   - target;
   - initial meld requirement;
   - leader/tied state;
   - dealer indicator;
   - latest hand delta;
   - optional dense style/layout prop.
5. A partnership label must explicitly identify the two names, and the accessibility label must say "partnership" in four-player mode.
6. `CanastaHistory`:
   - independently scrolling list;
   - tappable row when `onPressHand` is provided;
   - read-only mode when omitted for Step 9;
   - compact points + totals display;
   - full accessible labels even when visual text is shortened;
   - empty state.
7. Use existing theme tokens and responsive text rules. At 320–360dp:
   - both side panels fit side by side or in a clear stacked arrangement;
   - initial-meld copy remains readable;
   - history columns do not shrink below accessible minimums.
8. Components must accept mode-aware labels without embedding player/team mapping logic that belongs in the engine/setup.
9. Tests:
   - two-player and four-player history labels;
   - newest-first ordering;
   - negative and positive points;
   - concealed and stock-exhausted finish;
   - short-initial-meld flag present/absent (and absent for a concealed out);
   - natural/mixed/red-three breakdown;
   - leader/tie state;
   - accessible labels and read-only history;
   - panel rendering at default and large font scale.

## Acceptance criteria

- Score components call no scoring formula and receive all derived values from engine/store-level data.
- Both modes render two sides correctly.
- The history builder handles empty/normal/concealed/stock-exhausted rows.
- Components are responsive, accessible, and type-safe.
- `npm run lint && npm run typecheck && npm test` is green.

## Verify

```bash
npm run lint && npm run typecheck && npm test
```

## Handoff (fill in when done)

- Scope completed/deferred:
- Files created/changed:
- Final history row shape/builders:
- Component prop signatures:
- Mode-aware label/partnership/accessibility rules:
- Responsive breakpoints and font behavior:
- Reuse/new component decisions and reasons:
- Tests run, counts, and coverage:
- Known issues/gotchas:
- Steps 7, 8, and 9 updated for actual component APIs:
- Commit:

**Before ending:** patch later steps with exact component/history contracts; commit `Canasta step 6: scoreboard components`. Do not start Step 7.

