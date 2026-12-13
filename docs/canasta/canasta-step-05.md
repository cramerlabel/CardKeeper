# Step 5 — Setup screen

Read [canasta-plan.md](./canasta-plan.md) first, then the Handoffs of steps [3](./canasta-step-03.md) and [4](./canasta-step-04.md).

## Context from previous steps

- Store: use the actual Step 3 `startGame`, hydration hook, `selectHasSavedGame`, and `ActionResult` API. The planned call is `startGame({ mode, names, firstDealer })` (no target).
- Four-player mode requires four seating-order names; two-player mode requires two names. Both play to a fixed 5,000, so there is no target control.
- Step 4 defines the Canasta last-names key (`card-keeper/canasta/last-names`, list length 2 or 4 encodes the mode), its mode-from-length loader, shared name validation, rules route, and any generalized dealer/name UI.
- Reference screens: `src/app/hearts/setup.tsx`, `src/app/spades/setup.tsx`, and `src/app/gin/setup.tsx`. Re-read current code and Handoffs for saved-game confirmation, last-name prefill, keyboard behavior, random dealer, and responsive layout.
- Canasta is still `available: false`. Reach it directly in development (`cardkeeper://canasta/setup`) and do not flip availability here.
- `/canasta/scoreboard` does not exist until Step 8. Use the established `router.replace('/canasta/scoreboard' as never)` pattern.

## Goal

`src/app/canasta/setup.tsx` configures and starts either Classic mode with clear target, seating, and partnership guidance.

## Tasks

1. Add:
   - `src/app/canasta/setup.tsx`
   - `src/features/setup/canastaSetup.ts`
   - `src/features/setup/canastaSetup.test.ts`
   - `src/features/setup/canastaSetupScreen.test.tsx`
2. Controls:
   - Variant segmented control: `2 players` / `4 players · teams`
   - two or four `NameField`s, in seating order
   - four-player help: "Partners sit across: Players 1 and 3 vs. Players 2 and 4."
   - a read-only note in both modes: "First to 5,000 wins." (value from the engine's `TARGET_SCORE`); no target control
   - first dealer chips for current players plus `Random`
3. Switching 2↔4 players must preserve typed text for all four slots. A selected dealer outside the new player count becomes `Random`.
4. Use list name validation:
   - trim names;
   - flag duplicate names case-insensitively on the later field;
   - blank names become the existing default convention (`Player N`) only if it remains consistent with current setup screens.
5. Add pure helpers:
   - `resolveFirstDealer(choice, playerCount, random = Math.random)`
   - `normalizeDealerChoice(choice, playerCount)`
   - `buildSetup(raw, random = Math.random)`
6. `buildSetup` returns the exact discriminated store `StartGameOptions` object plus inline validation state. Randomness is injectable and is called only when Start resolves a `Random` choice.
7. Remember the last started game's names with the Step 4 Canasta key and loader:
   - on mount, prefill from the saved list: length 2 selects two-player, length 4 selects four-player (remaining slots stay empty); no saved list means two-player with empty names;
   - on Start, save only the active names (2 or 4);
   - persistence is best-effort and never blocks setup. Do not silently swallow failures without following the repository's established warning pattern.
   - Step 9's "New game" relies on this memory to restore the finished game's mode and names.
8. If a Canasta game is in progress:
   - warn "Start a new game? This replaces the saved game."
   - do not replace until confirmed.
9. Link to `openRules('canasta')`.
10. Layout:
    - 320–360dp phone portrait;
    - keyboard open;
    - landscape/tall tablet split columns;
    - font scale 1.5;
    - 48dp controls and no clipped action button.
11. Tests:
    - mode switching preserves names;
    - no target control is rendered in either mode and the fixed 5,000 note is shown;
    - random and explicit dealer;
    - duplicate validation;
    - saved-game replace confirmation;
    - exact store call and replacement route;
    - remembered names prefill the correct mode for both lengths, and a saved list of 3 names is ignored.

## Acceptance criteria

- Start creates the exact mode/player/first-dealer shape with empty hands.
- Invalid names and invalid dealer/mode data block Start with readable inline copy.
- No target can be chosen; both modes play to the engine's 5,000.
- Layout remains usable with keyboard open and enlarged text.
- `npm run lint && npm run typecheck && npm test` is green.

## Verify

```bash
npm run lint && npm run typecheck && npm test
```

Perform a direct-route screen/device check at 360dp portrait, landscape, and tablet width.

## Handoff (fill in when done)

- Scope completed/deferred:
- Files created/changed:
- Final setup helper signatures and types:
- Mode/name storage behavior (length-encodes-mode prefill):
- Random-dealer behavior and edge cases:
- Saved-game guard and exact navigation:
- Responsive layout breakpoints:
- Error strings consumed by tests/UI:
- Tests run, counts, screenshots, and device checks:
- Known issues/gotchas:
- Step 8 files updated for actual setup output/route behavior:
- Commit:

**Before ending:** patch `canasta-step-08.md` with the actual setup/store result; commit `Canasta step 5: setup screen`. Do not start Step 6.

