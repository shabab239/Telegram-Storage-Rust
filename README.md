<div align="center">

<img src="assets/brand/logo.svg" alt="Telegram Storage logo" width="80">

# Telegram Storage

A local-first file workspace on top of your own Telegram account.

Organize, upload, preview, stream, sync and share the files you keep in Saved Messages and private Telegram channels. Built with Tauri 2, Rust and React.

[Releases](https://github.com/shabab239/Telegram-Storage-Rust/releases) · [User manual](Docs/USER_MANUAL.md) · [Changelog](CHANGELOG.md) · [Privacy](PRIVACY.md) · [Security](SECURITY.md)

</div>

> [!IMPORTANT]
> Telegram Storage is an independent project and is not affiliated with Telegram. Files stay subject to Telegram's terms and per-file limits. Do not treat it as unlimited storage or as the only copy of important data.

## Features

- **Your Telegram as a drive.** Saved Messages and private channels show up as folders. No extra server, no subscription: files live in your own Telegram account.
- **Files and folders.** List and grid views, subfolders inside every folder, search across all folders, sorting, multi-select with a floating action bar, bulk move/copy/delete, drag and drop, folder groups, whole-folder uploads that keep their layout (or one ZIP) and uploads straight from a URL.
- **No 2 GB wall.** Files larger than Telegram's per-file limit are split into parts on upload and shown, downloaded and streamed as one file again.
- **Versions and integrity.** Re-uploading a file keeps the older copies as versions. Every upload records a SHA-256 checksum and downloads are checked against it. A details panel (`i`) shows size, place, hash, parts and versions; `Space` gives a quick look.
- **Fast, reliable transfers.** Uploads and downloads use several Telegram connections at once on the session you already have. Queues survive restarts and crashes. Pause, resume, retry, bandwidth limits, strict upload order and automatic handling of Telegram's rate limits. Runs from the tray with native notifications.
- **Preview everything.** Images, PDFs, audio, HEIC photos, and video that streams while it downloads (HLS/fMP4 fallbacks for formats the player can't take directly). Browse and extract ZIP, RAR and 7z archives without downloading them first.
- **Folder Sync (desktop).** Two-way sync between a local folder and a channel, with explicit conflict handling and a guard against mass deletions. Read the [Folder Sync guide](SYNC_GUIDE.md) first.
- **Client-side encryption (beta).** Optional TDENC2 encryption (XChaCha20-Poly1305): Telegram only ever receives ciphertext. Local vault, per-file passphrases and recovery bundles. See the [format spec](Docs/TDENC2_FORMAT.md). Not independently audited, and a lost passphrase cannot be recovered.
- **Local integrations (desktop, off by default).** REST API on `127.0.0.1:8550`, WebDAV on `127.0.0.1:8551` (mount it as a network drive) and password-protected local share links. See the [REST API reference](REST_API_Documentation.md) and the [WebDAV guide](WEBDAV_GUIDE.md).
- **Sign in your way.** QR code or phone number and code, with two-step verification and accounts on any Telegram data center. Keep several accounts signed in and switch between them.
- **Fits into Windows.** Right-click files and choose **Send to > Telegram Storage**, paste files with `Ctrl V`, or map the WebDAV server as a drive letter.
- **Android and Android TV.** The same app on phones, tablets and TV, with a foreground transfer service and a TV-friendly focus layout.
- **Make it yours.** Light and dark themes, presets and a custom theme editor, 24 languages with right-to-left support, SOCKS5 and HTTP proxies.
- **Clean by design.** No ads, no paywalls, no analytics, no crash reports, no account server. Every feature is on.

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

The [user manual](Docs/USER_MANUAL.md) covers everything else, including where your files are stored.

> [!WARNING]
> The API hash, login codes, session data, vault passphrases, REST keys and WebDAV links are secrets. Never paste them into issues, logs or screenshots.

## Privacy and security

- Settings, queues, caches, the Telegram session and vault material stay in the app's data folder on your device.
- The API hash and proxy passwords live in the OS credential manager (Windows Credential Manager, macOS Keychain, Secret Service) or the Android Keystore.
- Standard uploads are stored in Telegram as normal files. Encrypted uploads send only ciphertext.
- No ads, no analytics, no crash reports, no account server.
- Local servers bind to `127.0.0.1` only, reject sandboxed and `file://` origins, and compare stream tokens in constant time. Do not forward their ports.
- On Linux and macOS the data folder is readable only by your user.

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

Built on [Telegram Drive](https://github.com/caamer20/Telegram-Drive) by Cameron Amer; folders created there are still recognized. Version numbers and `#issue` references in older code comments refer to that project. Telegram access goes through [grammers](https://github.com/Lonami/grammers), the Rust MTProto client.

## License

The upstream Telegram Drive repository did not publish a license, so no license file is added here yet.
