# Step 6 — Scoreboard components and history builder

Read [spades-plan.md](./spades-plan.md) first, then the Handoffs of steps [2](./spades-step-02.md), [3](./spades-step-03.md) and [4](./spades-step-04.md) (especially the reuse verdict for `ScorePanel`/`HandHistory`/`GameMenu`).

## Context from previous steps
- Engine: `computeHandResults` (per-hand points, bag deltas, penalties, running totals/bags), `computeBags`, `dealerOf`, `teamPlayers`; store selectors `selectHandResults`, `selectTotals`, `selectBags`, `selectDealer`, `selectHandNumber`, `selectResult`; `currentGame.draftBids`. Each `HandResult` includes `id`, original per-player `input`, dealer, and the two aggregated team results, so history can support editing and individual Nil badges without another data lookup.
- Reference UI: `src/features/scoreboard/{ScorePanel,HandHistory,GameMenu,history,useTextScale}.ts*` (+ `history.test.ts`).
- Step 4 reuse verdict: `ScorePanel` is not reusable as-is because `handsWon` and its footer are Gin-specific; build a separate `SpadesTeamPanel`. `HandHistory` is also Gin/deadwood-specific, so build `SpadesHistory`. `GameMenu` is reusable unchanged. `WinnerBanner` and the two-column `ScoreBreakdown` are reusable unchanged later (`BreakdownRow.key` now accepts any string for Spades-specific rows).
- No screen is built in this step — step 8 assembles these pieces. Build and unit-test the pure logic, and build the presentational components so they can be dropped into the screen.

## Goal
The reusable scoreboard building blocks for Spades: team score panels with bags and contract info, and a pure history builder.

## Tasks
1. Pure `src/features/spadesScoreboard/history.ts` (+ test): `buildSpadesHistory(handResults, players)` => rows newest first, each row with hand number, dealer name, per-team `{ bid label ("7", "6+Nil"), tricks, points (signed), bagPenalty?, runningTotal, bags }`, per-player nil/blind-nil badges (made/failed), and flags (`missedContract`, `bagPenalty`). Tests: made/missed, nil made/failed, blind nil, bag penalty row, running totals, empty list.
2. Pure `src/features/spadesScoreboard/contracts.ts` (+ test): `describeContract(draftBids, team)` => text for the in-hand contract from saved draft bids ("Bid 7", "Nil + 4", "Waiting for bids"), plus `teamBidTotal`, and "total bids vs 13" hint helper (overbid/underbid text, informational only).
3. `SpadesTeamPanel` component (separate from `ScorePanel`): team label (both names), total score, leader highlight, a **bag meter** (10 pips, filled = bags carried, warning colour at 8–9), contract line from `describeContract`, dealer badge next to the dealer's name when that player is on the team, near-target/near-floor indicator (progress toward target; danger style when ≤ floor + 50). Accessibility label summarising everything; 48dp targets; `maxFontSizeMultiplier`.
4. `SpadesHistory` component (separate from Gin's `HandHistory`): list from the builder; each row is tappable (`onPressHand(handId)`), shows both teams' bid/tricks/points/running total, nil badges, bag-penalty chip; scrolls independently (FlatList). Empty state text.
5. Components must be theme-token only (`@/theme`), work from 320dp to tablet widths, and respect `useTextScale`.

## Acceptance criteria
- Pure builders fully tested; components typecheck and lint clean and render without a screen (add at least a render smoke test only if the repo already has component-test infrastructure, as `ErrorFallback.test.tsx` does).
- No gin/cribbage visual change if shared components were generalised.

## Verify
`npm run lint && npm run typecheck && npm test`

## Handoff (fill in when done)
- Files created/changed:
  - Added `src/features/spadesScoreboard/{history.ts,history.test.ts,contracts.ts,contracts.test.ts}`.
  - Added `src/features/spadesScoreboard/{SpadesTeamPanel.tsx,SpadesHistory.tsx,SpadesScoreboard.test.tsx}`.
- Component props (final signatures):
  - `describeContract(draftBids: readonly (DraftBid | null)[] | null, team: TeamIndex): ContractDescription`, where `ContractDescription = { text: string; teamBidTotal: number | null; complete: boolean }`.
  - `describeBidTotalHint(draftBids): BidTotalHint`, where `BidTotalHint = { total: number | null; text: string; status: 'waiting' | 'underbid' | 'exact' | 'overbid' }`.
  - `SpadesTeamPanelProps = { team, players: readonly [string, string, string, string], total, bags, target, floor, leading, dealer, draftBids, dense?, style? }`.
  - `SpadesHistoryProps = { rows: readonly SpadesHistoryRow[]; onPressHand: (handId: string) => void; style? }`.
  - `SpadesTeamPanel` exports `spadesPanelState` and `spadesProgress`; `describeSpadesTeamPanel` builds its full accessibility summary.
- History row shape:
  - `SpadesHistoryRow = { id, handNumber, dealer, dealerName, teams: [SpadesHistoryTeam, SpadesHistoryTeam], nilBadges: SpadesNilBadge[], missedContract, bagPenalty }`.
  - `SpadesHistoryTeam = { team, label, bidLabel, tricks, points, bagPenalty?, runningTotal, bags, missedContract }`.
  - `SpadesNilBadge = { player, playerName, team, kind: 'nil' | 'blindNil', label, made, status: 'made' | 'failed' }`.
  - `buildSpadesHistory(handResults, players)` returns newest-first rows. Team `points` is signed `pointsWithPenalty`, `tricks` is the engine's `contractTricks`, and `bagPenalty` is omitted when no penalty applied.
- Whether `ScorePanel` was reused or a separate panel built, and why:
  - A separate `SpadesTeamPanel` was built. `ScorePanel`'s Gin-specific hands-won footer and progress scale cannot represent bags, contracts, the Spades floor, or which partner is dealing.
  - A separate `SpadesHistory` was built for two-team bids/contracts, Nil badges and bag penalties.
- Gotchas:
  - Compact history bid labels are numeric-first (`7`, `6+Nil`); the saved in-hand contract sentence is phrase-oriented (`Bid 7`, `Nil + 4`).
  - `SpadesTeamPanel` progress runs from floor to target. It uses danger styling at `total <= floor + 50` and near-target styling at `total >= target - 50`.
  - The bag meter carries 0–9 pips; pips are warning-coloured at 8–9 because the next bag can trigger a 100-point penalty.
  - Nil bidders' tricks remain outside team `contractTricks`; history exposes their made/failed Nil badge separately while the signed team points include Nil points and bag penalties.
  - No shared Gin/Cribbage/Hearts component was changed.
- Updates made to later step plans:
  - Step 8 now records the concrete builder, panel, history and row contracts.

**Before ending:** update `spades-step-08.md` with the real component props; commit `Spades step 6: scoreboard components`.
