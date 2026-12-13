# Step 1 — Engine foundations and one-hand scoring

Read [canasta-plan.md](./canasta-plan.md) first (authoritative rules, contracts, and session protocol).

## Context from previous steps

None. Mirror the file and test organization of `src/games/hearts/engine/*` and `src/games/spades/engine/*`. Read their engine Handoffs and the current files before implementation; the current code wins over remembered assumptions.

## Goal

Create the pure, fully tested building blocks under `src/games/canasta/engine/`: mode types/configuration, team and dealer helpers, card values, initial-meld rules, validation, and scoring of one completed hand.

## Tasks

1. Add:
   - `src/games/canasta/engine/types.ts`
   - `src/games/canasta/engine/config.ts`
   - `src/games/canasta/engine/players.ts`
   - `src/games/canasta/engine/scoring.ts`
   - `src/games/canasta/engine/index.ts`
   - focused `*.test.ts` files beside the source.
2. Define the overview contracts with strict discriminated unions:
   - `CanastaMode`
   - `PlayerIndex` and `TeamIndex`
   - `CardValueCategory`
   - `HandFinish`
   - `CanastaConfig`
   - `SideHandInput`, `HandInput`, `SideHandScore`, `HandRecord`
   - `GameContext` (`{ firstDealer, config }`; the mode lives only in `config.mode`)
   - `InitialMeldWarning`
3. `config.ts` must own every scoring value and UI metadata:
   - mode options
   - `TARGET_SCORE = 5000` (fixed for both modes; there is no target option)
   - `NATURAL_CANASTA_BONUS = 500`
   - `MIXED_CANASTA_BONUS = 300`
   - `GOING_OUT_BONUS = 100`
   - `CONCEALED_OUT_BONUS = 200` total
   - `RED_THREE_BONUS = 100`
   - `ALL_RED_THREES_BONUS = 800` total (positive when melded, negative when the side has not melded)
   - `CANASTAS_TO_GO_OUT`: 1 for `fourPlayerTeams`, 2 for `twoPlayer`
   - plausibility limits: `MAX_CANASTAS_PER_SIDE = 15`, `MIN_CANASTA_CARD_POINTS = 35`, `MAX_CARD_POINTS_PER_HAND = 1180` (derive or test it from the deck composition: 36 cards × 5 + 48 × 10 + 16 × 20 + 4 × 50)
   - card values and initial-meld thresholds
4. `getConfig(mode)` returns the per-mode config (including `canastasToGoOut`).
5. `players.ts`:
   - `teamOf(player, mode)` (`twoPlayer` maps 0→0, 1→1; four-player teams map 0/2→0 and 1/3→1)
   - `teamPlayers(side, mode)`
   - `dealerOf(handNumber, firstDealer, mode)` with 1-based hand numbers and wrap-around
6. `initialMeldRequirement(total)` uses the pre-hand score:
   - below 0 → 15
   - 0–1,495 → 50
   - 1,500–2,995 → 90
   - 3,000+ → 120
7. `validateHand(input, context)` is **state-free** (no `totalsBefore`), collects independent errors, and exports stable `ERROR_*`/formatter messages:
   - both side inputs exist and `finish` is a well-formed `HandFinish`;
   - numeric fields are finite safe integers;
   - point fields and counts are non-negative;
   - each side's red threes are 0–4 and their sum is at most 4;
   - at most 15 canastas per side;
   - `meldedCardPoints` is at least 35 per canasta;
   - `meldedCardPoints + cardsRemainingPoints` is at most 1,180 per side and across both sides combined;
   - the out side has at least `config.canastasToGoOut` natural + mixed canastas (1 in four-player, 2 in two-player; concealed outs included);
   - in two-player mode the out side has `cardsRemainingPoints = 0` (the partner's cards may remain in four-player mode).
7a. `initialMeldWarnings(input, context, totalsBefore): InitialMeldWarning[]` is **advisory** and never an error:
   - a side with `0 < meldedCardPoints < initialMeldRequirement(totalsBefore[side])` gets a warning with stable `WARNING_*` copy;
   - a side that went out concealed is exempt and never warned;
   - a side with no meld is never warned.
8. `scoreHand(input, context)` is state-free and returns a stable per-side breakdown including meld points, canasta points, red-three points, out bonus, remaining-card deduction, and net points. A side is "melded" when `meldedCardPoints > 0`; all four red threes score +800 when melded and −800 when not. It may assume a validated input but must not mutate it.
9. Define clear option/label objects for later setup/rules use; do not put display strings in route files that duplicate scoring constants.
10. Export only the public API from `index.ts`.
11. Tests must be table-driven and readable:
   - all card-value categories and the 1,180 deck total;
   - config per mode (`canastasToGoOut`, target);
   - player/team mappings for both modes;
   - dealer rotation for every seat in 2- and 4-player modes;
   - every initial-meld boundary, including −1, 0, 1,495, 1,500, 2,995, 3,000;
   - `initialMeldWarnings`: below/at/above the requirement, no meld, concealed-out exemption, each side independently;
   - regular/mixed canastas and multiple counts;
   - regular out, concealed out, and stock exhausted;
   - red threes split, all four on a melded side (+800), all four on an unmelded side (−800), and unmelded penalties;
   - deductions from cards remaining;
   - every validation error (including the two-player two-canasta rule, the 35-points-per-canasta floor, the 1,180 caps, and the out-side-remaining rule) and several combined-error cases.

## Acceptance criteria

- `npm run lint && npm run typecheck && npm test` is green.
- The engine has no React, React Native, Expo, storage, or navigation imports.
- Scoring is deterministic and does not mutate inputs.
- Every exported function and validation error has focused tests.
- The tests serve as readable worked examples for Step 4's rules page.

## Verify

```bash
npm run lint && npm run typecheck && npm test
```

(Iterate with `npm test -- canasta`; run the full suite before finishing.)

## Handoff (fill in when done)

- Scope completed/deferred: completed the pure Canasta engine foundation: strict types, both mode configs, card values, player/team/dealer helpers, initial-meld thresholds and warnings, state-free validation, and one-hand scoring with focused tests. Deferred `InvalidHandError`, `HandResult`, replay, aggregation, outcome, and statistics to Step 2.
- Files created/changed:
  - `src/games/canasta/engine/{types,config,players,scoring,index}.ts`
  - `src/games/canasta/engine/{config,players,scoring}.test.ts`
  - `docs/canasta/canasta-step-01.md` (this Handoff)
  - `docs/canasta/canasta-step-02.md` (actual Step 1 API recorded)
- Public engine API and actual signatures:
  - Types: `CanastaMode`, `TeamIndex`, `PlayerIndex`, `CardValueCategory`, `HandFinish`, `CanastaConfig`, `SideHandInput`, `HandInput`, `SideHandScore`, `HandRecord`, `GameContext`, `InitialMeldWarning`.
  - Types for option metadata: `CanastaModeOption`, `CardValueOption`.
  - `getConfig(mode: CanastaMode): CanastaConfig`
  - `getCardValue(category: CardValueCategory): number`
  - `initialMeldRequirement(total: number): 15 | 50 | 90 | 120`
  - `teamOf(player: PlayerIndex, mode: CanastaMode): TeamIndex`
  - `teamPlayers(side: TeamIndex, mode: CanastaMode): readonly PlayerIndex[]`
  - `dealerOf(handNumber: number, firstDealer: PlayerIndex, mode: CanastaMode): PlayerIndex`
  - `validateHand(input: HandInput, context: GameContext): string[]`
  - `initialMeldWarnings(input: HandInput, context: GameContext, totalsBefore: readonly [number, number]): InitialMeldWarning[]`
  - `scoreHand(input: HandInput, context: GameContext): readonly [SideHandScore, SideHandScore]`
  - `scoreHand` assumes a valid hand and does not throw. Step 2's replay boundary will call `validateHand` and own `InvalidHandError`.
- Scoring constants, plausibility limits, and option metadata:
  - `TARGET_SCORE = 5000`
  - `NATURAL_CANASTA_BONUS = 500`, `MIXED_CANASTA_BONUS = 300`
  - `GOING_OUT_BONUS = 100`, `CONCEALED_OUT_BONUS = 200`
  - `RED_THREE_BONUS = 100`, `ALL_RED_THREES_BONUS = 800`
  - `MAX_CANASTAS_PER_SIDE = 15`, `MIN_CANASTA_CARD_POINTS = 35`, `MAX_CARD_POINTS_PER_HAND = 1180`
  - `CANASTA_MODE_OPTIONS` supplies two/four-player labels, player count, 15/11-card hand sizes, 2/1 required canastas, and draw/discard labels.
  - `CARD_VALUE_OPTIONS` supplies labels and 5/10/20/50 point values for the four card categories.
- Exact validation error messages/order and `WARNING_*` copy:
  - Structural order is `ERROR_HAND_SIDES` then `ERROR_FINISH`, followed by each side's malformed-side/field errors in field order: melded card points, natural canastas, mixed canastas, red threes, cards remaining points.
  - Side plausibility is then emitted side 0 then side 1: red-three range, total-canasta limit, 35-points-per-canasta floor, per-side 1,180-point cap.
  - Cross-side checks follow: combined red-three count, then combined 1,180-point cap.
  - Finish-dependent checks finish last: out-side canasta minimum, then the two-player out-side remaining-card rule.
  - `ERROR_HAND_SIDES`: `A hand must include exactly two side entries.`
  - `ERROR_FINISH`: `Choose stock exhausted or a side that went out.`
  - `ERROR_RED_THREE_TOTAL`: `Both sides together cannot record more than 4 red threes.`
  - `ERROR_COMBINED_CARD_POINTS`: `Both sides together cannot exceed 1,180 melded and remaining card points.`
  - `ERROR_TWO_PLAYER_OUT_REMAINING`: `In two-player mode, the side going out must have 0 cards remaining.`
  - Formatters `errorInvalidSide`, `errorInvalidField`, `errorRedThreeRange`, `errorCanastaLimit`, `errorCanastaMeldPoints`, `errorSideCardPoints`, and `errorCanastasToGoOut` produce the side-specific messages tested in `scoring.test.ts`.
  - `WARNING_INITIAL_MELD`: `Melded card points are below this hand's initial-meld requirement.`
- Rule ambiguities resolved in this step:
  - A `HandFinish` is exactly one stock-exhausted value or one side/out/concealed value.
  - The 1,180 cap is derived and tested as `36 × 5 + 48 × 10 + 16 × 20 + 4 × 50`, excluding red threes.
  - A concealed out receives 200 total out points, not 100 plus 200, and is the only side exempt from advisory initial-meld warnings.
  - Validation reports independent structural, numeric, and plausibility errors but does not enforce initial-meld minimums.
  - All four red threes produce +800 on a melded side and −800 on an unmelded side.
- Tests run, counts, and coverage:
  - Focused: `npm test -- canasta --runInBand` — 3 suites, 83 tests, all passing.
  - `npm run typecheck` — passing.
  - `npx eslint src/games/canasta/engine --max-warnings=0 --no-cache` — passing.
  - Full required verification: `npm run lint && npm run typecheck && npm test` — 70 suites and 1,031 tests, all passing.
  - Coverage was not collected; focused tests cover every exported function and validation/scoring branch relevant to Step 1.
- Known issues/gotchas:
  - Step 2 must validate records before scoring; `scoreHand` intentionally assumes already-validated inputs.
  - `initialMeldWarnings` accepts `context` for the shared engine signature even though the requirement only depends on the hand and pre-hand totals.
  - `teamPlayers` returns one player per side in two-player mode and the fixed [0,2]/[1,3] partnerships in four-player mode.
- Step 2 files updated for the real API:
  - Replaced Step 2's proposed Step 1 list with the exact type and function signatures above.
  - Recorded exact error/warning names, `scoreHand`'s validated-input precondition, and that `InvalidHandError` begins in Step 2.
- Commit: `Canasta step 1: engine foundations` (created after verification with the standard co-author trailer)

**Before ending:** patch `canasta-step-02.md` with the real API and commit `Canasta step 1: engine foundations` (include the standard Co-authored-by trailer). Do not start Step 2.
