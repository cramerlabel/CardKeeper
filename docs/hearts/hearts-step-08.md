# Step 8 — Scoreboard screen and going live

Read [hearts-plan.md](./hearts-plan.md) first, then the Handoffs of steps [3](./hearts-step-03.md), [4](./hearts-step-04.md), [6](./hearts-step-06.md), [7](./hearts-step-07.md).

## Context from previous steps
- Components/builders from step 6:
  - `HeartsPlayerPanel` from `src/features/heartsScoreboard/HeartsPlayerPanel.tsx`: `{ name, total, target, rank, leading, tiedLeader, dealer, lastHandPoints?, dense?, style? }`.
  - `PassDirectionBadge`: `{ handNumber, direction, dense? }`.
  - `HeartsHistory`: `{ rows, players: readonly [string,string,string,string], onPressHand, showTotals? }` (`showTotals` defaults to `true`); rows already arrive newest first.
  - `buildHeartsHistory(handResults, players)`, `rankPlayers(totals)`, and `dangerLevel` from `history.ts`. `HeartsHistoryRow` has `id`, `handNumber`, dealer/pass data, queen data, four `scores: { points, total }`, optional `shooter`, and `cleanPlayers`.
  - For each panel, pass `rankPlayers(totals)[player]`; use the next dealer from `selectDealer` and the latest hand result's `points[player]` for `lastHandPoints`.
  - `HandResult` now includes the explicit `queen` index used by the history builder.
- Hand-entry route from step 7:
  - `/hearts/hand` opens an empty form for the next hand.
  - `/hearts/hand?handId=<record id>` prefills that record for editing.
  - It snapshots the game at mount, previews edits from totals before the hand, returns with `router.back()`, and falls back to `/hearts/setup` if a direct deep link has no navigation history. Keep the future scoreboard's calls aligned with that contract: Enter hand has no query, history rows pass the stable `HandRecord.id`.
  - `previewScores(...)` returns `{ points, newTotals, shooter, isMoon, endsGame, winner } | null`; this is for the entry modal, not a store replacement.
- Store + selectors (step 3), saved-games home wiring and reuse verdict (step 4), setup (step 5).
- Step 4 saved-games wiring is already present in `src/app/index.tsx`: `buildSavedGames` receives Hearts `{ players, totals, handCount }`, its Continue card shows four names/totals in a 2×2 grid, and discard calls `useHeartsStore.getState().abandonGame()`. The card is withheld by the registry's `available` flag, so this step's flip unlocks it. `ContinueGameCard` is unchanged visually for 2–3 players.
- Step 4 says to build Hearts-specific score/history components, while reusing the generic `GameMenu`; do not try to force Hearts into Gin's `ScorePanel` or `HandHistory`.
- Reference screen: `src/app/gin/scoreboard.tsx` plus `src/features/scoreboard/{GameMenu,useTextScale}`: focus-based redirect to game-over, hydration guard, responsive portrait/landscape layouts, menu, confirmations. Mirror it (and `src/app/spades/scoreboard.tsx` / cribbage's board if present).
- `/hearts/game-over` is built in step 9. Use `router.replace('/hearts/game-over' as never)`; implement the focus redirect now exactly like gin (it only fires when a game finishes). Until step 9 a finished game may sit on the scoreboard.
- Registry entry `hearts` is `available: false`; this step flips it.

## Goal
`src/app/hearts/scoreboard.tsx`: the main playing screen.

## Tasks
1. Header: back chevron, "Hearts", subtitle "Hand N · game to 100" (target from config; lowest score wins), menu button.
2. Four player panels (step 6) in a 2×2 grid (portrait phone) or a single row / left column (landscape, tablet) fed by `selectTotals`, `selectDealer`, `selectResult().ranking`; lowest total highlighted as leader.
3. Pass-direction banner for the upcoming hand ("Hand 3 · Pass across", "No pass this hand") via `PassDirectionBadge`; the player panel already contains its dealer badge.
4. Primary action **"Enter hand"** (opens `/hearts/hand`).
5. History (step 6) below/beside; tapping a row opens `/hearts/hand?handId=<id>`.
6. Menu (`GameMenu`): Undo last hand, End game now, Abandon game, How to play (`openRules('hearts')`), Back to menu — same confirmations as gin.
7. Focus redirect to `/hearts/game-over` when `status === 'finished'`; `Redirect` home when no game; hydration guard (`useHeartsHydrated`).
8. **Go live:** set `available: true` for `hearts` in `src/games/registry.ts`; confirm the home grid opens `/hearts/setup` and the home "Continue game" card works for hearts (shows all four names and totals; discard works); update `README.md` intro (list Hearts as playable alongside whatever the other games' steps already changed) and registry/step docs as needed.
9. Text scale: respect `useTextScale`/large fonts and test font scale 1.3/1.5.

## Acceptance criteria
- Full loop: setup → enter hand → totals/rank/dealer/pass direction update → edit an old hand (later totals recompute, winner can change) → undo → end game / abandon; a saved game resumes after app restart.
- Game ends automatically when someone is ≥ target and the lowest is unique; with a tie for lowest play continues.
- No scrolling needed for all four panels + primary action on a 360×740 phone in portrait; history scrolls independently.
- Home grid: Hearts is playable and Continue works alongside the other games.

## Verify
`npm run lint && npm run typecheck && npm test`; emulator walkthrough, portrait + landscape, phone + tablet.

## Handoff (fill in when done)
- Files created/changed: `src/app/hearts/scoreboard.tsx`, `src/features/heartsScoreboard/heartsScoreboardScreen.test.tsx`, `src/features/home/homeScreen.test.tsx`, `src/games/registry.ts` (+ test), and `README.md`.
- Layout breakpoints/decisions: compact portrait uses a 2×2 panel grid with the pass banner, Enter hand action and independently scrolling history stacked vertically. Tablet portrait (`MEDIUM_MIN_WIDTH`, 600dp) uses one row of four panels. Landscape keeps the pass banner and Enter hand action in the header, then places a 2×2 panel column beside independently scrolling history; short landscape uses dense 104dp panels and reduced container spacing. Large system fonts are kept within the panels' `maxFontSizeMultiplier={1.2}` constraints.
- What the game-over screen needs (selectors/routes): the scoreboard calls `router.replace('/hearts/game-over' as never)` from `useFocusEffect` when the current game's `status` becomes `finished`. Step 9 should continue to use `useHeartsStore(selectResult)`, the finished `currentGame`, and `history`; leaving game-over must clear/replace `currentGame` so home does not offer it as resumable.
- Known issues: `/hearts/game-over` is intentionally deferred to Step 9, so a finished Hearts game can remain on the scoreboard until that route exists. Automated verification covers the 360×740 phone layout and 740×360 landscape, including font scale 1.5; visual emulator QA remains for Step 10.
- Updates made to later step plans: `hearts-step-09.md` now records the exact focus redirect and leaving/history contract; `hearts-step-10.md` includes scoreboard-specific layout, home-loop and font-scale QA.

**Before ending:** update `hearts-step-09.md` and `hearts-step-10.md`; commit `Hearts step 8: scoreboard screen`.
