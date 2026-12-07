# Step 5 — Setup screen

Read [hearts-plan.md](./hearts-plan.md) first, then the Handoffs of steps [3](./hearts-step-03.md) and [4](./hearts-step-04.md).

## Context from previous steps
- Store: call `useHeartsStore.getState().startGame({ names, target, moonRule, firstDealer })`. It returns `ActionResult`; `names` is a four-item tuple of seating-order names and invalid count/target/moon-rule/dealer values produce user-presentable errors. `useHeartsHydrated` gates reads of persisted state and `selectHasSavedGame` is true only for an in-progress current game.
- Shared: `NameField` (`src/features/setup/NameField.tsx`), `HEARTS_NAMES_STORAGE_KEY`, `validateNameList`, and `loadLastNameList(AsyncStorage, HEARTS_NAMES_STORAGE_KEY, 4)`. `saveLastNameList` keeps the existing `(names, storage, key)` signature. `SegmentedControl`, `Button`, `Card`, `ScreenContainer`, and engine `TARGET_OPTIONS` / `MOON_RULE_OPTIONS` are also available.
- The list helper's third parameter is required for Hearts because its default remains `MAX_LIST_PLAYERS = 3` to preserve Cribbage behavior. Duplicate validation is already list-length agnostic and reports the later repeated field.
- Reference screens: `src/app/gin/setup.tsx` and (if present) `src/app/cribbage/setup.tsx` and `src/app/spades/setup.tsx` (keyboard handling, saved-game guard, rules link, last-names prefill, random first dealer via an injectable `random` fn, pure `buildSetup` helper in `src/features/setup/*Setup.ts`). Mirror them.
- Hearts is still `available: false`; reach the screen by deep link (`cardkeeper://hearts/setup`) or direct navigation. Do **not** flip `available` here.
- `/hearts/scoreboard` does not exist until step 8: navigate with `router.replace('/hearts/scoreboard' as never)`.

## Goal
`src/app/hearts/setup.tsx`: configure and start a game.

## Tasks
1. Controls:
   - **Four name fields in seating order** ("Player 1" … "Player 4") with a hint "Enter players in seating order, clockwise" (the order drives dealer rotation and pass direction). Validate duplicates (case-insensitive); empty ⇒ "Player N".
   - **Target**: SegmentedControl `50 | 100 | 150` with caption ("Short" / "Standard" / "Long"). Default 100.
   - **Shoot the moon**: SegmentedControl `Others +26 | Shooter −26` (default Others +26) with a one-line explanation of the selected option.
   - **First dealer**: chips for the four players + "Random" (default Random; resolved at Start).
2. Pure helper `src/features/setup/heartsSetup.ts` (+ test): `resolveFirstDealer(choice, random)`, `buildSetup(raw) => { valid, errors, names, target, moonRule, firstDealer }`.
3. Saved-game guard: if a hearts game is in progress, show the same "Start a new game? This replaces the saved game" confirmation as gin.
4. Remember last names (hearts key) and prefill; best-effort, never throws.
5. Layout: portrait/landscape and keyboard-open on a 360dp-wide phone (reuse the gin approach); on tablets/landscape put the options beside the name fields. Link to rules via `openRules('hearts')`.
6. Register nothing in `_layout.tsx` yet (default slide animation is fine).

## Acceptance criteria
- Starting creates `currentGame` with correct `players`, `target`, `moonRule`, `firstDealer`, empty `hands` and navigates to the scoreboard route.
- Invalid names block Start with inline errors; changing options preserves typed names.
- Screenshot/manual check at 360dp wide with the keyboard open and font scale 1.3.

## Verify
`npm run lint && npm run typecheck && npm test`; manual run on emulator/device.

## Handoff (fill in when done)
- Files created: `src/app/hearts/setup.tsx`, `src/features/setup/heartsSetup.ts`, `src/features/setup/heartsSetup.test.ts`, and `src/features/setup/heartsSetupScreen.test.tsx`.
- Setup helper signatures:
  - `resolveFirstDealer(choice: PlayerIndex | 'random', random?: () => number): PlayerIndex`
  - `buildSetup(raw: { names: readonly string[]; target: TargetScore; moonRule: MoonRule; dealer: FirstDealerChoice }, random?: () => number): { valid; errors; names: [string,string,string,string]; target; moonRule; firstDealer }`
- How you reached the screen for testing: direct route component import in the Hearts setup Jest screen suite; on a device it is reachable through `cardkeeper://hearts/setup`.
- Gotchas: `/hearts/scoreboard` is still created in step 8, so replacement navigation remains `router.replace('/hearts/scoreboard' as never)`. The player and option columns sit side by side in landscape or at `MEDIUM_MIN_WIDTH` (600dp), while 360dp portrait stays compact and scrollable. `DealerChips` is now generic over the seating-index union so its existing Cribbage use remains 2–3 players while Hearts can select player 4. Name persistence passes the required third argument of `4`.
- Updates made to later step plans: none; the helper and screen consume the step 3 store API without changing later contracts.

**Before ending:** commit `Hearts step 5: setup screen`.
