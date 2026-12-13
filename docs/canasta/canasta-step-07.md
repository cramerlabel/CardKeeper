# Step 7 — Hand entry and live scoring preview

Read [canasta-plan.md](./canasta-plan.md) first, then the Handoffs of steps [2](./canasta-step-02.md), [3](./canasta-step-03.md), and [6](./canasta-step-06.md).

## Context from previous steps

- Engine owns all validation and one-hand scoring. Use its real Step 1/2 APIs and error messages. Initial-meld shortfalls are advisory `InitialMeldWarning`s, never errors.
- Store exposes the actual Step 3 `addHand` and `updateHand` actions.
- Step 6 provides Canasta side labels and optional presentational primitives.
- Reference routes/helpers:
  - `src/app/hearts/hand.tsx`
  - `src/app/spades/hand.tsx`
  - `src/app/gin/hand.tsx`
  - their `*HandEntry/handEntry.ts` form-state helpers and screen tests.
- Expected routes:
  - `/canasta/hand` adds the next hand;
  - `/canasta/hand?handId=<stable-id>` edits a record.
- Screen tests must live under `src/features/canastaHandEntry/`, not `src/app/`, and mock `@expo/vector-icons` where required.

## Goal

Provide a fast, error-resistant component-entry form for one completed Canasta hand, with a live preview exactly matching engine/store results.

## Tasks

1. Add under `src/features/canastaHandEntry/`:
   - `handEntry.ts`
   - `handEntry.test.ts`
   - side input/stepper components
   - card-value calculator component, if included
   - finish picker
   - preview summary
   - `components.test.tsx`
   - `canastaHandScreen.test.tsx`
2. Add `src/app/canasta/hand.tsx`.
3. Each side enters:
   - melded card points — label/hint: "Total value of every card melded, including cards inside canastas. Canasta bonuses are added automatically.";
   - natural canasta count;
   - mixed canasta count;
   - red threes;
   - cards-remaining point total — in four-player mode the hint says to include the partner's cards.
4. Numeric controls should permit direct keyboard entry for point values and large tap targets/steppers for counts. Do not force users to calculate every card only through taps.
5. Offer an optional expandable card-value calculator by category:
   - 3–7
   - 8–King
   - Ace/deuce
   - Joker
   - values must come from engine config.
   - It updates the current side's points field; it is a convenience, not a second scoring model.
6. Show the pre-hand initial-meld requirement for each side. Use the engine's `initialMeldWarnings` to highlight a positive meld below it with a non-blocking message; it never disables Save. State that a concealed out has no minimum (a concealed out side is never highlighted).
7. Finish selector:
   - Stock exhausted
   - Side 0 went out
   - Side 1 went out
   - if out: Regular / Concealed
   - show the engine's "needs N canastas to go out" error (1 in four-player, 2 in two-player) next to the finish picker
8. Pure form helpers:
   - initialize add mode from empty values;
   - initialize edit mode from a `HandRecord`;
   - update fields;
   - convert to `HandInput` or `null`;
   - validate form/engine input (`validateHand`, state-free);
   - detect dirty state;
   - produce live preview by calling engine `scoreHand(input, context)` and projecting totals from the totals before the hand;
   - `editImpact(hands, handId, input, context)` built on engine `rebuildHands`, returning whether the edit decides the game earlier and how many later hands would be discarded (`entries.length - rebuilt.length`).
9. For edit mode, compute the requirement, warnings, and projected totals using the totals from hands **before** the edited hand. The per-hand points equal the store's full replay result when saved.
10. `previewScores` must not duplicate formulas. Reuse the exact engine helpers exposed for scoring and warnings and only add UI formatting/state.
11. Save:
    - add mode calls `addHand`;
    - edit mode calls `updateHand`;
    - before saving an edit whose `editImpact` discards hands, confirm: "This edit ends the game at hand N and removes M later hands." Cancel leaves the form open and the store untouched;
    - show all user-presentable action errors;
    - on success, back out when possible or replace to the scoreboard according to current route conventions.
12. Cancel:
    - no confirmation for untouched input;
    - confirm discarding changed input.
13. Missing/corrupt navigation state:
    - no current game → setup;
    - missing `handId` → safe fallback or explicit error, not a crash;
    - finished add-mode game → game-over or scoreboard according to final Step 8 contract.
14. Snapshot only the state needed at mount, following the current Hearts/Spades pattern, to avoid the form disappearing during save.
15. Register the hand route with `slide_from_bottom` in `_layout.tsx`.
16. Responsive behavior:
    - form scrolls with actions pinned;
    - side forms side by side on adequate landscape/tablet width;
    - 360dp portrait and font scale 1.5 remain complete and reachable.
17. Add screen tests for both modes, add/edit, combined validation errors (including two canastas needed in two-player and the plausibility limits), missing `handId`, preview/save parity, concealed/stock-exhausted, short-meld warning shown but Save enabled, concealed out not warned, the truncation confirmation (confirm saves, cancel preserves), and dirty cancel confirmation.

## Acceptance criteria

- All values can be entered without playing cards or losing the action bar.
- The live preview exactly matches the score committed by the store.
- Engine validation errors are readable and attached to the relevant side/form when possible; initial-meld warnings are visible but never block Save.
- Edit round-trips the record and uses totals before that hand.
- An edit that would discard later hands asks for confirmation first.
- Both modes and all finish states are covered.
- `npm run lint && npm run typecheck && npm test` is green.

## Verify

```bash
npm run lint && npm run typecheck && npm test
```

Direct-route device check at 360dp portrait/landscape and tablet width.

## Handoff (fill in when done)

- Scope completed/deferred:
- Files created/changed:
- Exact form-state and helper signatures:
- Route/search-param behavior for add/edit/invalid state:
- Card calculator behavior and engine values reused:
- Preview/store parity test and totals-before logic:
- Validation mapping, warning display, and error copy:
- Dirty-state, snapshot, truncation-confirm, and navigation behavior:
- Responsive/accessibility decisions:
- Tests run, counts, screenshots, and device checks:
- Known issues/gotchas:
- Step 8 files updated with the final hand route contract:
- Commit:

**Before ending:** patch `canasta-step-08.md` with the final route/form contract; commit `Canasta step 7: hand entry`. Do not start Step 8.

