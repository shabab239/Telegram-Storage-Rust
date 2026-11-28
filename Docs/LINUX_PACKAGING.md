# Linux packaging and rendering compatibility

Telegram Storage ships two Linux release artifacts. Both use the same application identifier and data locations, and neither removes user configuration, cached metadata or Telegram sessions during an install or upgrade.

## Choose a package

| Format | Best fit | Updates |
| --- | --- | --- |
| `.AppImage` | Portable use across distributions | The signed in-app updater |
| `.deb` | Debian, Ubuntu and derivatives | Install the newer `.deb` from the Releases page |

```bash
sudo apt install ./telegram-storage_X.Y.Z_amd64.deb
```

Other formats (`.rpm`, Arch) can be built from source with `npm run tauri build -- --bundles rpm`.

## AppImage rendering policy

The AppImage starts with WebKitGTK's shared-memory DMA-BUF transport fallback when the Linux Rendering Fix setting is enabled. This runs before WebKitGTK starts and only for AppImage launches. It does not force `GDK_BACKEND` or `EGL_PLATFORM`, and an explicitly supplied WebKit rendering variable is never removed or replaced.

The automatic fallback can be turned off in Settings > General > Performance & Compatibility. A restart is required. The `.deb` package uses the WebKitGTK behavior chosen by the distribution.

If the window is blank and Settings cannot be reached, launch a one-time conservative mode:

```bash
TELEGRAM_STORAGE_SAFE_RENDERING=1 ./Telegram.Storage_X.Y.Z_amd64.AppImage
```

This disables WebKit compositing for that launch and can be slower. It is a last-resort diagnostic mode, not the normal default. Do not add the variable to a shell profile unless other applications need it too.

## Report a Linux startup problem

Copy the diagnostics from Settings when possible. Also include:

- distribution and version;
- package format and Telegram Storage version;
- X11 or Wayland session;
- desktop environment;
- GPU model and driver;
- whether the `.deb` and the AppImage behave differently;
- terminal output from the failing launch; and
- whether `TELEGRAM_STORAGE_SAFE_RENDERING=1` changes the result.

Review diagnostic output before posting it publicly. Do not include Telegram credentials, API hashes, recovery codes or private file names.

## Rollback

Install a previously downloaded release package with the same package tool. Do not delete the application data directory as part of a rollback.
