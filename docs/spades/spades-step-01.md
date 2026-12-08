# Step 1 — Engine foundations: types, config, validation, single-hand scoring

Read [spades-plan.md](./spades-plan.md) first (decisions, rules, contracts, session protocol).

## Context from previous steps
None. Reference implementations to mirror: `src/games/ginRummy/engine/*` and `src/games/cribbage/engine/*` (types/config/scoring/game/index + tests; read the cribbage step 1 Handoff in `docs/cribbage/step-01-engine/plan.md` for conventions such as exported `ERROR_*` message constants). Note: the cribbage dir may not exist yet if that work is not merged; the gin engine is sufficient.

## Goal
Create the pure, fully tested building blocks of the Spades engine under `src/games/spades/engine/`: types, config, validation and the scoring of **one hand** (no cross-hand state yet — that is step 2).

## Tasks
1. `types.ts`: types from the overview contract (`PlayerIndex`, `TeamIndex`, `BidKind`, `PlayerHand`, `HandInput`, `SpadesConfig`, `TeamHandScore`, `HandRecord`, `InvalidHandError` may live in `game.ts` like cribbage).
2. `config.ts`: `getConfig(target: 500 | 300 | 200, blindNil: boolean)` with floors −200 / −150 / −100; constants `TRICKS_PER_HAND = 13`, `MAX_BID = 13`, `PLAYER_COUNT = 4`; `TARGET_OPTIONS` (value + label + floor caption) for the setup UI; `BID_KIND_LABELS`.
3. `teams.ts`: `teamOf`, `partnerOf`, `teamPlayers`, `dealerOf(handNumber, firstDealer)`, `nextPlayer` helpers (pure, tested).
4. `validateHand(input, config)`: collect **all** errors, exported as `ERROR_*` constants: exactly 4 entries; `kind` valid; `bid` an integer 1–13 when `kind === 'bid'` and exactly 0 for nil kinds; `blindNil` rejected when `config.blindNilEnabled` is false; `tricks` an integer 0–13; the four `tricks` sum to 13 (error message should say the current sum).
5. `scoring.ts` → `scoreHand(input, config)`: returns `[TeamHandScore, TeamHandScore]` implementing the overview rules (contract bid/tricks from non-nil players only; made/missed; bags = overtricks + nil bidders' tricks when `nilTricksCountAsBags`; nil/blind nil made/failed points; both-nil team has no contract; `points = bidPoints + bagPoints + nilPoints`). Does **not** apply the 10-bag penalty.
6. `index.ts` barrel (only what exists so far; step 2 extends it).
7. Tests (`*.test.ts`) — table-driven: validation matrix (each error alone and combined, sum 12/14, blind nil disabled); every scoring case: made exactly, made with bags, missed, bid 1 and bid 13, nil made/failed, blind nil made/failed, nil + partner bid (partner makes / misses / nil tricks become bags), both nil (both made, one failed, both failed), nil bidder takes tricks while partner makes bid exactly, team with 0 tricks total, config changes (bag point, `nilTricksCountAsBags: false`), team/partner/dealer helpers for all 4 players and wrap-around.

## Acceptance criteria
- Engine has no React/RN imports and is deterministic.
- Every exported function and every validation error is covered by tests.
- Scoring worked examples in the tests match the overview rules and are written as readable comments/test names so step 4 (rules page) can cross-check them.

## Verify
`npm run lint && npm run typecheck && npm test -- spades`

## Handoff (fill in when done)
- Files created: `src/games/spades/engine/{types,config,teams,game,scoring,index}.ts` and matching `config.test.ts`, `teams.test.ts`, `game.test.ts`, and `scoring.test.ts`.
- Final exported API:
  - Values: `getConfig`, `TRICKS_PER_HAND`, `MAX_BID`, `PLAYER_COUNT`, `TARGET_OPTIONS` (`{ value, label, floorCaption }[]`), `BID_KIND_LABELS`.
  - Validation: `InvalidHandError`, `validateHand`, and all `ERROR_*` constants listed below.
  - Scoring: `scoreHand`.
  - Team helpers: `nextPlayer`, `teamOf`, `partnerOf`, `teamPlayers`, `dealerOf`.
  - Types: the overview Step 1 types plus `SpadesTarget`, `SpadesFloor`, `TargetOption`.
  - `scoreHand` validates its input and throws `InvalidHandError`; `InvalidHandError` therefore lives in `game.ts` in Step 1 rather than being introduced in Step 2.
- Validation error constants:
  - `ERROR_HAND_LENGTH`: "A hand must have exactly 4 player entries."
  - `ERROR_BID_KIND`: "Each bid kind must be Bid, Nil, or Blind Nil."
  - `ERROR_BID_RANGE`: "A numeric bid must be a whole number from 1 to 13."
  - `ERROR_NIL_BID`: "Nil and Blind Nil bids must have a bid value of 0."
  - `ERROR_BLIND_NIL_DISABLED`: "Blind Nil is not enabled for this game."
  - `ERROR_TRICKS_RANGE`: "Tricks must be a whole number from 0 to 13."
  - `ERROR_TRICKS_SUM_PREFIX`: `"The 4 trick counts must total 13; current total is "`; the validator appends the integer sum and a period.
- Scoring decisions/ambiguities resolved:
  - Nil bidder tricks never contribute to the partner's contract. By default they are included in `bagsAdded`, including failed Nil and Blind Nil.
  - When both partners bid Nil, `contractBid` and `contractTricks` are 0 and `madeContract` is `true`; there are no bid points, while Nil bonuses/penalties and bags still score normally.
  - A missed contract has no overtrick bags; Nil tricks can still add bags independently of contract outcome.
  - `TeamHandScore.points` excludes any cross-hand 10-bag penalty, as intended.
- Gotchas:
  - `validateHand` collects errors in player order, then appends the total-tricks error. The same player-level constant can appear more than once.
  - For four integer trick values, the sum error uses the current sum even when one or more values is outside 0–13.
  - `scoreHand` assumes neither cross-hand bag carry nor game-end state; Step 2 owns both.
- Updates made to later step plans: Step 2 now notes the real `TargetOption`, validation/scoring exports, and that `InvalidHandError` already exists.

**Before ending:** update `spades-step-02.md` ("Context from previous steps") with the real API and commit `Spades step 1: engine foundations`.
