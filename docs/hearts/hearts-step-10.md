# Step 10 — QA, polish, docs, release build

Read [hearts-plan.md](./hearts-plan.md) first, then the Handoffs of **all** earlier hearts steps (collect their "Known issues"). Also skim `docs/cribbage/step-10-qa-and-release/plan.md` and `docs/spades/spades-step-10.md` and mirror their process.

## Context from previous steps
- Hearts is fully playable (setup, scoreboard, hand entry, game-over). No new native dependencies were added for Hearts, so a native Android regeneration should only be needed if other games (e.g. cribbage `react-native-svg`) added some since the last release — check `git log` and `package.json`.
- Existing QA conventions: screenshots in `docs/qa/` (phone/small/tablet, portrait/landscape, font scale 1.5), release process in `README.md` ("Building the release APK", "Bumping the version"), Android toolchain notes in the root `step-0.md`/`step-9.md`/`step-10.md` (JDK 17, `ANDROID_HOME`, emulator `emulator-5554`).
- Step 8 layout contract: at 360×740 portrait all four panels and Enter hand remain on screen while history scrolls independently; tablet portrait places four panels in one row, while landscape uses a 2×2 panel column beside history. Verify the inline pass/action header on 740×360 landscape and system font scale 1.5 at 360×740. Home now exposes Hearts setup and its four-player Continue card (all names/totals, resume and discard).
- Step 9 result contract: `/hearts/game-over` uses the shared `WinnerBanner`, a four-player competition-ranked table, moon/queen/best/worst highlights, and a same-screen read-only `HeartsHistory` review. Verify target 50 and 150 reason/margin copy, negative `shooterSubtracts` winners, normal/early/tied leader headlines, 740×360 landscape and font scale 1.5. Verify leaving clears `currentGame`, the finished game stays in `history`, home Continue remains hidden, history-only deep links show the latest result, and New game prefills the completed roster.

## Goal
Verify Hearts end to end, fix what's found, update docs, and cut a release build.

## Tasks
1. Full automated check: `npm run lint && npm run typecheck && npm test` (and coverage for `src/games/hearts/**` and the new `src/features/hearts*` helpers — pure logic should be ~100%).
2. Cross-check rules vs engine: play through the worked examples from `src/games/rules/hearts.ts` by hand in the app and confirm the numbers (hearts + queen scoring, shooting the moon under both rules, tie for lowest continuing, lowest wins at ≥ target, negative totals).
3. Emulator QA with screenshots saved to `docs/qa/` (names like `hearts-phone-scoreboard.png`, `hearts-small-hand-font15.png`, `hearts-tablet-hand.png`, `hearts-gameover.png`): phone + small phone + tablet, portrait + landscape, font scale 1.5; setup with keyboard open; moon shortcut; edit an old hand that changes the winner; undo; end early; abandon; Continue card with several saved games (gin + cribbage + spades + hearts); ErrorBoundary reset clears hearts.
4. Accessibility pass: labels on steppers/chips/panels, 48dp targets, contrast (`src/theme/contrast.test.ts` must stay green; check the warning/danger colours on the progress bars), screen-reader reading order of the hand-entry form.
5. Performance/robustness: a 30+ hand game scrolls smoothly; corrupt `card-keeper/hearts` storage does not crash on launch.
6. Game-over QA: finish with target 50, confirm the exact winner/margin and moon/queen highlights, review the read-only hands list, close it with Android back, start New game and confirm all four names are prefilled, then return to a finished history-only route and confirm Continue stays hidden. Repeat the early-finish unique-leader and tied-leader variants.
7. Docs: README (playable games sentence, any features list, "Adding a new game" unchanged), mark the hearts plan files as complete (add a short "Status: done" line at the top of `hearts-plan.md`), and remove any stale "coming soon" wording for Hearts.
8. Version bump and release build per the README ("Bumping the version", "Building the release APK"); install on the emulator and smoke test the release APK.
9. Fix any bugs found (add a regression test for each logic bug).

## Acceptance criteria
- Lint, typecheck and tests green; release APK builds, installs and plays a full Hearts game.
- QA screenshots committed; known issues, if any, written to the Handoff.

## Verify
`npm run lint && npm run typecheck && npm test`, then the release build steps from the README.

## Handoff (fill in when done)
- Test/coverage results:
  - `npm run lint`, `npm run typecheck`: clean.
  - `npm test -- --runInBand`: **48 suites / 654 tests** passed.
  - Hearts-focused coverage: **96.94% statements, 90.7% branches, 97.63% functions, 98.79% lines** overall; `src/games/hearts/engine/**` is **100%** in all four metrics.
  - `npx expo-doctor`: 20/20. `npx expo install --check`: dependencies are up to date. `expo`, `expo-router`, `expo-splash-screen` and `jest-expo` were advanced to their SDK-compatible patch versions.
  - Manual QA: Pixel 7 portrait/landscape, 360×740 font scale 1.5, and Pixel Tablet portrait/landscape. The 740×360 scoreboard keeps pass/action in one header; tablet portrait uses one four-player row. A target-50 game verified the `Others +26` moon shortcut, tied-lowest continuation, unique 30/40/56/56 finish, exact 10-point winner copy, highlights, read-only hand review, Android-back review close, history-only deep link, hidden Continue card and New game roster prefill.
  - Robustness/accessibility: all four hand steppers, queen choices and state panels expose labels in seating order; controls meet the 48dp target. A persisted 30-hand history remained responsive while scrolling to hand 1. Malformed `card-keeper/hearts` persisted JSON returned to a clean home screen without crashing.
- Bugs found and fixed: no Hearts logic/UI defects were found. SDK package drift reported by Expo Doctor was corrected with `npx expo install --fix`.
- Remaining known issues:
  - No spoken TalkBack session or iOS device/Expo Go pass was available; the Android accessibility hierarchy and labels were checked with `uiautomator`.
  - The inherited development-build warning remains: changing Android font scale while the Activity is open recreates it and Expo Router resets to home. Hearts hydration preserved persisted state in this QA pass.
- Release version / artefact location: **1.2.0 / versionCode 3**; `dist/CardKeeper-1.2.0.apk` (72 MB, SHA-256 `d86e4bc984f03c757ab52c89e4fed921c504d12f2b2498e464f03c971cb6cdc1`). `apksigner` verifies v2 signing with the existing `CN=Steve, O=Card Keeper, C=US` certificate (SHA-256 `118e4787…3eb9`); `aapt` reports version 1.2.0/code 3 and no application-debuggable flag. The APK installed on Pixel 7 API 35 and completed the full target-50 smoke game described above. The Gradle build succeeded but warned that the 512 MiB metaspace allocation was exhausted, so the daemon restarted for future builds.

**Before ending:** commit `Hearts step 10: QA and release`.
