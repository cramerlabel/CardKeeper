# Step 3 — Persisted store, selectors, and hydration

Read [canasta-plan.md](./canasta-plan.md) first, then the Handoffs in [canasta-step-01.md](./canasta-step-01.md) and [canasta-step-02.md](./canasta-step-02.md).

## Context from previous steps

- The pure engine under `src/games/canasta/engine` is the only source of validation, scoring, replay, totals, and result data.
- Actual Step 2 aggregation API:
  - `InvalidHandError extends Error` with `readonly errors: string[]`.
  - `createHandRecord(id, number, input, context)` validates, copies the input, and throws `InvalidHandError`.
  - `rebuildHands(entries: readonly Pick<HandRecord, 'id' | 'input'>[], context): HandRecord[]` ignores stored derived fields, validates reached entries, renumbers from 1, and stops after the first winner. Later entries are neither validated nor retained; use `entries.length - rebuilt.length` for the discarded count.
  - `computeHandResults(hands, context): HandResult[]`
  - `computeTotals(hands, context): readonly [number, number]`
  - `getOutcome(totals, config): { winner: TeamIndex | null }`
  - `isGameOver(hands, context): boolean`
  - `computeResult(hands, context): GameResult`
- Actual Step 2 types:
  - `GameContext = { firstDealer: PlayerIndex; config: CanastaConfig }`
  - `SideHandResult = SideHandScore & { totalBefore: number; totalAfter: number; initialMeldRequired: number }`
  - `HandResult = { id: string; number: number; dealer: PlayerIndex; input: HandInput; sides: readonly [SideHandResult, SideHandResult]; warnings: readonly InitialMeldWarning[] }`
  - `Outcome = { winner: TeamIndex | null }`
  - `SideStats = { naturalCanastas: number; mixedCanastas: number; redThrees: number; timesOut: number; concealedOuts: number; bestHand: number | null; worstHand: number | null }`
  - `GameStats = readonly [SideStats, SideStats]`
  - `GameResult = { winner: TeamIndex | null; totals: readonly [number, number]; margin: number; handsPlayed: number; stats: GameStats }`
  - A tie remains in progress. `GameResult` intentionally has no dealer field; `selectDealer` derives the next hand's dealer with the mode-specific `dealerOf`.
- Initial-meld checks are advisory warnings only. They never make an action fail and never make hydration drop a game; only structurally invalid hands do (the sibling stores return `null` for a game whose replay throws).
- Reference stores: `src/games/hearts/store/*`, `src/games/spades/store/*`, `src/games/cribbage/store/*`, and `src/storage/safeStorage.ts`.
- Mirror `ActionResult` (`{ ok: true } | { ok: false; errors: string[] }`), safe storage, sanitize-on-hydrate, finished history, and memoized selector conventions already in the app.

## Goal

Provide a robust persisted `useCanastaStore` for both modes, with tested mutations, safe hydration, and stable Zustand selectors.

## Tasks

1. Add:
   - `src/games/canasta/store/types.ts`
   - `src/games/canasta/store/persistence.ts`
   - `src/games/canasta/store/createCanastaStore.ts`
   - `src/games/canasta/store/selectors.ts`
   - `src/games/canasta/store/index.ts`
   - `src/games/canasta/store/createCanastaStore.test.ts`
2. `types.ts`:
   - `GameStatus`
   - `ActionResult`
   - `CanastaGame` as a discriminated union by `mode` (players tuple and `firstDealer` range tied to the mode; no `target` field)
   - `CanastaState`
   - `StartGameOptions` (discriminated by `mode`)
   - `CanastaActions` and `CanastaStore`
3. Enforce discriminated setup contracts:
   - `fourPlayerTeams` requires four names;
   - `twoPlayer` requires two names;
   - first dealer must fit the player count;
   - there is no target option (the engine's fixed 5,000 applies).
4. `persistence.ts`:
   - `STORAGE_KEY = 'card-keeper/canasta'`
   - `STORAGE_VERSION = 1`
   - `MAX_HISTORY = 20`
   - parse/validate ids, timestamps, mode, player tuple length matching the mode, first dealer in range, status, and hand inputs;
   - ignore any persisted `target` field;
   - rebuild hands through the engine;
   - drop invalid current/history entries without throwing;
   - ignore hand-edited derived score fields;
   - export `sanitizePersistedState` and `migrateState`.
5. `createCanastaStore` actions:
   - `startGame({ mode, names, firstDealer })`
   - `addHand(input)`
   - `updateHand(id, input)` (truncates hands after the new deciding hand; the hand-entry screen confirms first)
   - `undoLastHand()`
   - `finishGame()` for an early finish, requiring at least one hand
   - `abandonGame()` and `clear()`
6. Every scoring/start action returns user-presentable `ActionResult`. Structural validation or replay failure must leave state unchanged; initial-meld warnings never fail an action.
7. `addHand` auto-finishes on a unique winner at/above target and adds the finished game to newest-first history.
8. `updateHand` and `undoLastHand` replay and reopen a finished game when it is no longer decided, removing the corresponding history entry.
9. `finishGame` sets status `finished` without fabricating an engine winner. It records the game in history.
10. Selectors:
   - `selectContext`
   - `selectHandResults`
   - `selectTotals`
   - `selectDealer` (dealer for the next hand)
   - `selectHandNumber`
   - `selectInitialMeldRequirements` (pair for the next hand)
   - `selectResult`
   - `selectIsGameOver`
   - `selectHasSavedGame` (only `inProgress`)
11. Derived arrays/objects must be referentially stable. Memoize by hands-array/config identity using the current sibling-store pattern.
12. `index.ts` wires AsyncStorage, exports `useCanastaHydrated`, and re-exports the public store and types.
13. Tests with in-memory storage:
   - start validation for both modes;
   - add normal/out/stock-exhausted hands;
   - a hand with a meld below its initial-meld requirement is accepted (warning only) and a concealed-out hand below the requirement is accepted;
   - auto-finish, tie continuation, early finish;
   - update and undo (Canasta has no delete action);
   - an edit that lowers an earlier total still replays later hands;
   - formerly finished game reopening and history removal;
   - history cap;
   - corrupt JSON/shape/derived data;
   - hand-edited persisted records and invalid mode/dealer/player-count combinations;
   - a persisted game containing a sub-requirement meld hydrates intact;
   - version migration pass-through;
   - selector referential stability.

## Acceptance criteria

- Corrupt or hand-edited storage never crashes hydration.
- Failed actions preserve the previous state.
- Every action returns `ActionResult` or the documented `void`.
- Selectors do not return unstable derived references.
- `npm run lint && npm run typecheck && npm test` is green.

## Verify

```bash
npm run lint && npm run typecheck && npm test
```

## Handoff (fill in when done)

- Scope completed/deferred:
- Files created/changed:
- Final store types/actions/selectors:
- Exact storage key/version/history cap:
- Runtime setup validation and error strings:
- Hydration/migration behavior:
- History/reopen/early-finish/truncation semantics:
- Selector cache keys and referential-stability tests:
- Tests run, counts, and coverage:
- Known issues/gotchas:
- Steps 4, 5, 7, 8, and 9 updated for the real API:
- Commit:

**Before ending:** patch dependent step files with actual store and selector APIs; commit `Canasta step 3: persisted store`. Do not start Step 4.
