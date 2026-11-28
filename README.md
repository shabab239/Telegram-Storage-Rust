<div align="center">

<img src="assets/brand/logo.svg" alt="Telegram Storage logo" width="80">

# Telegram Storage

A local-first file workspace on top of your own Telegram account.

Organize, upload, preview, stream, sync and share the files you keep in Saved Messages and private Telegram channels. Built with Tauri 2, Rust and React.

[Releases](https://github.com/shabab239/Telegram-Storage-Rust/releases) · [Changelog](CHANGELOG.md) · [Privacy](PRIVACY.md) · [Security](SECURITY.md)

</div>

> [!IMPORTANT]
> Telegram Storage is an independent project and is not affiliated with Telegram. Files stay subject to Telegram's terms and per-file limits. Do not treat it as unlimited storage or as the only copy of important data.

## What this version is

Telegram Storage is my own version of [Telegram Drive](https://github.com/caamer20/Telegram-Drive) by Cameron Amer. His core engine is the base. On top of it I made these changes:

- **No ads.** The Adsterra sponsor banner, the post-login ad gateway, the local ad server that fetched ad scripts (with a DNS-over-HTTPS fallback to get around blockers) and the frame link bridge are gone.
- **No payments or license checks.** The $5 supporter license, the PayPal checkout, the Cloudflare entitlement service and the crypto donation links are gone. Every feature is simply on.
- **No telemetry.** Crash reporting and its consent flow are gone. Apart from Telegram, the only outbound requests are the update check to GitHub and the URLs you choose to upload from.
- **Tighter local servers.** The loopback servers no longer accept the `null` origin (sandboxed frames and `file://` pages), stream tokens are compared in constant time, and on Linux and macOS the data folder is limited to your user.
- **Safer Android build.** The APK self-installer and the `REQUEST_INSTALL_PACKAGES` permission are removed, and the native Android layer is back in the repository (`app/android-overrides`).
- **Own identity.** New app ID (`com.shabab239.telegramstorage`), data folder, updater key, logo and a quiet neutral theme with one indigo accent.

Folders created by Telegram Drive are still recognized, so an existing Telegram Drive account works without moving files.

## Platforms

| Platform | How to get it |
| --- | --- |
| Windows 10/11 | Installer (`*-setup.exe`) on the [Releases](https://github.com/shabab239/Telegram-Storage-Rust/releases) page |
| Linux | `.deb` and `.AppImage` on the Releases page |
| macOS | Build from source |
| Android 7+ / Android TV | `*_android.apk` on the Releases page (phones, tablets, TV and emulators in one file) |

## First-time setup

Telegram requires every third-party client to use its own API ID and API hash. Telegram Storage does not ship shared credentials.

1. Sign in at [my.telegram.org](https://my.telegram.org) and open **API development tools**.
2. Create an application and copy its `api_id` and `api_hash`.
3. Open Telegram Storage and enter them. They stay on your device; the hash goes into the operating system's credential store.
4. Sign in with your phone number and the login code, or scan the QR code on desktop. Enter your cloud password if you have one.
5. Use **Saved Messages**, or create channels that the app shows as folders.

> [!WARNING]
> The API hash, login codes, session data, vault passphrases, REST keys and WebDAV links are secrets. Never paste them into issues, logs or screenshots.

## Features

- **Files and folders:** grid and list views, search, sorting, multi-select, bulk actions, drag and drop, folder groups, whole-folder uploads with optional ZIP, remote URL uploads.
- **Transfers:** durable upload and download queues that survive restarts, pause, resume, retry, bandwidth limits, strict upload order, Telegram flood-wait handling, tray operation and native notifications.
- **Viewing:** image viewer, PDF viewer, audio player, video streaming with HLS/fMP4 fallbacks, HEIC previews, ZIP/RAR/7z browsing and extraction.
- **Folder Sync (desktop):** two-way sync between a local folder and a channel, with explicit conflicts and a mass-deletion guard. Read the [Folder Sync guide](SYNC_GUIDE.md) first.
- **Encryption (beta):** optional client-side TDENC2 encryption (XChaCha20-Poly1305) with a local vault, per-file passphrases and recovery bundles. See the [format spec](Docs/TDENC2_FORMAT.md). It has not had an independent audit, and a lost passphrase cannot be recovered.
- **Local integrations (desktop, off by default):** REST API on `127.0.0.1:8550`, WebDAV on `127.0.0.1:8551`, password-protected local share links. See the [REST API reference](REST_API_Documentation.md) and the [WebDAV guide](WEBDAV_GUIDE.md).
- **Personal touch:** light and dark themes, theme presets and a custom theme editor, 24 languages with right-to-left support, SOCKS5 and HTTP proxies.

## Privacy and security

- Settings, queues, caches, the Telegram session and vault material stay in the app's data folder on your device.
- The API hash and proxy passwords live in the OS credential manager (Windows Credential Manager, macOS Keychain, Secret Service) or the Android Keystore.
- Standard uploads are stored in Telegram as normal files. Encrypted uploads send only ciphertext.
- No ads, no analytics, no crash reports, no account server.
- Local servers bind to `127.0.0.1` only. Do not forward their ports.

The Telegram session file (`telegram.session`) is a login. Any program running as your user can read it, the same as with Telegram Desktop. Turn on Telegram's two-step verification, and end unknown sessions in Telegram under **Settings > Devices**.

## Build from source

Prerequisites:

- Node.js 22 or newer
- Rust stable via [rustup](https://rustup.rs/)
- The [Tauri 2 prerequisites](https://v2.tauri.app/start/prerequisites/) for your platform (Windows: Visual Studio Build Tools with C++ and WebView2)

Linux packages (Ubuntu/Debian):

```bash
sudo apt-get install -y libwebkit2gtk-4.1-dev build-essential curl wget file \
  libssl-dev libdbus-1-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev patchelf
```

Run and build:

```bash
git clone https://github.com/shabab239/Telegram-Storage-Rust.git
cd Telegram-Storage-Rust/app
npm ci
npm run tauri dev      # development window
npm run tauri build    # release bundles
```

On Windows the build downloads Microsoft's signed Visual C++ Redistributable and checks its signature before packing the installer.

### Android

The native Android layer (activities, foreground transfer service, Keystore secret store) lives in `app/android-overrides`. You need Android Studio with the SDK and NDK, plus the Rust Android targets.

```bash
cd app
rustup target add aarch64-linux-android armv7-linux-androideabi x86_64-linux-android
npm run tauri android init
node scripts/apply-android-overrides.cjs
npm run android:jni:check
npm run tauri android build -- --apk --target aarch64 --target armv7 --target x86_64
```

Release builds are signed with `app/android-overrides/app/keystore.properties` (not in git: `storeFile`, `storePassword`, `keyAlias`, `keyPassword`).

On Windows without Developer Mode, `tauri android build` stops when it tries to create symbolic links. Use `bash scripts/build-android-local.sh` instead: it compiles each library through Tauri, copies them into the project and runs Gradle. The APK lands in `app/`.

The release workflow builds the APK too once two repository secrets exist: `ANDROID_KEYSTORE_BASE64` (the keystore file in base64) and `ANDROID_KEYSTORE_PASSWORD`.

### Brand images

The logo source is `assets/brand/logo.svg`. `assets/brand/build_brand.py` regenerates the app icons, the in-app logo, the Android launcher icons and the Android TV banner from it.

### Releases and updates

Pushing a `v*` tag runs `.github/workflows/release.yml`, which builds the Windows installer and the Linux packages and attaches them to a GitHub release. In-app updates are signed: to publish them, add the updater private key as the `TAURI_SIGNING_PRIVATE_KEY` repository secret. Without it, releases still build and the app just finds no update. The matching public key is in `app/src-tauri/tauri.conf.json`.

## Credits

- [Telegram Drive](https://github.com/caamer20/Telegram-Drive) by Cameron Amer: the original app this version is built on.
- [grammers](https://github.com/Lonami/grammers): the Rust MTProto client.

Version numbers and `#issue` references in older code comments refer to the upstream Telegram Drive project.

## License

The upstream Telegram Drive repository did not publish a license, so no license file is added here yet.
