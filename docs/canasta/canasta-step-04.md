# Step 4 — Rules, registry, home, and shared integration

Read [canasta-plan.md](./canasta-plan.md) first, then the Handoffs in [canasta-step-01.md](./canasta-step-01.md), [canasta-step-02.md](./canasta-step-02.md), and [canasta-step-03.md](./canasta-step-03.md).

## Context from previous steps

- The engine owns every scoring constant and result calculation. Rules content must import or synchronize from it.
- The persisted store and selectors are defined in Step 3. Use the real Step 3 Handoff rather than the proposed API here.
- Current shared infrastructure includes the Hearts/Spades saved-game builder, list-based setup helpers, `ContinueGameCard`, `GameMenu`, theme helpers, and the root ErrorBoundary reset.
- Spades' Step 4 Handoff already recorded a reuse verdict: `GameMenu`, `WinnerBanner`, and `ScoreBreakdown` are reused unchanged for two-side games; `ScorePanel` and `HandHistory` are Gin-specific and not reusable. Start the audit from that verdict and only re-verify against current code.
- `loadLastNameList(storage, key, maxPlayers = 3)` defaults to a maximum of 3 names, so Canasta must request 4 explicitly.
- Read the final Handoffs and current code before touching `registry.ts`, `rules/index.ts`, `_layout.tsx`, `src/app/index.tsx`, or `src/features/home/*`; these files are merge-sensitive.
- Canasta stays unavailable in this step so no incomplete route is reachable.

## Goal

Add accurate rules and all shared integration points while keeping Canasta visibly "coming soon."

## Tasks

1. Add `src/games/rules/canasta.ts` and register it in `src/games/rules/index.ts`.
2. Rules content must include:
   - `Goal` and `Winning the game` sections required by the shared rules tests;
   - both two-player and four-player variants;
   - deck, hand size, draw/discard summary;
   - the fixed 5,000 target and the canastas required to go out (one in four-player, two in two-player);
   - card values and initial-meld table, including that a concealed out has no minimum and that the app only warns about a short meld;
   - canasta/out/concealed bonuses;
   - red-three rules (including 800 for all four, and −100 each / −800 for an unmelded side) and remaining-card rules;
   - exact-tie continuation;
   - a worked hand example;
   - `Using Card Keeper`.
3. Import constants from the Canasta engine wherever the rules type permits. Add synchronization tests proving documented values and the worked example match engine functions.
4. Add a Canasta registry entry:
   - id `canasta`
   - route `/canasta/setup`
   - an icon available in `MaterialCommunityIcons`
   - `playerCount: { oneOf: [2, 4] }`
   - `available: false`
   - extend `GameDefinition['playerCount']` in `src/games/types.ts` to also accept `{ readonly oneOf: readonly number[] }`, and extend `formatPlayerCount` so it returns "2 or 4 players" (and "2, 3 or 4 players" for longer lists); update `playerCount.test.ts` and the registry test. Existing numeric and `[min, max]` values must format exactly as before.
5. Extend saved-game types and `buildSavedGames`:
   - two-player output has individual names and totals;
   - four-player output has two partnership labels and totals, using the existing `teamLabel`/name helper pattern where suitable;
   - progress label uses completed hands;
   - route is `/canasta/scoreboard`;
   - discard calls `useCanastaStore.getState().abandonGame()`.
6. Wire `src/app/index.tsx` to hydrate/subscribe to Canasta and withhold the Continue card while the registry entry is unavailable.
7. Add Canasta's `clear()` to the root `ErrorBoundary` reset.
8. Add the Canasta names memory under the setup helper conventions, preserving existing list validation behavior:
   - `CANASTA_NAMES_STORAGE_KEY = 'card-keeper/canasta/last-names'`;
   - the saved list is the last started game's names, so its **length encodes the mode** (2 → two-player, 4 → four-player);
   - a Canasta loader built on `loadLastNameList(storage, key, 4)` that rejects a length of 3 and returns `{ mode, names } | null`;
   - saving stores only the active names (2 or 4) via `saveLastNameList`.
9. Audit these generic components and document a reuse verdict (starting from the Spades verdict above):
   - `GameMenu`
   - scoreboard player/team panels
   - history rows/lists
   - `WinnerBanner`
   - result breakdown components
   - `ContinueGameCard`
10. Generalize only where behavior remains semantic. Do not make a generic component expose Hearts/Gin labels that are wrong for Canasta.
11. Add tests for:
   - rules registration/content sync;
   - registry invariants and "2 or 4 players" formatting (plus unchanged existing formats);
   - saved-game builder in both modes;
   - home Continue/discard source selection;
   - two-/four-name helper persistence, mode-from-length loading, rejection of 3 names, and duplicate validation;
   - root reset, if current test patterns support it.

## Acceptance criteria

- Canasta displays as "coming soon" with a complete, engine-consistent rules page.
- No route linked from the UI is broken.
- Existing Gin Rummy, Cribbage, Hearts, and Spades behavior remains unchanged.
- Shared UI changes are test-covered and semantics are documented.
- `npm run lint && npm run typecheck && npm test` is green.

## Verify

```bash
npm run lint && npm run typecheck && npm test
```

## Handoff (fill in when done)

- Scope completed/deferred:
- Files created/changed:
- Rule structure and engine synchronization approach:
- Final registry entry (including the `playerCount: { oneOf: [2, 4] }` type/format change):
- Saved-game/Continue helper signatures for each mode:
- Name storage helper/key and mode-from-length loader:
- Shared-component reuse verdict:
- Tests run, counts, and coverage:
- Known issues/gotchas and merge-sensitive files:
- Steps 5, 6, 8, and 9 updated for actual integrations:
- Commit:

**Before ending:** patch later step files with the shared APIs and reuse verdict; commit `Canasta step 4: rules and shared integration`. Do not flip `available: true` and do not start Step 5.
