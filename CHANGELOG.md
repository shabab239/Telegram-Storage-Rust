# Changelog

## 1.2.1

Big uploads are reliable now.

### Fixed

- A dropped connection no longer fails a big upload: the failed piece is sent again on another connection.
- Big files upload one at a time, so several large uploads no longer starve each other.
- Split files keep their full original name instead of a shortened one, and captions no longer show internal markers.
- An interrupted split upload (plain or protected) continues where it stopped instead of starting over, and parts already sent are reused, not left behind in Telegram.
- Passphrase-protected uploads could fail at once with "Passphrase prompt expired".
- Playing a large protected file could crash the app.

### New

- Protected (encrypted) files over 2 GB are split into parts like plain files.
- Protected downloads use several Telegram connections and are faster.
- Cancel button on the vault unlock step of a protected upload.

## 1.2.0

New look and a long list of features.

### Fixed

- Files over 2 GB failed with `FILE_PARTS_INVALID`. They are now split into parts of about 1.9 GB on upload (4 GB limit with Telegram Premium) and joined again on download, preview and streaming.
- Dialogs no longer get cut off: every overlay now opens above the whole window and scrolls when it is taller than the screen.
- The Transfers panel can be closed. It comes back when new transfers start or when you open it from the toolbar.
- Failed transfers say why (signed out, folder gone, too big, Telegram rate limit, or the Telegram error name) instead of only "Transfer error".

### New

- Subfolders inside every folder, stored as a path in each file's caption so all your devices see the same tree. Path bar at the top, drag files onto a subfolder, or **Move to subfolder**.
- Folder uploads keep their layout as subfolders (ZIP packing is now optional and off for new installs).
- Faster downloads over several Telegram connections, like uploads.
- SHA-256 checksum recorded at upload and checked on download.
- Versions: re-uploading a file with the same name keeps the older copies, listed in the details panel.
- Details panel (`i`) and quick look (`Space`).
- Floating selection bar at the bottom instead of a bar that pushed the list down.
- Settings open as a full page.
- Sidebar sections: Library, cleanup views, Trash, Storage, Activity, Folders.
- List view is the default for new installs.
- Paste files to upload (`Ctrl V`), Windows **Send to** menu entry, map WebDAV as a drive letter.
- Several Telegram accounts: add another account and switch between them in Settings > General.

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
