# Telegram Storage user manual

Telegram Storage turns your own Telegram account into a file drive. This manual covers installing, signing in, everyday use, where your data lives, and what to do when something goes wrong.

## Contents

1. [Install](#1-install)
2. [Get your API ID and hash](#2-get-your-api-id-and-hash)
3. [Sign in](#3-sign-in)
4. [Where your files are stored](#4-where-your-files-are-stored)
5. [Folders](#5-folders)
6. [Uploading](#6-uploading)
7. [Downloading and previewing](#7-downloading-and-previewing)
8. [Protected (encrypted) files](#8-protected-encrypted-files)
9. [Sharing, WebDAV and the REST API](#9-sharing-webdav-and-the-rest-api)
10. [Folder Sync](#10-folder-sync)
11. [Library, storage, cleanup and offline packs](#11-library-storage-cleanup-and-offline-packs)
12. [Settings](#12-settings)
13. [Keyboard shortcuts](#13-keyboard-shortcuts)
14. [Updates](#14-updates)
15. [Troubleshooting](#15-troubleshooting)

## 1. Install

Download the file for your system from the [Releases](https://github.com/shabab239/Telegram-Storage-Rust/releases) page.

| System | File | How |
| --- | --- | --- |
| Windows 10/11 | `Telegram.Storage_<version>_x64-setup.exe` | Run it. It installs for your user only, no admin rights needed. |
| Linux (Debian, Ubuntu) | `Telegram.Storage_<version>_amd64.deb` | `sudo apt install ./Telegram.Storage_<version>_amd64.deb` |
| Linux (any) | `Telegram.Storage_<version>_amd64.AppImage` | `chmod +x` the file, then run it. |
| Android 7+ / Android TV | `Telegram.Storage_<version>_android.apk` | Open the file on the device and allow installing from that source when Android asks. |

Windows SmartScreen may warn that the installer is from an unknown publisher, because the installer is not code-signed. Choose **More info > Run anyway**.

## 2. Get your API ID and hash

Telegram requires every third-party app to use its own API credentials. Telegram Storage ships none, so you create your own once:

1. Open [my.telegram.org](https://my.telegram.org) and sign in with your phone number.
2. Open **API development tools**.
3. Fill in an app title and short name (anything, for example "My Storage"), then create the application.
4. Copy the `api_id` (a number) and the `api_hash` (a long string).

Enter both on the first screen of Telegram Storage. They stay on your device. The hash is kept in the operating system's credential store (Windows Credential Manager, macOS Keychain, Linux Secret Service, Android Keystore).

Treat the hash like a password: never post it in issues or screenshots.

## 3. Sign in

**QR code (desktop default).** Scan the code with Telegram on your phone: **Settings > Devices > Link Desktop Device**. If your account has two-step verification, the app then asks for your cloud password. A code that expires is replaced by a new one automatically.

**Phone number.** Enter your number with the country code, then the login code Telegram sends to your other devices (or by SMS), then your cloud password if you have one.

After signing in, the session appears in Telegram under **Settings > Devices**. You can end it there at any time, which signs Telegram Storage out.

**More than one account.** **Settings > General > Accounts > Add another account** keeps the current account signed in and restarts the app at the sign-in screen. Afterwards both accounts are listed there and **Switch** moves between them. Each account keeps its own library and transfer queue.

## 4. Where your files are stored

**Your files are stored in Telegram, in your own account.** There is no separate cloud and no server run by this app.

- **Saved Messages** is the home folder. Files you upload there are messages in your Saved Messages chat, visible in any Telegram app.
- **Every other folder is a private Telegram channel** that the app creates in your account. Its name ends in ` [TD]` (for example `Photos [TD]`) and its description contains `[telegram-storage-folder]`. Only you are a member. You can see these channels in any Telegram app.
- Each file is one message with the file attached. Deleting the message in Telegram deletes the file from Telegram Storage too, and the other way round.
- Protected files are stored the same way, but the attached file is ciphertext. Telegram apps show it as an unreadable file.

**What stays on your computer** is only the app's own data: settings, the sign-in session, queues, previews and caches.

| System | App data (settings, session, queues) | Caches, previews, logs |
| --- | --- | --- |
| Windows | `%APPDATA%\com.shabab239.telegramstorage` | `%LOCALAPPDATA%\com.shabab239.telegramstorage` |
| Linux | `~/.local/share/com.shabab239.telegramstorage` | `~/.cache/com.shabab239.telegramstorage` |
| macOS | `~/Library/Application Support/com.shabab239.telegramstorage` | `~/Library/Caches/com.shabab239.telegramstorage` |
| Android | The app's private storage (removed when you uninstall) | Same |

`telegram.session` in the app data folder is your login. Anyone who copies it can use your account until you end the session in **Settings > Devices** in Telegram. Turn on two-step verification in Telegram.

Downloaded files go wherever you choose when you download them.

## 5. Folders

- **Create a folder:** use the new-folder button in the sidebar. This creates a private channel in your account.
- **Rename or delete a folder:** right-click it in the sidebar. Deleting a folder deletes its channel and every file in it.
- **Use a channel you already have:** in Telegram, rename the channel so its name ends in a space and `[TD]` (for example `Photos [TD]`). Then choose **Sync** in the app's sidebar. It appears under its original name.
- **Folder groups** let you arrange folders into sections in the sidebar. They only change the view, not Telegram.

**Subfolders.** Inside any folder you can make subfolders (the folder-plus button next to the path at the top of the file list). They are not extra channels: each file carries its path in a short marker at the end of its Telegram caption (`[ts:path=Photos%2F2026]`), so every device running Telegram Storage sees the same tree. Open a subfolder with a double-click, go back with the path at the top or `Alt Up`. To move files, drag them onto a subfolder, or select them and choose **Move to subfolder** in the bar at the bottom. A new subfolder with no files yet is remembered on this device only; it shows up everywhere once a file is in it.

**Versions.** Uploading a file with the same name into the same place keeps the old one as an older version. The list shows the newest; the details panel (`i`) lists the older ones with their dates, and each can be downloaded. Delete an older version from Telegram if you no longer need it.

Folders created by the original Telegram Drive app are recognized too.

## 6. Uploading

- Drag files or whole folders onto the window, or use the upload button. Files go into the folder and subfolder you have open.
- **Paste** (`Ctrl V`) uploads files or screenshots from the clipboard.
- **Send to (Windows):** turn on **Settings > General > Windows > Show in the Send to menu**, then right-click files in File Explorer and choose **Send to > Telegram Storage**.
- For each upload you choose **Store** (a normal file, which any Telegram app can open) or **Store & protect** (encrypted first, see section 8).
- A whole folder is uploaded file by file with its layout kept as subfolders. Turn on **Zip folders before upload** in settings to pack it into one ZIP instead.
- **Upload from URL** fetches a file from a link and uploads it.

**Big files.** Telegram takes at most 2 GB per file (4 GB with Telegram Premium). Larger files are split automatically into parts of about 1.9 GB (`Movie.mkv.001`, `.002`, ...). The app shows them as one file, downloads them back into one file and plays them as one video. In other Telegram apps you see the parts; join them with any tool that joins split files (for example 7-Zip), or just download them through Telegram Storage.

**Integrity.** Each upload records the SHA-256 of its bytes in the caption. Downloads are checked against it, and a mismatch is reported instead of leaving a damaged file. The details panel shows the hash.

**Speed.** Telegram limits how fast one connection accepts data. Files of 10 MB or more are therefore split into 512 KB parts sent over 8 connections at once. The speed shown in the transfer list is what Telegram has confirmed over the last few seconds.

**Transfers panel.** Uploads and downloads queue there. You can pause, resume, retry and cancel them. The queue survives restarts: an interrupted large upload continues from the last confirmed part instead of starting over. Bandwidth limits (including time windows) are in the network settings under **Settings > Advanced**.

## 7. Downloading and previewing

- Select files and press **Download** (or `Ctrl D`). You pick the destination. Large downloads use several Telegram connections at once, like uploads.
- Press `Space` for a quick look at the selected file, `i` for its details (size, place, hash, parts, older versions).
- Double-click a file to preview it: images (including HEIC), PDFs, audio, and video. Video streams while it downloads, so you can start watching right away.
- ZIP, RAR and 7z archives can be browsed and single entries extracted without downloading the whole archive first.

## 8. Protected (encrypted) files

**Store & protect** encrypts the file on your device before it is uploaded, using TDENC2 (XChaCha20-Poly1305 with a key from your vault passphrase). Telegram only ever receives ciphertext.

- Set up the vault under **Settings > Encryption**. Create a recovery bundle there and keep it somewhere safe.
- To open a protected file, the vault must be unlocked. It can lock itself automatically.
- **A lost passphrase cannot be recovered**, by you, by Telegram or by anyone else. Without the passphrase or the recovery bundle, protected files are gone.
- The encryption has not had an independent audit. Keep normal copies of anything irreplaceable.

## 9. Sharing, WebDAV and the REST API

Everything here is off until you turn it on.

- **Share a file:** select it and press **Share** (`Ctrl Shift S`). You can share a Telegram channel link, or a local password-protected link served by the app.
- **WebDAV** (**Settings > Advanced**) serves your folders at `127.0.0.1:8551`, so you can mount them as a network drive in File Explorer, Finder or a file manager. Use the full URL the app shows, including the token. On Windows, right after generating the link you can press **Map** to give it a drive letter. See [WEBDAV_GUIDE.md](../WEBDAV_GUIDE.md).
- **REST API** (also under **Settings > Advanced**) at `127.0.0.1:8550` lets scripts list, upload and download files. See [REST_API_Documentation.md](../REST_API_Documentation.md).

These servers only listen on your own computer. Do not forward their ports to the internet.

## 10. Folder Sync

Desktop only. Folder Sync keeps a local folder and a Telegram folder the same in both directions.

- Set it up under **Settings > Folder Sync**: pick a local folder and a Telegram folder.
- When the same file changed on both sides, the app shows a conflict and lets you decide. It never silently overwrites.
- If a sync would delete many files at once, it stops and asks first.

Read [SYNC_GUIDE.md](../SYNC_GUIDE.md) before syncing anything important.

## 11. Library, storage, cleanup and offline packs

The sidebar has three quick entries for these pages: **Trash** (files scheduled for removal, which you can restore until the period ends), **Storage** and **Activity**.

**Your library** (open it from the sidebar) shows files from all scanned folders together: collections and tags, saved searches, favorites, and a photo and video timeline with a slideshow. Collections and tags stay on this device; removing a file from a collection leaves the Telegram file alone.

The library also has these tabs:

- **Storage** shows what the app keeps on this device: previews, thumbnails, converted video, downloads and kept offline files. It lets you clear caches and set cache limits. Clearing a cache never touches the Telegram original.
- **Cleanup** lists possible duplicates (same name and size), large files and files older than a year. Removal is scheduled with a recovery period: until it ends, files stay in Telegram and can be restored.
- **Offline packs** (mainly Android) download a selection to the device so it opens without a connection, for example before travelling. You can limit them to Wi-Fi and give them an expiry date.

## 12. Settings

| Section | What it holds |
| --- | --- |
| General | Accounts (add and switch between Telegram accounts), Windows Send to menu, language, transfers (concurrent downloads), startup and tray behaviour, notifications, updates, video cache size |
| Themes | Light and dark mode, presets, custom theme editor |
| Privacy | What the app remembers locally, settings sync |
| Encryption | Vault, passphrase, recovery bundle, auto-lock |
| Folder Sync | Sync pairs |
| Sharing | Local share links |
| Advanced | REST API, WebDAV, proxy (SOCKS5 or HTTP), network tuning for unstable connections and bandwidth limits |
| About | Version, update check, diagnostics, credits |

The app is available in 24 languages, including right-to-left ones.

## 13. Keyboard shortcuts

| Keys | Action |
| --- | --- |
| `Ctrl F` (`Cmd F`) | Search files |
| `Ctrl A` | Select all files |
| `Enter` | Open the selected file |
| `F2` | Rename the selected file |
| `Ctrl D` | Download the selection |
| `Ctrl Shift S` | Share the selection |
| `Delete` / `Backspace` | Delete the selection |
| `Esc` | Close the dialog or clear the selection |
| `Space` | Quick look at the selected file |
| `I` | Show or hide the details panel |
| `Alt Up` | Go to the parent subfolder |
| `Ctrl V` | Upload files from the clipboard |
| `?` | Show the shortcut list |

In the viewer: `Left`/`J` previous, `Right`/`L` next, `Space` play/pause, `F` full screen, `+`/`-` zoom, `0` fit, `1` actual size, `Esc` close.

## 14. Updates

- **Windows and Linux AppImage:** the app checks this repository's releases and offers signed updates. You can also install a newer release over the old one at any time; your sign-in and settings are kept.
- **Linux .deb:** install the new `.deb` over the old one.
- **Android:** download the new APK from Releases and install it over the old one. Your data is kept because every release is signed with the same key.

## 15. Troubleshooting

**The QR code never finishes and the phone shows an incomplete login.** Fixed in 1.1.1. Update, then end the stuck entry in Telegram under **Settings > Devices**, and scan again.

**Uploads start fast and then drop.** Telegram slows each connection down after a short burst. Version 1.1.2 and later use 8 connections for files of 10 MB or more. Uploads smaller than that use one connection but finish quickly. Also check **Settings > Advanced** for a bandwidth limit you may have set.

**"FLOOD_WAIT" or a long pause.** Telegram asked the app to slow down. The app waits the requested time and continues on its own.

**A folder I created in Telegram does not show up.** Its name must end in ` [TD]`. Rename it, then choose **Sync** in the sidebar.

**Signed out unexpectedly.** The session was ended from another device, or the app data folder was removed. Sign in again; your files are still in Telegram.

**Where are the logs?** In the `logs` folder of the caches location listed in section 4 (on Windows: `%LOCALAPPDATA%\com.shabab239.telegramstorage\logs`). Check a log for your API hash or other secrets before sharing it.

**Report a problem:** [open an issue](https://github.com/shabab239/Telegram-Storage-Rust/issues) with your version, system, and what you did.
