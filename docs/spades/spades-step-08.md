# Step 8 — Scoreboard screen and going live

Read [spades-plan.md](./spades-plan.md) first, then the Handoffs of steps [3](./spades-step-03.md), [4](./spades-step-04.md), [6](./spades-step-06.md), [7](./spades-step-07.md).

## Context from previous steps
- Components/builders from step 6 (team panel, history, `describeContract`), hand-entry route from step 7 (`/spades/hand`, `?handId=`), store + selectors (step 3), and setup (step 5).
- Step 7 route contract: `/spades/hand` is add mode and prefills `currentGame.draftBids`; `/spades/hand?handId=<id>` is edit mode and looks up a persisted hand at mount. The route is registered with `slide_from_bottom`; missing games/records redirect to `/spades/setup`.
- Step 7 helper contract: the hand-entry preview calls the engine's shared `carryBags` rule and is given bags from all hands before the hand being previewed. `HandPreviewSummary` receives previous totals separately, because `previewScores` returns per-hand team scores plus `bagPenalty`, `bagsAfter`, and `pointsWithPenalty`.
- Step 6 exports `describeContract(draftBids, team)` and `describeBidTotalHint(draftBids)` from `src/features/spadesScoreboard`. The contract result is `{ text, teamBidTotal: number | null, complete }`; the total-bid hint is `{ total, text, status: 'waiting' | 'underbid' | 'exact' | 'overbid' }`.
- Step 6 exports `SpadesTeamPanel` with `{ team, players: [string, string, string, string], total, bags, target, floor, leading, dealer, draftBids, dense?, style? }`. Pass the store's dealer for the next hand and the game's saved `draftBids`; the panel places a `D` badge beside the dealer's name.
- Step 6 exports `SpadesHistory` with `{ rows, onPressHand, style? }`. Build its newest-first rows with `buildSpadesHistory(selectHandResults(...), players)`. Each `SpadesHistoryRow` contains `{ id, handNumber, dealer, dealerName, teams, nilBadges, missedContract, bagPenalty }`; each team has `{ team, label, bidLabel, tricks, points, bagPenalty?, runningTotal, bags, missedContract }`, and each Nil badge has `{ player, playerName, team, kind, label, made, status }`.
- Step 6 history `points` already includes the bag penalty, while `tricks` is the contract-tricks count from the engine. Do not recompute or reverse the rows in the screen.
- Step 4 saved-games wiring: `buildSavedGames` accepts a nullable Spades source `{ players: readonly string[], totals: readonly number[], handCount: number }`, renders `[teamLabel(players, 0), teamLabel(players, 1)]` with route `/spades/scoreboard`, and the home discard map calls `useSpadesStore.getState().abandonGame()`. Home passes that source only when `games` marks Spades available and hydration reports an in-progress game.
- Step 4 reuse verdict: use `GameMenu` unchanged and build separate `SpadesTeamPanel`/`SpadesHistory` rather than forcing Gin's `ScorePanel`/`HandHistory`; `WinnerBanner` and `ScoreBreakdown` remain reusable for the game-over phase.
- Reference screen: `src/app/gin/scoreboard.tsx` plus `src/features/scoreboard/{GameMenu,useTextScale}`: focus-based redirect to game-over, hydration guard, responsive portrait/landscape layouts, menu, confirmations. Mirror it (and cribbage's `board.tsx` if present).
- `/spades/game-over` is built in step 9. Use `router.replace('/spades/game-over' as never)`; implement the focus redirect now exactly like gin (it only fires when a game finishes). Until step 9 a finished game may sit on the scoreboard.
- Registry entry `spades` is `available: false`; this step flips it.

## Goal
`src/app/spades/scoreboard.tsx`: the main playing screen.

## Tasks
1. Header: back chevron, "Spades", subtitle "Hand N · first to 500" (from config), menu button.
2. Two team panels (step 6) fed by `selectTotals`, `selectBags`, `selectDealer`, `currentGame.draftBids`; leader highlight. Portrait: panels stacked/side by side as space allows, history below. Landscape/tablet: panels left, history right.
3. Primary action button that depends on state: no saved bids → **"Enter bids"** (opens `/spades/hand`, which lets the user save just the bids); bids saved → **"Enter results"** (same route); always a secondary affordance to change the bids. Also show who deals the current hand ("Dealer: Bob · Alice leads").
4. History (step 6) below/beside; tapping a row opens `/spades/hand?handId=<id>`.
5. Menu (`GameMenu`): Undo last hand, End game now, Abandon game, How to play (`openRules('spades')`), Back to menu — same confirmations as gin. Add "Clear saved bids" when a draft exists.
6. Focus redirect to `/spades/game-over` when `status === 'finished'`; `Redirect` home when no game; hydration guard (`useSpadesHydrated`).
7. **Go live:** set `available: true` for `spades` in `src/games/registry.ts`; confirm the home grid opens `/spades/setup` and the home "Continue game" card works for spades (shows both team labels and totals; discard works); update `README.md` intro ("Gin Rummy, … and Spades are playable; …") and registry/step docs as needed (check what cribbage already changed).
8. Text scale: respect `useTextScale`/large fonts and test font scale 1.3/1.5.

## Acceptance criteria
- Full loop: setup → enter bids (draft shows on panels) → enter results → totals/bags/dealer update → edit an old hand (later totals and bag penalties recompute) → undo → end game / abandon; a saved game (including a draft) resumes after app restart.
- No scrolling needed for both team panels + primary action on a 360×740 phone in portrait; history scrolls independently.
- Home grid: Spades is playable and Continue works alongside the other games.

## Verify
`npm run lint && npm run typecheck && npm test`; emulator walkthrough, portrait + landscape, phone + tablet.

## Handoff (fill in when done)
- Files created/changed:
  - Added `src/app/spades/scoreboard.tsx` and `src/features/spadesScoreboard/spadesScoreboardScreen.test.tsx`.
  - Updated `src/games/registry.ts` to make Spades available, plus the registry and home screen tests.
  - Updated `README.md` so Spades is listed as playable.
- Layout breakpoints/decisions:
  - Phones below 600dp in portrait use dense, side-by-side team panels followed by dealer/leader text, Enter bids/results plus Change bids, then independently scrolling history.
  - Landscape at any width and portrait tablets (`width >= 600dp`) use a left column for panels and hand actions with history on the right.
  - Header/title and panel copy use `useTextScale` with capped font multipliers; tests cover 1.3 and 1.5 system font scale at 360×740.
- Route/store contracts used:
  - `/spades/hand` opens for both new bids/results and bid changes. History rows open `/spades/hand?handId=<encoded id>`.
  - `selectTotals`, `selectBags`, `selectDealer`, `selectHandNumber`, and `selectHandResults` feed the screen. A draft is any non-null `currentGame.draftBids`, and clearing it calls `saveDraftBids(null)`.
  - The menu uses the store's `undoLastHand`, `finishGame`, and `abandonGame`, surfacing `ActionResult` failures through an alert.
- What the game-over screen needs (selectors/routes):
  - Focus-only `status === 'finished'` navigation now replaces to `/spades/game-over` (as `never` until step 9 adds the route).
  - Step 9 still needs `selectResult`, persisted `history`, the shared team labels, and the current game's target/config.
- Known issues:
  - The redirect has no target screen until step 9 is implemented, by design. A finished game can remain on the scoreboard until then.
  - Full device/emulator visual QA remains for step 10.
- Updates made to later step plans:
  - Step 9 now records the scoreboard action labels, route transition, and the fact that `SpadesHistory` currently expects an edit callback.
  - Step 10 now records the go-live and large-font test coverage plus remaining emulator QA.

**Before ending:** update `spades-step-09.md` and `spades-step-10.md`; commit `Spades step 8: scoreboard screen`.
