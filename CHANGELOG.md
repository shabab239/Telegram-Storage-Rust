# Changelog

## 1.1.2

- Faster uploads: files of 10 MB or more go over 8 Telegram connections at once instead of one. Telegram slows each connection to roughly 1 MB/s after a short burst, so one connection was the limit.
- The upload speed shown is now what Telegram has confirmed, averaged over a few seconds, instead of the bytes read from disk. No more false 50 MB/s peaks or jumpy numbers.
- New [user manual](Docs/USER_MANUAL.md), including where your files are stored.

## 1.1.1

- QR sign-in now finishes. Before, the app never asked Telegram for the result after the scan, so it waited forever and the phone listed an incomplete login. Accounts on another Telegram data center and accounts with two-step verification now complete too.
- An expired QR code is replaced automatically.

## 1.1.0

Android release.

- First Android build of this version: one signed APK for arm64, armv7 and x86_64.
- Fixed the Android build, which upstream 4.2.0 broke: Folder Sync code was used on Android while its module was compiled for desktop only.
- Android project moved to the current Tauri template (Gradle 9, Android Gradle Plugin 9, Kotlin 2.2) and NDK 28.
- New launcher icons with the accent color behind them.
- No desktop update checks on Android; new versions come from the Releases page.
- Release binaries are stripped of symbol tables, which makes the APK and the desktop builds smaller.

## 1.0.0

First release of Telegram Storage, built on Telegram Drive 4.2.0 by Cameron Amer.

### Removed

- Adsterra sponsor banner, post-login ad gateway, the local ad-script server with its DNS-over-HTTPS fallback, and the ad frame link bridge.
- $5 supporter license, PayPal checkout, Cloudflare entitlement service and crypto donation links.
- Crash reporting and its consent dialog.
- Android APK self-installer and the `REQUEST_INSTALL_PACKAGES` permission.

### Security

- Loopback servers no longer accept the `null` CORS origin.
- Stream and HLS/fMP4 tokens are compared in constant time.
- On Linux and macOS the app data folder (which holds the Telegram session) is set to owner-only access.
- New updater signing key; updates come only from this repository's releases.

### Changed

- New name, app ID `com.shabab239.telegramstorage`, data folder, logo and icons.
- Neutral zinc theme with one indigo accent; flat controls, no gradients or glass blur.
- Native Android layer restored to `app/android-overrides` and its secure store renamed to a generic credential store.
- Android: uploading a cached shared file and opening the share dialog no longer fail (the mobile dashboard is now type-checked).

### Compatibility

- Channels created by Telegram Drive are still recognized as folders.
- TDENC2 encrypted files stay compatible with Telegram Drive.
