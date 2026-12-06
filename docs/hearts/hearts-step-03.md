# Step 3 — Persisted store

Read [hearts-plan.md](./hearts-plan.md) first, then the Handoffs of [step 1](./hearts-step-01.md) and [step 2](./hearts-step-02.md).

## Context from previous steps
- Engine lives in `src/games/hearts/engine` (see the Handoffs for the real API). Public API used by the store: `rebuildHands(entries: { id, input }[], ctx)` (**throws `InvalidHandError`** on an invalid entry — catch it in `updateHand` and in sanitize-on-hydrate; it renumbers from 1 and drops hands after the deciding hand), `createHandRecord(id, number, input, config)` (also throws `InvalidHandError`; use it in `addHand` for id/number assignment), `computeHandResults(hands, ctx)`, `computeTotals(hands, ctx)`, `computeResult(hands, ctx)`, `isGameOver(hands, ctx)`, `getOutcome(totals, config)`, `dealerOf`, `passDirectionOf`, `getConfig(target, moonRule)`. `GameContext` is `{ firstDealer, config }` — build it with `getConfig(game.target, game.moonRule)` and memoise it per game. `createHandRecord`/`validateHand` do not know whether the game is already over — the store must reject `addHand` on a finished game. `computeResult().winner` is `null` for an in-progress game *and* for an early finish (see the step 2 Handoff for tied leaders).
- Reference implementation: `src/games/ginRummy/store/*` and `src/games/cribbage/store/*` (+ `createGinStore.test.ts` / `createCribbageStore.test.ts`); and, if landed, `src/games/spades/store/*` (identical structure minus drafts/bags). Mirror structure, `ActionResult`, `createSafeStorage` (`src/storage/safeStorage.ts`), sanitize-on-hydrate, `withHistory`, and WeakMap-memoised selectors (Zustand v5 needs stable selector results). Check the cribbage/spades store Handoffs for whether `ActionResult`/`GameStatus` were shared or redefined locally and do the same.

## Goal
A persisted `useHeartsStore` with the actions/selectors from the overview contract.

## Tasks
1. `types.ts`: `HeartsGame`, `HeartsState` (`currentGame`, `history`), `HeartsActions`, `HeartsStore`, `StartGameOptions`.
2. `persistence.ts`: `STORAGE_KEY = 'card-keeper/hearts'`, `STORAGE_VERSION = 1`, `MAX_HISTORY = 20`, `deriveStatus`, `parseGame` (validate id/startedAt/4 string players/target ∈ {50,100,150}/moonRule ∈ the two values/firstDealer 0–3/hands shape; rebuild hands via the engine; drop an unusable game), `sanitizePersistedState`, `migrateState`.
3. `createHeartsStore.ts` actions:
   - `startGame({ names, target, moonRule, firstDealer })` — blank names become "Player N"; replaces any current game; empty hands.
   - `addHand(input)` — fails when no game/finished/invalid; assigns id + number; auto-finishes when the engine says the game is over and pushes to history.
   - `updateHand(id, input)` — rebuild all hands; truncation after a deciding hand; reopen the game (and remove it from history if it was auto-finished and is now undecided — mirror gin/cribbage/spades behaviour exactly).
   - `undoLastHand()`, `finishGame()` (early end; requires ≥ 1 hand), `abandonGame()`, `clear()`.
   - History: finished games newest first, capped.
4. `selectors.ts`: memoised `selectHandResults`, `selectResult`; `selectTotals`, `selectContext` (stable per game), `selectDealer` (from `hands.length + 1`), `selectHandNumber`, `selectPassDirection` (for the *next* hand), `selectIsGameOver`, `selectHasSavedGame` (true only for an `inProgress` game).
5. `index.ts`: `useHeartsStore = createHeartsStore(AsyncStorage)`, `useHeartsHydrated`, re-exports.
6. Tests with in-memory storage: start/add/update/undo, win by target (unique lowest), **tie for lowest keeps the game in progress**, finish early, history cap, corrupt storage, hand-edited persisted hands, invalid moon rule/target dropped, version migration passthrough, selector referential stability.

## Acceptance criteria
- Every action returns user-presentable error strings via `ActionResult`; corrupt/hand-edited storage never throws on hydrate.
- Selector tests prove stable references.

## Verify
`npm run lint && npm run typecheck && npm test -- hearts`

## Handoff (fill in when done)
- Files created: `src/games/hearts/store/{types,persistence,createHeartsStore,selectors,index}.ts` and `createHeartsStore.test.ts`.
- Final store API (deviations from the overview contract):
  - `useHeartsStore` persists `HeartsState` as `{ currentGame, history }` at `card-keeper/hearts`, version 1.
  - `StartGameOptions` is `{ names: readonly [string, string, string, string], target: 50 | 100 | 150, moonRule, firstDealer: PlayerIndex }`; `startGame(options)` returns `ActionResult` and validates the runtime player count, target, moon rule and dealer.
  - `HeartsGame` has `players` as a four-item tuple plus `target`, `moonRule`, `firstDealer`, `hands` and `status`.
  - Actions: `startGame`, `addHand`, `updateHand`, `undoLastHand`, `finishGame` return `ActionResult`; `abandonGame` and `clear` return `void`.
  - Selectors: `selectContext`, `selectHandResults`, `selectTotals`, `selectResult`, `selectIsGameOver`, `selectHasSavedGame`, `selectDealer`, `selectHandNumber`, `selectPassDirection`. The dealer/number/pass selectors describe the **next** hand and return `null` with no game; derived array/object selectors return stable references.
  - `createHeartsStore(storage)` is exported for isolated storage tests; `useHeartsHydrated()` reports persisted hydration completion.
- Behaviour notes (`updateHand` reopening a finished game, early finish):
  - `addHand` rejects finished games, auto-finishes on a unique lowest total once someone reaches the target, and records that game in newest-first history.
  - `updateHand` and `undoLastHand` replay every input with `rebuildHands`, renumber, truncate hands after the deciding hand, then explicitly re-request in-progress status. A formerly finished game reopens and leaves history when the edited/remaining hands are undecided.
  - `finishGame` permits an early finish only after at least one hand. `selectIsGameOver` remains the engine outcome (so it is false after an early finish), while `computeResult` retains `winner: null` and ranking for the current leader/tie.
  - History is finished games only, newest first, capped at 20. `abandonGame` preserves existing history; `clear` removes both the current game and history.
- Gotchas:
  - Hydration validates and rebuilds all hands from their inputs; stored record numbers and extra/tampered scoring fields are ignored. Invalid games are dropped without throwing.
  - A tied lowest total intentionally does not finish the game even while other players are at/above the target.
  - Selector memoisation is keyed by the hands-array identity; all store commits replace the array for hand mutations, while the context cache is keyed by setup (`target`, `moonRule`, `firstDealer`).
  - Safe persistence storage converts failed reads into empty hydration and reports failed writes through the existing `console.warn`.
- Updates made to later step plans: `hearts-step-04.md` and `hearts-step-05.md` now document the real four-player `StartGameOptions`, exported store/hydration/selectors and `ActionResult` behavior.

**Before ending:** update `hearts-step-04.md` and `hearts-step-05.md` with the real API (`startGame` options, `clear`, selectors) and commit `Hearts step 3: store`.
