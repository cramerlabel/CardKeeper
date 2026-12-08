# Step 2 — Engine: game aggregation (bags, totals, winner, stats)

Read [spades-plan.md](./spades-plan.md) first, then the Handoff of [step 1](./spades-step-01.md).

## Context from previous steps
- `src/games/spades/engine/{types,config,teams,game,scoring,index}.ts` exist (plus 59 focused tests).
- Step 1 exports `getConfig`, `TRICKS_PER_HAND`, `MAX_BID`, `PLAYER_COUNT`, `TARGET_OPTIONS` (`{ value, label, floorCaption }[]`), `BID_KIND_LABELS`, `nextPlayer`, `teamOf`, `partnerOf`, `teamPlayers`, and `dealerOf`.
- `validateHand(input, config)` returns all player errors then a dynamic tricks-total error. Step 1 Handoff lists each `ERROR_*` string and `ERROR_TRICKS_SUM_PREFIX`.
- `scoreHand(input, config)` validates and throws `InvalidHandError`, then returns stable `[TeamHandScore, TeamHandScore]` values. A both-Nil team has `contractBid: 0`, `contractTricks: 0`, and `madeContract: true`.
- `InvalidHandError` already exists in `game.ts`; Step 2 should reuse it for `createHandRecord`.
- `GameContext`, `HandRecord`, and all overview Step 1 types exist. `SpadesTarget`, `SpadesFloor`, and `TargetOption` are additional exported convenience types.
- Reference for rebuild/aggregate patterns: `src/games/cribbage/engine/{game,scoring}.ts` (`rebuildEvents` throws `InvalidScoreError` on an invalid entry and truncates after the winning event; `computeResult`), and the gin engine.

## Goal
Add everything that depends on the sequence of hands: bag carry-over and penalties, running totals, game-over detection, the result summary, and hand rebuilding for edits.

## Tasks
1. `game.ts`:
   - `createHandRecord(id, number, input, config)` (uses the existing `InvalidHandError` and throws on `validateHand` errors).
   - `rebuildHands(entries: { id, input }[], ctx)`: recompute in order, renumber from 1, **stop after the hand that decides the game**, throw `InvalidHandError` on an invalid entry (the store must catch it).
2. `scoring.ts` additions:
   - `computeHandResults(hands, ctx): HandResult[]` — per hand: `{ number, dealer, teams: [TeamHandScore & { bagPenalty: number, bagsAfter: number, pointsWithPenalty: number, totalAfter: number }, …] }`. Bag carry: `bags = prev + bagsAdded`; `while (bags >= bagLimit) { bags -= bagLimit; penalty += bagPenalty }`.
   - `computeTotals`, `computeBags` (derive from `computeHandResults`; return `[0, 0]` for no hands).
   - `getOutcome(totals, config)` (pure; used by `isGameOver`, `computeResult`, `rebuildHands`) implementing the overview game-end rules: target / floor / both over (higher wins) / exact tie (no winner, continue) / target-vs-floor.
   - `isGameOver(hands, ctx)`.
   - `computeResult(hands, ctx)` → `{ winner, reason, totals, bags, margin (winner − loser, 0 when no winner), handsPlayed, nil: NilStats[4], bagPenalties: [n, n] }`; `NilStats = { attempted, made, blindAttempted, blindMade }` per player; `winner` is `null` when no hand has decided the game (callers decide how to present an early finish).
3. `index.ts`: re-export the full public API.
4. Tests: bag accumulation and penalty at exactly 10, at 9→10, a single hand crossing 10 twice (e.g. 9 bags carried, then a hand where both partners bid nil and take 13 tricks between them = 13 bags → 22 → two penalties, 2 bags left), penalty reducing a score below the floor, running totals over several hands, dealer rotation in `HandResult`, `getOutcome` matrix (each overview rule incl. exact tie and both ≥ target), `rebuildHands` truncation + renumbering + invalid entry throws, edit-in-the-middle changes later bag penalties and winner, `computeResult` for in-progress / target win / floor loss / early-finish, nil stats for several hands, empty hand list.

## Acceptance criteria
- Editing any past hand and calling `rebuildHands` + `computeHandResults` gives totals and bag penalties identical to replaying from scratch (add a property-style test with a small deterministic generator of random valid hands).
- Engine stays free of React/RN imports; all new exports have tests.

## Verify
`npm run lint && npm run typecheck && npm test -- spades`

## Handoff (fill in when done)
- Files created/changed:
  - `src/games/spades/engine/{types,game,scoring,index}.ts`
  - `src/games/spades/engine/aggregation.test.ts` (42 aggregation/rebuild/result cases, with the focused suite at 101 tests total)
- Final exported API additions:
  - `createHandRecord`, `rebuildHands`
  - `computeHandResults`: returns `HandResult[]`; each result is `{ id, number, dealer, input, teams }`, where `teams` is `[TeamHandResult, TeamHandResult]`.
  - `TeamHandResult = TeamHandScore & { bagPenalty, bagsAfter, pointsWithPenalty, totalAfter }`.
  - `computeTotals`, `computeBags`, `getOutcome`, `isGameOver`, `computeResult`.
  - `getOutcome` returns `{ winner: TeamIndex | null, reason: 'target' | 'floor' | null }`.
  - `NilStats = { attempted, made, blindAttempted, blindMade }`; `GameResult.nil` is the four-player tuple.
- Behaviour of `computeResult` when nobody has won (early finish):
  - `winner` and `reason` stay `null`, `margin` is `0`, and `totals`, `bags`, Nil stats and bag penalties still describe all played hands.
  - The game-over summary should present an early-finish/leader-by-points state based on `totals`; if totals are tied, present a tie. It must not infer a natural `winner` from score alone.
- Gotchas:
  - `bagPenalty` is the positive points amount deducted from a hand (`pointsWithPenalty = points - bagPenalty`).
  - A single hand can apply multiple bag penalties; bag carry is always reduced by the configured limit in a loop.
  - `NilStats.attempted/made` count regular Nil only; `blindAttempted/blindMade` track Blind Nil separately.
  - `HandResult.id` supports history edits, and `HandResult.input` preserves the per-player bids needed for Nil badges and contract labels in Step 6.
  - An exact threshold tie has no winner, so `rebuildHands` continues replaying. Entries after a deciding hand are not validated or retained.
  - `getOutcome` gives target precedence over floor when one team reaches the target while the opponent crosses the floor.
- Updates made to later step plans: Step 3 and Step 6 now record the real `HandResult`, `GameResult`, Nil-stat and early-finish contracts.

**Before ending:** update `spades-step-03.md` with the real API and commit `Spades step 2: game aggregation`.
