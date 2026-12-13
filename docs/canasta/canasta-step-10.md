# Step 10 — QA, polish, documentation, and release

Read [canasta-plan.md](./canasta-plan.md) first, then the completed Handoffs of **all** prior Canasta steps and collect every "Known issue."

## Context from previous steps

- Canasta is fully playable in both modes: setup, scoreboard, hand entry, and game over.
- No new native dependency is expected. Re-read `git log`, `package.json`, and each dependency Handoff before deciding whether native regeneration is required.
- Existing QA and release conventions are in:
  - `README.md`
  - `docs/hearts/hearts-step-10.md`
  - `docs/spades/spades-step-10.md`
  - `docs/cribbage/step-10-qa-and-release/plan.md`
- Screenshots belong in `docs/qa/` with descriptive Canasta names.
- Step 8 records exact scoreboard layout, home/Continue, route, and availability behavior.
- Step 9 records exact winner/early-finish/review/undo behavior.
- Merge-sensitive files include the registry, rules index, root layout, home screen/features, README, and app version config.

## Goal

Verify Canasta end to end, fix all defects found, update user-facing documentation, regression-smoke existing games, and produce an installable release build.

## Tasks

1. Automated verification:
   - `npm run lint`
   - `npm run typecheck`
   - `npm test`
   - Canasta-focused coverage
   - `npx expo-doctor`
   - `npx expo install --check`
2. Before touching Expo, React Native, or EAS commands, verify the `expo` major in `package.json`. For SDK 58 use the matching versioned docs and follow `https://docs.expo.dev/llms.txt`; do not rely on memory.
3. Cross-check every rule value and worked example:
   - two-deck context;
   - 2-player 15-card/draw-two summary and the two-canasta going-out rule;
   - 4-player 11-card/draw-one summary and the one-canasta going-out rule;
   - card values;
   - initial-meld boundaries and the concealed-out exemption (warning-only behavior);
   - natural/mixed/out/concealed bonuses;
   - red-threes (including all four melded = +800, all four unmelded = −800, and no meld);
   - cards remaining and the plausibility limits;
   - tie continuation and the fixed 5,000 target.
4. Full QA matrix:
   - 320/360dp small phone, normal phone, and tablet;
   - portrait and landscape;
   - font scales 1.0 and 1.5;
   - setup keyboard open;
   - 2-player to 5,000;
   - 4-player partnership to 5,000.
5. Functional scenarios:
   - mode/name switching and mode-from-saved-names prefill;
   - no target control in either mode;
   - names, random dealer, saved-game replace;
   - initial-meld warning/no-warning on every threshold, and no warning for a concealed out;
   - two canastas needed to go out in two-player, one in four-player;
   - natural/mixed canasta scoring;
   - all four red threes (melded and unmelded), split red threes, no-meld penalty;
   - regular/concealed out and stock exhausted;
   - cards remaining;
   - live preview/store parity;
   - edit that changes a later initial-meld requirement (warning appears, hand kept) or winner;
   - edit that decides the game earlier (truncation confirmation);
   - undo;
   - exact tie at target continues;
   - negative totals;
   - early finish with leader and tie;
   - result stats, review, undo, New game prefill;
   - app kill/restart mid-game and Continue;
   - discard and ErrorBoundary reset;
   - malformed persisted state;
   - history cap and history-only result.
6. Accessibility:
   - 48dp controls;
   - labels for mode, target, dealer, side, initial meld, score fields, finish controls, panels, and history;
   - focus/reading order through hand entry;
   - result/review semantics;
   - contrast and `maxFontSizeMultiplier` where necessary;
   - verify TalkBack wording through the hierarchy; note if no spoken session is possible.
7. Performance/robustness:
   - long hand history scrolls smoothly;
   - no repeated selector-derived allocations;
   - no stutter caused by live previews;
   - no unsafe assumptions after store hydration.
8. Save screenshots under `docs/qa/`, for example:
   - `canasta-setup-phone-portrait-two-player.png`
   - `canasta-hand-phone-landscape-partnership.png`
   - `canasta-scoreboard-tablet-two-player.png`
   - `canasta-gameover-phone-two-player.png`
9. Fix every defect found and add a regression test for each logic/UI bug.
10. Regression smoke Gin Rummy, Cribbage, Hearts, and Spades:
    - setup;
    - score one hand;
    - Continue/persistence;
    - rules;
    - game over/deep link as time permits.
11. Documentation:
    - add Canasta to the README playable-games sentence/features;
    - preserve/add accurate "Adding a new game" lessons;
    - mark the Canasta overview and relevant step plans with final status;
    - remove stale "coming soon" wording.
12. Release:
    - follow README version/signing/build commands;
    - bump `app.json` `expo.version` 1.3.0 → 1.4.0 and `android.versionCode` 4 → 5 (re-check the current values first; the versionCode must increase to install over the previous release);
    - if required, regenerate native Android with `npx expo prebuild --platform android --clean`; never edit generated native code by hand;
    - build the release APK;
    - copy to `dist/CardKeeper-<version>.apk`;
    - verify signing and badging;
    - install over the previous release and verify persisted non-Canasta data survives;
    - smoke a Canasta game in the installed release.

## Acceptance criteria

- Lint, typecheck, all tests, Expo Doctor, and dependency checks are green.
- No open blocker or unexplained known issue remains.
- Both Canasta modes work in release mode across the intended responsive/accessibility matrix.
- Existing games retain their core flows and saved data.
- Screenshots, release metadata, known limitations, and final API/rules status are documented.

## Verify

```bash
npm run lint
npm run typecheck
npm test
npx expo-doctor
npx expo install --check
```

Then run the README release commands and install/signature verification.

## Handoff (fill in when done)

- Scope completed/deferred:
- Files created/changed:
- Exact automated command results, test counts, and coverage:
- Expo Doctor/install-check results and dependency changes:
- QA device/orientation/font matrix:
- Rules/scoring scenarios verified:
- Accessibility/performance/robustness results:
- Screenshots added:
- Existing-game regression results:
- Defects found and regression fixes:
- Remaining known issues/limitations:
- Version, versionCode, APK path, size, ABI list, badging, and signing fingerprint:
- Plan/readme final status:
- Final commit:

**Before ending:** resolve or explicitly document every collected known issue, update `README.md` and `docs/canasta/canasta-plan.md` status, and commit `Canasta step 10: QA and release` with the standard Co-authored-by trailer.
