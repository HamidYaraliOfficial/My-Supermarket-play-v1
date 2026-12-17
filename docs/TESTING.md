# Test report

Run date: 2026-12-13/14, environment: cloud Linux container, Node 22, JDK 21, Chromium (Playwright) with software WebGL (SwiftShader). **Nothing was run on a physical Android device or an Android emulator.**

`npm test` runs everything below except the APK build. Result of the final run: **0 failures**.

| suite | command | result |
|---|---|---|
| Old-WebView compatibility gate | `npm run check` | 10/10 checks: `es-check es2017` on `game.js`, `es5` on `boot.js`; CSS free of flex `gap`, logical properties, `min()/max()/clamp()`, `aspect-ratio`, `:is/:where/:has`, `@layer/@container`; every `env(safe-area-*)` has a plain fallback; no inline script/handlers (CSP) |
| i18n coverage | `npm run check:i18n` | 605 keys used in code, 591 defined (dynamic key families included), **0 missing** |
| Unit tests (`node:test`) | `npm run test:unit` | **23/23**: 577 unique products / 13 categories / valid fields; 12 staff roles, 7 store levels, 9 districts, 12 customer types; every category served by a supplier; FA/EN dictionary entries with identical `{placeholders}`; FIFO; expiry → waste; opening stock fits the warehouse; order → truck → unload → stock; refusal when cash/space is short; restock conserves units; **ledger balances** (net = revenue − expenses); no stock ⇒ no revenue; determinism (same seed ⇒ same day); bankruptcy; free-mode options; save round-trip, checksum rejects tampering/truncation, **corrupt main save → backup**, interrupted write → tmp, both corrupt → null |
| End-to-end (Playwright, 851×393, FA) | `npm run test:e2e` | **29/29**: boot; Android back contract (menu → `exit`; dialog → `menu`; in game → `game` opens pause; panel → `menu`; build mode → `game`); time paused while a panel is open; build mode places equipment and charges money; **manual checkout** (scan → pay → revenue booked); `pagehide` writes a save; save/load round trip; corrupted save recovered from backup; language switch FA ↔ EN with `lang`/`dir`; **0 JS errors, 0 external network requests** |
| Old-engine simulation | `npm run test:old-engine` | pass: `Array.flat/flatMap/at`, `String.replaceAll/trimStart/at`, `Object.fromEntries`, `Promise.finally/allSettled`, `structuredClone`, `queueMicrotask`, `ResizeObserver`, `AbortController`… deleted *before* boot; the game still boots, opens 15 panels and plays |
| Boot failure page | `npm run test:boot-fail` | pass ×3: syntax error, runtime throw and missing `game.js` each show the diagnostics page (not a blank screen) |
| Monetization | `npm run test:monetization` | pass ×10: store build has no ad/purchase UI; TEST build labels the ad, locks the reward button until the countdown ends, **skip ⇒ no reward**, completion ⇒ +2 gems |
| UI tours (not in `npm test`) | `tests/e2e/tour.mjs` | all 14 panels opened in FA 851×393, EN 851×393, FA 640×360 and FA 393×851; no JS errors, no suspicious `undefined/NaN/[object` text, 0 external requests (from the tour logs) |
| Full game loop | `tests/e2e/playthrough.mjs` | order via UI → truck → unload → shelves → customers → checkout → revenue |
| Clean rebuild | manual | the web payload inside the APK is byte-identical to a fresh `build-web` from `Source/` (`diff -r`) |
| APK verification | built into `scripts/build-apk.mjs` | 19 checks per APK, see below |

## APK checks (both APKs, every build)
apksigner `Verifies`; signature schemes **v1** (checked for API 21–23, because platforms ≥ 24 evaluate v2/v3), **v2**, **v3**; signer is the release key (`CN=Hamid Yarali`), not "Android Debug"; `zipalign -c -p 4`; `package: com.hamidyarali.mysupermarket`, versionCode/versionName as in `package.json`; `minSdk 24 / targetSdk 34`; no `uses-permission`; `debuggable=false`, `allowBackup=false`, `usesCleartextTraffic=false`, `hardwareAccelerated=true`, `supportsRtl=true`, `extractNativeLibs=false`; no native libraries; payload present; no keystore / source maps inside the APK.

## Screenshots
`scripts/make-showcase-save.mjs` plays a level-3 store for about a week of game days with the real simulation (staff hired, daily orders, marketing), then gives it a fresh delivery so every shelf is stocked; `scripts/make-screenshots.mjs` loads that save in the real game and captures 1600×900 frames (FA + EN), including the manual checkout. They are renders of the running game, not photos of a phone.

## NOT done (please do before publishing)
1. **Install on a real phone** (ideally an old one with Android 7–9 and a new one with Android 13+): launch, immersive mode, notch, rotation, back button, background/foreground, save/load, audio, touch controls, performance.
2. The hand-written smali shell was reviewed line by line but **never executed**; the Java equivalent in `android/` was never compiled.
3. Gradle build and GitHub Actions workflow: written, never run.
4. Real ad/billing SDKs: not integrated (see MONETIZATION.md).
5. Long-run balance (weeks of play), memory over hours, many-branch late game: only partially exercised by the headless simulation.
