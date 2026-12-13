# Step 2 — Cross-hand aggregation, outcome, and statistics

Read [canasta-plan.md](./canasta-plan.md) first, then the completed Handoff in [canasta-step-01.md](./canasta-step-01.md).

## Context from previous steps

- Step 1 creates the deterministic engine foundations under `src/games/canasta/engine/`.
- Actual Step 1 API exported by `@/games/canasta/engine`:
  - Types: `CanastaMode`, `TeamIndex`, `PlayerIndex`, `CardValueCategory`, `HandFinish`, `CanastaConfig`, `SideHandInput`, `HandInput`, `SideHandScore`, `HandRecord`, `GameContext`, `InitialMeldWarning`, `CanastaModeOption`, `CardValueOption`.
  - Config/helpers: `getConfig(mode)`, `getCardValue(category)`, `initialMeldRequirement(total)`, `teamOf(player, mode)`, `teamPlayers(side, mode)`, `dealerOf(handNumber, firstDealer, mode)`.
  - Constants: `TARGET_SCORE`, `NATURAL_CANASTA_BONUS`, `MIXED_CANASTA_BONUS`, `GOING_OUT_BONUS`, `CONCEALED_OUT_BONUS`, `RED_THREE_BONUS`, `ALL_RED_THREES_BONUS`, `MAX_CANASTAS_PER_SIDE`, `MIN_CANASTA_CARD_POINTS`, `MAX_CARD_POINTS_PER_HAND`, `CANASTA_MODE_OPTIONS`, `CARD_VALUE_OPTIONS`.
  - Validation/scoring: `validateHand(input, context): string[]`, `initialMeldWarnings(input, context, totalsBefore): InitialMeldWarning[]`, and `scoreHand(input, context): readonly [SideHandScore, SideHandScore]`.
- `GameContext` is `{ firstDealer: PlayerIndex; config: CanastaConfig }`; the mode exists only in `config.mode`.
- `scoreHand` assumes validated input and does not call `validateHand` or throw. Step 2 owns `InvalidHandError` and must validate at record/replay boundaries.
- Step 1 validation exports `ERROR_HAND_SIDES`, `ERROR_FINISH`, `ERROR_RED_THREE_TOTAL`, `ERROR_COMBINED_CARD_POINTS`, `ERROR_TWO_PLAYER_OUT_REMAINING`, and formatters `errorInvalidSide`, `errorInvalidField`, `errorRedThreeRange`, `errorCanastaLimit`, `errorCanastaMeldPoints`, `errorSideCardPoints`, `errorCanastasToGoOut`. Advisory copy is `WARNING_INITIAL_MELD`.
- Validation order is: structure, side fields, per-side plausibility, combined-side plausibility, finish-dependent rules. Exact messages are recorded in the Step 1 Handoff.
- Read the Step 1 worked examples and do not reimplement one-hand scoring.
- Initial-meld enforcement is advisory (see the overview): only structurally invalid data can make replay fail.

## Goal

Replay hand inputs into a complete game: per-hand scoring, running totals, deciding-hand truncation, winner/tie behavior, dealer information, and final game statistics.

## Tasks

1. Add `src/games/canasta/engine/game.ts` and `game.test.ts`; extend `index.ts`.
2. Add (see the overview's proposed shapes and record the actual ones):
   - `InvalidHandError` (extends `Error`, `readonly errors: string[]`, mirroring Hearts/Spades)
   - `HandResult`
   - `Outcome`
   - `GameStats`/per-side stats
   - `GameResult`
3. `createHandRecord(id, number, input, context)` validates (state-free) and assigns a stable id and 1-based number. It must throw `InvalidHandError` rather than silently accepting invalid input.
4. `rebuildHands(entries: readonly Pick<HandRecord, 'id' | 'input'>[], context)`:
   - replays in order;
   - validates each entry structurally (throws `InvalidHandError`);
   - renumbers records from 1;
   - truncates records after the first hand that decides the game; entries after it are neither validated nor retained, and `entries.length - result.length` is the discarded-hand count the UI uses to confirm an edit;
   - never trusts stored scores, numbers, or derived fields.
5. `computeHandResults(hands, context)` includes, per hand:
   - id/number;
   - dealer;
   - input;
   - complete per-side scoring breakdown;
   - `points`;
   - `totalBefore`/`totalAfter` per side;
   - each side's `initialMeldRequired`;
   - `warnings: InitialMeldWarning[]` computed from that hand's pre-hand totals.
6. `computeTotals(hands, context)` returns a stable pair in seating-side order.
7. `isGameOver(hands, context)` and `getOutcome(totals, config)`:
   - a side at/above the 5,000 target with strictly higher total wins;
   - an exact tie is still in progress even when the target has been reached;
   - otherwise no winner.
8. `computeResult(hands, context)`:
   - totals;
   - winner or `null`;
   - margin (positive difference for a decided game, otherwise 0);
   - hands played;
   - final dealer/next dealer data only if useful to UI;
   - per-side natural/mixed canastas, red threes, times out, concealed outs, best single-hand score, and worst single-hand score.
9. Edit semantics:
   - every later hand is replayed with its new pre-hand totals, initial-meld requirement, and warnings;
   - a later hand whose meld now falls below its requirement gets a warning but is **never rejected**;
   - if replay no longer decides the game, the result winner becomes `null`;
   - if the edit makes an earlier hand decisive, later hands are truncated (Step 7 confirms with the user first).
10. Test:
   - 5,000 target completion in both modes;
   - four-player and two-player contexts;
   - exact tie continuation;
   - a lower side failing the target while the other wins;
   - deciding-hand truncation, renumbering, and the discarded count;
   - edit that changes or removes the winner;
   - edit that decides the game earlier;
   - edit that makes a later meld fall below its new requirement (warning, still replays);
   - structurally invalid entry throws `InvalidHandError`;
   - negative totals and a 15-point initial-meld requirement;
   - stock-exhausted hands, out/concealed stats, and all score categories.

## Acceptance criteria

- No stored derived scoring data is consumed.
- Replaying the same input list always yields identical output.
- All later-hand dependencies (totals, requirements, warnings) are recalculated after an edit.
- Tie, target, and deciding-hand behavior is covered by focused tests.
- `npm run lint && npm run typecheck && npm test` is green.

## Verify

```bash
npm run lint && npm run typecheck && npm test
```

## Handoff (fill in when done)

- Scope completed/deferred:
- Files created/changed:
- Actual `HandResult`/`Outcome`/`GameResult`/stats shapes:
- Replay, renumbering, and truncation behavior (including the discarded-hand count):
- Tie and game-end rules as implemented:
- Edit/recompute behavior and warnings:
- `InvalidHandError` shape and messages:
- Tests run, counts, and coverage:
- Known issues/gotchas:
- Step 3 files updated for the real API:
- Commit:

**Before ending:** patch `canasta-step-03.md` with the real aggregation API and commit `Canasta step 2: aggregation and outcome`. Do not start Step 3.
