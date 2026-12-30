# Android app

`android/` wraps the deployed site in a Trusted Web Activity: it runs full screen in the phone's browser engine, so logins, uploads, downloads and email links behave as they do in Chrome. Needs Android 8 or newer with Chrome. The site must be online, and web updates reach the phones without a new APK.

## Build

Needs JDK 17+ and the Android SDK (platform 36).

```bash
cd android
./gradlew assembleRelease -PsiteHost=vision-board-wine.vercel.app
# app/build/outputs/apk/release/app-release.apk
```

## Signing

The key is read from `~/.vision-board-signing/signing.properties` (or the path in `VISION_BOARD_SIGNING`), with `storeFile`, `storePassword` and `keyAlias`. **Back that folder up and never commit it.** Without it, installed apps can't be updated. If the key changes, put its SHA-256 fingerprint in `public/.well-known/assetlinks.json`; otherwise a browser bar appears.

Raise `versionCode` in `app/build.gradle.kts` for each new APK.

## Test against a local server

```bash
./gradlew assembleRelease -PsiteScheme=http -PsiteHost=localhost:3000
adb reverse tcp:3000 tcp:3000 && adb reverse tcp:56321 tcp:56321
```
