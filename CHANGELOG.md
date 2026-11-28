# Changelog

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
