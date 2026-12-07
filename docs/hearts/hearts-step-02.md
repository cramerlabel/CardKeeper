# Step 2 — Engine: game aggregation (totals, outcome, result, stats)

Read [hearts-plan.md](./hearts-plan.md) first, then the Handoff of [step 1](./hearts-step-01.md).

## Context from previous steps
- `src/games/hearts/engine/{types,config,players,scoring,index}.ts` exist with `validateHand`, `scoreHand`, `isMoon`, `getConfig`, `dealerOf`, `nextPlayer`, `passDirectionOf`, `PASS_LABELS`, `TARGET_OPTIONS`, `MOON_RULE_OPTIONS`, constants (`PLAYER_COUNT`, `HEARTS_PER_HAND`, `QUEEN_POINTS`, `HAND_POINTS`, `DEFAULT_TARGET`, `DEFAULT_MOON_RULE`) and types (`PlayerIndex`, `MoonRule`, `PassDirection`, `TargetScore`, `HeartsConfig`, `GameContext`, `HandInput`, `HandScore`, `HandRecord`). See the step 1 Handoff for details.
- **Deviation from the overview contract:** the sum error is `errorHeartsSum(sum)` (a function returning the message), not an `ERROR_HEARTS_SUM` constant. `validateHand` reports at most one hearts error (count, else range, else sum) plus the queen error; the queen check always runs.
- `scoreHand` returns `{ raw, points, shooter }` where `raw` always sums to 26 and `points` applies the moon rule (`othersAdd`: shooter 0, others +26; `shooterSubtracts`: shooter −26, others 0). Moon detection is `hearts[queen] === 13`.
- Reference for rebuild/aggregate patterns: `src/games/cribbage/engine/{game,scoring}.ts` (`rebuildEvents` throws `InvalidScoreError` on an invalid entry and truncates after the winning event; `computeResult`), the gin engine, and — if landed — `src/games/spades/engine/{game,scoring}.ts` (same `rebuildHands`/`computeHandResults`/`computeResult` shape).

## Goal
Everything that depends on the sequence of hands: running totals, the lowest-wins game-over rule with the tie-break, the result summary, per-player stats, and hand rebuilding for edits.

## Tasks
1. `game.ts`:
   - `InvalidHandError` (with `errors: string[]`), `createHandRecord(id, number, input, config)` (throws on `validateHand` errors).
   - `rebuildHands(entries: { id, input }[], ctx)`: recompute in order, renumber from 1, **stop after the hand that decides the game**, throw `InvalidHandError` on an invalid entry (the store must catch it).
2. `scoring.ts` additions:
   - `computeHandResults(hands, ctx): HandResult[]` — per hand `{ id, number, dealer, pass, raw, points, shooter, totalsAfter }`.
   - `computeTotals(hands, ctx): [n,n,n,n]` (`[0,0,0,0]` for no hands).
   - `getOutcome(totals, config)` (pure; used by `isGameOver`, `computeResult`, `rebuildHands`): over iff `max ≥ target` and the minimum is held by exactly one player; returns `{ over, winner }`.
   - `isGameOver(hands, ctx)`.
   - `computeResult(hands, ctx)` → `{ winner, ranking, totals, margin, handsPlayed, stats }`. `ranking` lists all four players ordered by total ascending with competition ranks (ties share a rank, e.g. 1,2,2,4); `margin` = runner-up total − winner total (0 when no winner); `stats: PlayerStats[4]` = `{ moons, queens, heartsTaken, cleanHands, bestHand, worstHand }` (`cleanHands` = hands where that player scored 0 *or less*; `best/worstHand` = lowest/highest single-hand points, `null` when no hands; a moon victim's 26 counts as worst). `winner` is `null` when no hand has decided the game (callers present an early finish as "leader by lowest score", which may itself be tied).
3. `index.ts`: re-export the full public API.
4. Tests: running totals over several hands; dealer/pass rotation in `HandResult`; `getOutcome` matrix (nobody over target, one over with unique lowest, two over, **over target but lowest tied → continue**, lowest tied but nobody over, exactly equal to target, negative totals under `shooterSubtracts`, moon pushing three players over at once); `rebuildHands` truncation + renumbering + invalid-entry throws; edit-in-the-middle changes the winner / revives a game that had been decided; `computeResult` for in-progress / decided / early-finish with tied leader; stats over several hands including moons under both rules; empty hand list.

## Acceptance criteria
- Editing any past hand then calling `rebuildHands` + `computeHandResults` gives totals identical to replaying from scratch (add a property-style test using a small deterministic pseudo-random generator of valid hands).
- Engine stays free of React/RN imports; all new exports have tests.

## Verify
`npm run lint && npm run typecheck && npm test -- hearts`

## Handoff (fill in when done)
- Files created/changed: new `src/games/hearts/engine/game.ts` (+ `game.test.ts`); extended `scoring.ts`, `types.ts`, `index.ts` and `scoring.test.ts`. The engine has 100% statement/branch/function/line coverage and no React/RN/Expo imports.
- Final exported API additions: `InvalidHandError` (`errors: string[]`, `message` = errors joined by a space), `createHandRecord(id, number, input, config)` (validates, throws, copies the `hearts` array), `rebuildHands(entries, ctx)`, `computeHandResults(hands, ctx)`, `computeTotals(hands, ctx)`, `getOutcome(totals: readonly number[], config)`, `isGameOver(hands, ctx)`, `computeResult(hands, ctx)`; + types `HandEntry` (`{ id; input }`), `HandResult` (`{ id, number, dealer, pass, queen, raw, points, shooter, totalsAfter }`), `Outcome` (`{ over; winner }`), `RankingEntry` (`{ player, total, rank }`), `PlayerStats` (`{ moons, queens, heartsTaken, cleanHands, bestHand, worstHand }`), `GameResult` (`{ winner, ranking, totals, margin, handsPlayed, stats }`). `getOutcome` takes totals directly (not hands), so UI previews can call it with hypothetical totals. `stats` is a plain `PlayerStats[]` of length 4 (not a tuple). Step 6 added the explicit `queen` player index to `HandResult` because the queen taker cannot always be reconstructed unambiguously from `raw`.
- `computeResult` when nobody has won: `winner` is `null` (`getOutcome` says the game is not over), `margin` is `0`, and `ranking` is still fully populated, ordered by total ascending with competition ranks (ties share a rank and keep player order, e.g. 1,2,2,4). For an early finish the summary should treat the players with `rank === 1` as the leaders: one leader ⇒ "leader by lowest score", more than one ⇒ "tied" (e.g. two moons leave `26/26/52/52`, so players 0 and 1 are both rank 1). When `winner` is set, `ranking[0].player === winner` and `margin = ranking[1].total − ranking[0].total` (always > 0, since a winner has a unique lowest total). `stats.cleanHands` counts hands scoring 0 *or less*; `bestHand`/`worstHand` are lowest/highest single-hand `points` (moon-rule applied, so a moon victim's 26 is a worst hand) and are `null` with no hands. `moons`/`queens`/`heartsTaken` count the shooter, queen taker and raw hearts from the inputs.
- Gotchas:
  - `computeHandResults` derives dealer and pass direction from `hand.number`, so hands must be numbered by `createHandRecord`/`rebuildHands` (the store should never hand-build records).
  - `rebuildHands` validates only up to and including the deciding hand; entries after it are dropped without being validated. Totals/results/winner are computed from the hands passed in, so callers rely on `rebuildHands` having truncated them.
  - Under `othersAdd` the **shooter** scores 0 and everyone else 26 (`[0,0,13,0]` with the queen on player 2 ⇒ `26/26/0/26`). Two moons by different players leave the lowest tied, which correctly keeps the game going even though players are over the target.
  - Tests: `scoring.test.ts` holds the aggregation tests (fixtures documented with hand-computed totals); `game.test.ts` holds `createHandRecord`/`rebuildHands`, the edit scenarios (change winner, revive a decided game, decide earlier) and a seeded property test comparing `rebuildHands` + `computeHandResults` against an independent from-scratch replay for both moon rules.
- Updates made to later step plans: `hearts-step-03.md` "Context from previous steps" now lists the real engine API. Steps 6, 7 and 9 already match it (`getOutcome(totals, config)`, `computeResult` shape).

**Before ending:** update `hearts-step-03.md` with the real API and commit `Hearts step 2: game aggregation`.
