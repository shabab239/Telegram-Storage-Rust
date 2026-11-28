# Telegram Storage Privacy Policy

Last updated: November 28, 2026

Telegram Storage is a local-first desktop and Android client for files kept in your own Telegram account. It has no server of its own, shows no ads, sends no analytics or crash reports and does not sell or share personal information.

## Data stored on your device

Settings, transfer queues, cached thumbnails and previews, local activity flags, the Telegram session database and encrypted vault material are stored in the app's data folder. The Telegram API hash and proxy passwords are kept in the operating system's credential manager or the Android Keystore, apart from the ordinary settings files. Cache controls in Settings remove cached media without touching files stored in Telegram.

## Data sent to Telegram

Sign-in and file operations connect directly to Telegram with the API credentials you supply. Folders are private Telegram channels. Telegram receives the messages and file bytes needed for those operations, under Telegram's own terms and privacy policy. Encrypted uploads send ciphertext, but Telegram can still see metadata such as size, time, account and destination channel.

The optional settings backup is encrypted with your passphrase and stored in your own Saved Messages. Passwords, API and WebDAV keys, proxy details and file data are never included.

## Other network requests

- **Update check:** the desktop app asks GitHub for the latest release manifest of this repository. Updates are signed and checked before they install.
- **Remote URL uploads:** when you upload from a URL, the app downloads from that address.
- **Links you open:** links such as Telegram channel links open in your browser.

There are no other outbound requests.

## Local servers

WebDAV, the REST API and password-protected share links are off until you turn them on. They listen on `127.0.0.1` and need a capability token, API key or password. Turning a server off or regenerating its credential revokes that access.

## Your control

You can clear caches, stop local servers, revoke share links, lock the encryption vault, sign out and remove local settings at any time. Files in Telegram stay in your Telegram account until you delete them there.

## Contact

Report privacy concerns through the private channel described in [SECURITY.md](SECURITY.md).
