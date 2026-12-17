# Building

Prerequisites: Node ≥ 18, JDK 17+ (`java`, `keytool`), `unzip`. Install JS dependencies with `npm ci`.

## 1. Web bundle
`npm run build:web` → `dist/web` (esbuild IIFE, target `chrome61` + `es2017`, minified, `__MS_MONETIZATION__` defined from `--mon`). `npm run check` verifies ES level (es-check), CSS compatibility and CSP.

## 2. Offline APK (used for the delivered files)
Pinned tools (put them in `/home/claude/tools` or set `TOOLS_DIR`):

| file | SHA-256 |
|---|---|
| `apktool_2.11.1.jar` | `56d59c524fc764263ba8d345754d8daf55b1887818b15cd3b594f555d249e2db` |
| `uber-apk-signer-1.3.0.jar` | `e1299fd6fcf4da527dd53735b56127e8ea922a321128123b9c32d619bba1d835` |

Download them from the projects' GitHub release pages (`iBotPeaches/Apktool` v2.11.1 and `patrickfav/uber-apk-signer` v1.3.0), then compare the SHA-256 yourself (`sha256sum`). The script extracts `aapt2` from the apktool jar and `zipalign` from the uber-apk-signer jar on first use and refuses to run if a hash differs. This offline path is **Linux x86-64 only** (the bundled aapt2/zipalign are Linux binaries); on macOS/Windows use the Gradle project or GitHub Actions instead.

```bash
export MS_KS_PASS='<store/key password>'        # or keep it in ../Keystore/KEYSTORE_INFO.txt (storePassword: …)
npm run build:apk                               # ../APK/MySupermarket-<version>.apk  (store-clean)
npm run build:apk:test                          # ../APK/MySupermarket-<version>-test.apk  (TEST ads/purchases)
# options: --ks=<path.jks> --alias=<alias> --out=<apk path> --mon=off|test
```
What it does: build web → copy `android-shell/` → write `apktool.yml` (versionCode/versionName from `package.json`) → copy payload to `assets/www` → `apktool b` → `zipalign -p 4` → `apksigner sign` (v1+v2+v3, min SDK 24) → **verify and fail on any deviation**: signature schemes, signer ≠ debug key and = release owner, zipalign, package/versionCode/versionName, `minSdk 24 / targetSdk 34`, no `uses-permission`, `debuggable=false`, `allowBackup=false`, `usesCleartextTraffic=false`, no native libraries, no keystore/source maps inside the APK. It also writes `.sha256` and `CERTIFICATE-<version>.txt`.

The Android debug key is **never** used; if the release keystore is missing the build stops.

## 3. GitHub Actions (written, not run)
`.github/workflows/android.yml` — Java 17, Gradle 8.9, AGP 8.7.3 (`android/`), tests first, signing from repository secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`; verifies with `apksigner verify`; uploads the APK as an artifact.

## 4. Android Studio / Gradle (written, not run)
Open `android/`. Create `android/keystore.properties` (git-ignored) with `storeFile`, `storePassword`, `keyAlias`, `keyPassword`, then `gradle assembleRelease -Pmon=off`. There is no debug-key fallback: without a key the release build fails on purpose.

## Signing key
Create your own key on your computer (recommended before the *first* publication):
```bash
keytool -genkeypair -keystore mysupermarket-release.jks -storetype JKS -alias mysupermarket \
  -keyalg RSA -keysize 4096 -validity 13140 -sigalg SHA256withRSA \
  -dname "CN=Hamid Yarali, OU=My Supermarket, O=Hamid & Hamed Yarali, L=Tehran, C=IR"
```
Keep ≥ 2 backups. A store accepts updates only if they are signed with the same key. The delivered key was generated in a cloud sandbox (see `Keystore/KEYSTORE_INFO.txt`).

## Version bump
Edit `version` and `build` in `package.json` (`build` = Android `versionCode`, must increase with every store upload), rebuild.
