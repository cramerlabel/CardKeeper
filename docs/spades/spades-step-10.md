# Step 10 — QA, polish, docs, release build

Read [spades-plan.md](./spades-plan.md) first, then the Handoffs of **all** earlier spades steps (collect their "Known issues"). Also skim `docs/cribbage/step-10-qa-and-release/plan.md` and mirror its process.

## Context from previous steps
- Spades is fully playable (setup, scoreboard, hand entry, game-over). No new native dependencies were added for Spades, so a native Android regeneration should only be needed if other games (cribbage `react-native-svg`) added some since the last release — check `git log` and `package.json`.
- Step 8 made Spades available on the home grid, wired its saved-game Continue/discard path with two team labels, and updated the README. Scoreboard tests cover 360×740 at system font scales 1.3 and 1.5 plus 740×360 landscape.
- Step 9 added the finished-game route, fallback to the newest history entry, target/floor/early
  summary copy, final score/bag/penalty rows, Nil and Blind Nil highlights, and an in-place read-only
  hand review. New game pre-fills all four names from the newest completed game. Finished games stay
  in history and are excluded from Continue. Game-over summary/screen/setup tests cover the guards,
  actions, read-only review, history fallback, short landscape, target wins and early finishes.
- Existing QA conventions: screenshots in `docs/qa/` (phone/small/tablet, portrait/landscape, font scale 1.5), release process in `README.md` ("Building the release APK", "Bumping the version"), Android toolchain notes in the root `step-0.md`/`step-9.md`/`step-10.md` (JDK 17, `ANDROID_HOME`, emulator `emulator-5554`).

## Goal
Verify Spades end to end, fix what's found, update docs, and cut a release build.

## Tasks
1. Full automated check: `npm run lint && npm run typecheck && npm test` (and coverage for `src/games/spades/**` and the new `src/features/spades*` helpers — pure logic should be ~100%).
2. Cross-check rules vs engine: play through worked examples from `src/games/rules/spades.ts` by hand in the app and confirm the numbers (made/missed bid, bags and the 10-bag penalty, nil/blind nil, nil tricks as bags, both teams over target, floor loss).
3. Emulator QA with screenshots saved to `docs/qa/` (names like `spades-phone-scoreboard.png`, `spades-small-hand-font15.png`, `spades-tablet-hand.png`, `spades-gameover.png`): phone + small phone + tablet, portrait + landscape, font scale 1.5; setup with keyboard open; hand entry with all bid kinds; draft bids across an app restart; edit an old hand that changes a bag penalty and the winner; undo; end early; abandon; Continue card with several saved games (gin + cribbage + spades); ErrorBoundary reset clears spades.
   Include target and floor game-over outcomes, verify the Nil/Blind Nil and bag-penalty callouts,
   exercise read-only "Review hands", and confirm New game restores the completed game's four names.
4. Accessibility pass: labels on chips/steppers/panels, 48dp targets, contrast (`src/theme/contrast.test.ts` must stay green; warning/danger colours used by the bag meter need checking), screen-reader reading order of the hand-entry form.
5. Performance/robustness: a 30+ hand game scrolls smoothly; corrupt `card-keeper/spades` storage does not crash on launch.
6. Docs: README (playable games sentence, any features list, "Adding a new game" unchanged), mark the spades plan files as complete (add a short "Status: done" line at the top of `spades-plan.md`), and remove any stale "coming soon" wording for Spades.
7. Version bump and release build per the README ("Bumping the version", "Building the release APK"); install on the emulator and smoke test the release APK.
8. Fix any bugs found (add a regression test for each logic bug).

## Acceptance criteria
- Lint, typecheck and tests green; release APK builds, installs and plays a full Spades game.
- QA screenshots committed; known issues, if any, written to the Handoff.

## Verify
`npm run lint && npm run typecheck && npm test`, then the release build steps from the README.

## Handoff (fill in when done)
- Test/coverage results:
  - `npm run lint`, `npm run typecheck`, and all 67 Jest suites / 948 tests pass.
  - `npx expo-doctor` passes 20/20 and `npx expo install --check` reports current
    dependencies. Expo SDK 58 native pins were aligned to 58.1.2 / current patch releases.
  - Spades coverage: 96.17% statements, 90.23% branches, 96.19% functions, 97.06% lines;
    `src/games/spades/engine/**` is 100% statements, functions and lines.
  - Release QA used Pixel 7 API 35 and Pixel Tablet API 35 emulators. Verified setup with the
    keyboard open; draft bids across an app kill/restart; Continue; made/missed contracts;
    regular Nil, failed Blind Nil, Nil tricks as bags; 10-bag penalties (including replay after an
    old-hand edit); target, both-over-target, floor and early finishes; read-only hand review;
    New game name prefill; undo; 32-hand history scrolling; three simultaneous saved games
    (Gin Rummy, Cribbage, Spades); and corrupt Spades storage recovery.
  - Portrait/landscape screenshots cover phone, compact font-scale-1.5 phone and tablet. The
    accessibility trees expose labelled bids, steppers, panels, menus and read-only history;
    contrast tests remain green and controls retain 48dp targets.
- Bugs found and fixed:
  - Removed a `spades/engine/game.ts` ↔ `scoring.ts` require cycle. Its Metro warning banner had
    covered the pinned hand-entry action bar in development.
  - Changed hand entry to use the shortest responsive dimension for two-column partnership
    grouping. Compact phone landscape now stacks teams without clipping; tablet portrait and
    landscape keep both partnerships side by side.
- Remaining known issues:
  - None blocking for Spades. Spoken TalkBack and physical-device/iOS QA were not available;
    emulator rendering here uses SwiftShader, so animation/frame-rate feel was not treated as
    a substitute for real mid-range hardware.
- Release version / artefact location:
  - Card Keeper **1.3.0 / versionCode 4**.
  - `dist/CardKeeper-1.3.0.apk` (72 MB). Signed and verified with the existing release key;
    certificate SHA-256 `118e4787a3066be287e9788e270f4bc4964ecd5540debf145486053cb48e3eb9`.
  - The initial clean release build took about 14 minutes; the final incremental rebuild took
    about 40 seconds. The APK installs and passes the release smoke path.

**Before ending:** commit `Spades step 10: QA and release`.
