# Security Policy

Telegram Storage handles Telegram sessions, local file access, optional encryption, loopback REST/WebDAV servers and signed application updates. Please report security issues privately.

## Report a vulnerability

Do not open a public issue for a vulnerability or a suspected credential leak. Use GitHub's private reporting instead: **Security > Report a vulnerability** on [the repository](https://github.com/shabab239/Telegram-Storage-Rust/security).

Include only what is needed to understand the report:

- The Telegram Storage version, platform and installation type.
- The component or workflow involved.
- A short impact description and steps to reproduce with test data.
- Logs or screenshots with private information removed.

Never send Telegram API credentials, login codes, session files, phone numbers, file contents, private file names or paths, proxy passwords, REST API keys, WebDAV links, share-link passwords, vault or file passphrases, recovery bundles or signing keys.

## Responsible testing

- Test only with accounts, devices and data you own or may use.
- Use throwaway files for encryption research. TDENC2 is a frozen-format beta and has not had an independent audit.
- Do not expose the loopback REST, WebDAV, streaming or share-link ports to a LAN or the internet.
- Stop if your testing could reach someone else's account or data, or destroy data.

## Known limits

- The Telegram session file is protected only by your operating system account, like Telegram Desktop's own data. Malware running as your user can copy it. Use Telegram's two-step verification and review active sessions regularly.
- Updates are verified with the public key in `app/src-tauri/tauri.conf.json`. Whoever holds the matching private key can publish updates.

## Public bug reports

Non-sensitive bugs go to [GitHub Issues](https://github.com/shabab239/Telegram-Storage-Rust/issues). Remove identifiers, private file names, paths, file contents and credentials before posting.
