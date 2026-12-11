# Card Keeper

Card-game score keeper for Android phones and tablets, built with Expo (SDK 58) and Expo Router. Gin Rummy, Cribbage, Hearts and Spades are playable (Cribbage includes a racetrack board drawn with `react-native-svg`); Euchre is a "coming soon" placeholder with a rules page. The shipped build is the Android APK; iPhones are supported for development only (see below).

## Development

```bash
npm install
npx expo run:android --device emulator-5554 --port 8081   # debug build + Metro
npm run lint && npm run typecheck && npm test
```

## Running on an iPhone with Expo Go (Metro)

Every native module this app uses (`react-native-svg`, `expo-haptics`, `expo-keep-awake`, async-storage, …) is bundled in Expo Go, so no native build is needed: Metro serves the JavaScript and Expo Go runs it. The Android-only config plugins in `app.json` (release signing, navigation bar) are ignored there.

> **Heads-up:** the Expo Go on the Apple App Store stops at SDK 54, and this project is on SDK 58. Opening it with the App Store version fails with "Project is incompatible with this version of Expo Go". Build your own Expo Go for SDK 58 with `eas go` (below). See [Expo's explanation](https://docs.expo.dev/troubleshooting/expo-go-version-mismatch.md).

### One-time setup

Requirements: an iPhone, an [Apple Developer Program](https://developer.apple.com/programs/) membership (US$99/year; needed to distribute through TestFlight), and a free [Expo account](https://expo.dev/signup). No Mac or Xcode is required for this step.

1. **Sign in to Expo** on your computer: `npx expo login` (check with `npx expo whoami`). EAS CLI prompts you to log in too if it needs to.
2. **Build Expo Go for SDK 58** and send it to your TestFlight internal team. Run it from the project root so it picks up this project's SDK (or pass `--sdk-version 58`):

   ```bash
   npx eas-cli@latest go
   ```

   Sign in with your Apple Developer account when prompted. The build runs on EAS servers and is submitted to App Store Connect automatically.
3. **Install TestFlight** from the App Store. In [App Store Connect](https://appstoreconnect.apple.com) open the new Expo Go app → **TestFlight** and add your Apple ID as an internal tester, accept the email invitation, then install Expo Go from TestFlight.
4. **Sign in to Expo Go** with the same Expo account (account icon, top right). On a physical iPhone, Expo Go refuses to open a project from a dev server unless Expo CLI and Expo Go use the same account (see [Expo Go sign-in required](https://docs.expo.dev/troubleshooting/expo-go-sign-in-required.md)).

Redo step 2 only when the project moves to a new Expo SDK.

### Every time

```bash
npm install          # first time / after pulling dependency changes
npx expo start --go  # starts Metro and shows a QR code
```

Scan the QR code with the iPhone **Camera** app and tap the banner to open the app in Expo Go (or type the `exp://…` URL into Expo Go). Edits hot-reload; shake the phone for the developer menu.

> The app has only been QA'd on Android phones and tablets (Pixel 7 / Pixel Tablet emulators). iOS layout and behaviour in Expo Go have not been verified yet.

- **Same network:** the iPhone and the computer must be on the same Wi-Fi, and iOS must allow Expo Go to use the **Local Network** (accept the prompt, or Settings → Privacy & Security → Local Network).
- **Different networks / blocked LAN** (guest Wi-Fi, VPN, corporate network): `npx expo start --go --tunnel`.
- **Stale bundle:** `npx expo start --go --clear`.

### Alternative: development build

Expo recommends a development build over Expo Go for real projects. It needs the same Apple Developer membership. With Xcode installed, connect the iPhone by USB, enable **Developer Mode** (Settings → Privacy & Security), then:

```bash
npx expo install expo-dev-client
npx expo run:ios --device      # builds, installs and starts Metro
```

Or build in the cloud (no Xcode): `npx eas-cli@latest device:create`, then `npx eas-cli@latest build --platform ios --profile development`, install the build from the link, and run `npx expo start --dev-client`. The bundle identifier is `com.steve.cardkeeper` (set in `app.json`).

## Building the release APK

Prerequisites: JDK 17, Android SDK (`ANDROID_HOME` set), Node.

`android/` is generated and git-ignored. Regenerate it any time app config or native dependencies change:

```bash
npx expo prebuild --platform android --clean
```

The local config plugin [plugins/withReleaseSigning.js](plugins/withReleaseSigning.js) (registered in `app.json`) re-applies the release signing config and limits ABIs to `armeabi-v7a`, `arm64-v8a` and `x86_64` on every prebuild.

### Signing

The release keystore lives **outside the repo** at `~/keystores/cardkeeper.jks` (alias `cardkeeper`). Its credentials are in `~/.gradle/gradle.properties`:

```properties
CARDKEEPER_STORE_FILE=/Users/<you>/keystores/cardkeeper.jks
CARDKEEPER_STORE_PASSWORD=...
CARDKEEPER_KEY_ALIAS=cardkeeper
CARDKEEPER_KEY_PASSWORD=...
```

> **Back up the keystore and its passwords** (e.g. a password manager plus an offline copy). Android only installs an update over an existing install if it is signed with the same key — if the keystore is lost, existing users must uninstall and reinstall (losing local data).

Without these properties the release build falls back to the debug key (installable, but not suitable for distribution).

To create a new keystore:

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore ~/keystores/cardkeeper.jks \
  -alias cardkeeper -keyalg RSA -keysize 2048 -validity 10000
```

### Build

```bash
cd android && ./gradlew assembleRelease
# -> android/app/build/outputs/apk/release/app-release.apk
mkdir -p ../dist && cp app/build/outputs/apk/release/app-release.apk ../dist/CardKeeper-1.3.0.apk
```

Verify the signature:

```bash
$ANDROID_HOME/build-tools/36.0.0/apksigner verify --print-certs dist/CardKeeper-1.3.0.apk
```

## Sideloading

- **adb** (USB debugging or wireless): `adb install -r dist/CardKeeper-1.3.0.apk`
- **File transfer**: copy the APK to the device (USB, cloud drive, email), open it in a file manager, and allow **Install unknown apps** for that app when prompted (Settings → Apps → Special access → Install unknown apps).

## Bumping the version

In `app.json` update both:

- `expo.version` (shown to users, e.g. `1.0.1`)
- `expo.android.versionCode` (integer; must increase on every release)

Then re-run `npx expo prebuild --platform android --clean` and build again, naming the copy `dist/CardKeeper-<version>.apk`.

## Adding a new game

1. **Registry** — add (or flip `available: true` on) an entry in [src/games/registry.ts](src/games/registry.ts): `id`, `name`, `description`, `route`, `icon` (MaterialCommunityIcons name), `playerCount`.
2. **Game module** — implement the engine/store/screens under `src/games/<gameId>/` and the routes under `src/app/<route>/` (see `src/games/ginRummy` and `src/app/gin`).
3. **Rules page** — create `src/games/rules/<gameId>.ts` exporting a `GameRules` object (see [types.ts](src/games/rules/types.ts)) and register it in [src/games/rules/index.ts](src/games/rules/index.ts) under the same `id`. Every game in the registry must have rules content (checked by `rules.test.ts`).
4. **Persistence** — keep the game in a zustand store persisted under its own key (`card-keeper/<gameId>`, versioned, sanitised on load; see `src/games/cribbage/store`). Release builds keep users' saved games across updates, so bump the store `version` and migrate when the shape changes.
5. **Home "Continue" card** — add the in-progress game to [src/features/home/savedGames.ts](src/features/home/savedGames.ts) (and its source wiring) so the home screen can resume it, and add the store's `clear()` to the `ErrorBoundary` reset in [src/app/_layout.tsx](src/app/_layout.tsx) so "reset data" wipes it too.
6. **Tests** — pure logic (engine, store, summaries) gets Jest tests next to the code. Route screens are tested from `src/features/<feature>/*Screen.test.tsx` importing `@/app/...`: every file in `src/app/` is a route, so a `*.test.tsx` there breaks the Metro bundle. Mock `@expo/vector-icons` in screen tests.
7. **Native modules** — Cribbage's board uses `react-native-svg`. Adding any library with native code means regenerating Android (`npx expo prebuild --platform android --clean`) and rebuilding the debug/release app. Expo Go only works for libraries it bundles (`react-native-svg` is one), so check before adding a dependency, and always add it with `npx expo install <package>`.
8. **QA before release** — run lint/typecheck/tests, `npx expo-doctor` and `npx expo install --check`, then try both orientations, font scale 1.5 and a tablet; save screenshots to `docs/qa/` as `<game>-<screen>-<device>-<orientation>.png`.
