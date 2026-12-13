# Step 8 — Scoreboard screen and going live

Read [canasta-plan.md](./canasta-plan.md) first, then the Handoffs of steps [3](./canasta-step-03.md)–[7](./canasta-step-07.md).

## Context from previous steps

- Step 3 provides the persisted store, hydration hook, selectors, and menu actions.
- Step 4 wires Canasta rules, registry (still unavailable), saved-game data, home discard, and root reset.
- Step 5 defines the exact setup result and starts games with the correct mode/players/target/dealer.
- Step 6 defines the final panel/history component props and mode-aware side labels.
- Step 7 defines the final `/canasta/hand` add/edit route, `handId` behavior, and snapshots.
- Reference screen: `src/app/hearts/scoreboard.tsx` for hydration/focus redirects and `src/app/spades/scoreboard.tsx` for two-side partnership presentation.
- `/canasta/game-over` is created in Step 9. When a saved/completed game is present, redirect with the established `router.replace('/canasta/game-over' as never)` pattern.

Replace these proposed details with the actual APIs from completed Handoffs before implementation.

## Goal

`src/app/canasta/scoreboard.tsx` is the main playing screen. Wire the complete setup/score/edit/undo/resume flow and only then expose Canasta from the home grid.

## Tasks

1. Add:
   - `src/app/canasta/scoreboard.tsx`
   - `src/features/canastaScoreboard/canastaScoreboardScreen.test.tsx`
   - update shared home/registry tests as needed.
2. Header shows:
   - mode;
   - hand number;
   - target;
   - next dealer;
   - menu.
3. Render two Step 6 panels:
   - two-player names for individual mode;
   - partnership labels for four-player mode;
   - current totals, leader/tie state, target progress, initial meld requirement, latest delta.
4. Primary action **Score hand** opens `/canasta/hand`.
5. History:
   - newest-first;
   - rows open `/canasta/hand?handId=<id>`;
   - edit stable record ids, never array indexes.
6. Menu using the shared `GameMenu` if the Step 4 verdict confirms it:
   - Undo last hand;
   - End game now;
   - Abandon game;
   - How to play (`openRules('canasta')`);
   - Back to menu.
7. Confirm destructive/ending actions consistently with sibling games.
8. Focus/hydration routing:
   - wait for persisted hydration;
   - no game → home/setup according to the app's established pattern;
   - `status === 'finished'` → `/canasta/game-over`;
   - history-only game should not be resumable.
9. Announce meaningful score/undo/dealer changes through accessibility copy. Do not announce every re-render.
10. Home Continue card:
    - individual names/totals in two-player mode;
    - two partnership labels/totals in four-player mode;
    - Continue route `/canasta/scoreboard`;
    - discard calls `abandonGame`.
11. **Go live only after tests pass:** set `available: true` in `src/games/registry.ts`, update `README.md`'s playable-games copy, and update registry coverage.
12. Responsive requirements:
    - 360×740 portrait keeps current sides and primary action visible;
    - history scrolls independently;
    - 740×360 landscape and tablet use a deliberate split/two-column layout;
    - font scale 1.5 does not hide the primary action or menu.
13. Regression scenarios:
    - new game → add → edit prior hand → undo;
    - both modes played to the fixed 5,000;
    - editing an earlier hand so it decides the game shows the Step 7 truncation confirmation;
    - game kill/restart and Continue;
    - tie at target continues;
    - early finish and abandon;
    - both modes with all home game cards present.

## Acceptance criteria

- The complete playable loop works for both modes.
- Saved games resume and discard correctly from home.
- Finished/current games route to the game-over screen without treating history as resumable.
- Editing and undo recompute all totals from the engine/store.
- Canasta becomes available only when every linked route exists.
- `npm run lint && npm run typecheck && npm test` is green.

## Verify

```bash
npm run lint && npm run typecheck && npm test
```

Manual emulator walkthrough in both modes, portrait/landscape, phone/tablet, and font scale 1.5.

## Handoff (fill in when done)

- Scope completed/deferred:
- Files created/changed:
- Final route state machine and hydration behavior:
- Panel/history imports and props:
- Exact add/edit/menu actions and route calls:
- Home Continue/discard mode-specific behavior:
- Layout breakpoints, independent scrolling, and text-scale behavior:
- Availability/README changes:
- Tests run, counts, screenshots, and device checks:
- Known issues/gotchas:
- Step 9 files updated with final finished-game behavior:
- Step 10 files updated with scoreboard QA obligations:
- Commit:

**Before ending:** patch `canasta-step-09.md` and `canasta-step-10.md`; commit `Canasta step 8: scoreboard and availability`. Do not start Step 9.

