//! Smaller desktop features: subfolder paths, pasted files, the Windows
//! "Send to" entry, mapping WebDAV as a drive letter, and switching between
//! signed-in accounts.

use std::path::{Path, PathBuf};
use std::sync::Mutex;

use grammers_client::InputMessage;
use tauri::{Emitter, Manager, State};

use crate::caption_meta::{clean_path, CaptionMeta};
use crate::commands::utils::resolve_peer;
use crate::TelegramState;

/// Caption text without our marker line.
fn visible_caption(text: &str) -> String {
    match text.rfind("[ts:") {
        Some(start) => text[..start].trim_end().to_string(),
        None => text.to_string(),
    }
}

/// Moves files into a subfolder (or back to the top with `path` empty) by
/// rewriting the marker in their captions. Returns how many were moved.
#[tauri::command]
pub async fn cmd_set_file_path(
    folder_id: Option<i64>,
    message_ids: Vec<i32>,
    path: Option<String>,
    owner_id: Option<String>,
    app: tauri::AppHandle,
    state: State<'_, TelegramState>,
) -> Result<usize, String> {
    if message_ids.is_empty() || message_ids.len() > 500 {
        return Err("Select between 1 and 500 files".into());
    }
    let root = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let account = crate::workspace::AccountGuard::open(&root, owner_id.as_deref())?;
    let client = state
        .client
        .lock()
        .await
        .clone()
        .ok_or("Client not connected")?;
    account.validate_client(&client).await?;
    let peer = resolve_peer(&client, folder_id, &state.peer_cache).await?;
    let target = path.as_deref().and_then(clean_path);
    let mut moved = 0;
    for batch in message_ids.chunks(100) {
        let messages = client
            .get_messages_by_id(&peer, batch)
            .await
            .map_err(|error| error.to_string())?;
        for message in messages.into_iter().flatten() {
            account.validate()?;
            let text = message.text().to_string();
            let mut meta = CaptionMeta::parse(&text);
            if meta.path == target {
                continue;
            }
            meta.path = target.clone();
            let caption = meta.caption(&visible_caption(&text));
            client
                .edit_message(&peer, message.id(), InputMessage::new().text(caption))
                .await
                .map_err(|error| error.to_string())?;
            moved += 1;
        }
    }
    crate::file_inventory::changed(&account, folder_id, &[])?;
    Ok(moved)
}

#[derive(serde::Serialize)]
pub struct FolderEntry {
    pub path: String,
    /// Folder of the file relative to the chosen folder (`a/b`, or empty).
    pub dir: String,
}

/// Every file inside a folder (up to 5,000, symlinks not followed), for
/// uploads that keep the folder layout.
#[tauri::command]
pub async fn cmd_list_folder_files(folder_path: String) -> Result<Vec<FolderEntry>, String> {
    tokio::task::spawn_blocking(move || {
        let root = PathBuf::from(&folder_path);
        if !root.is_dir() {
            return Err(format!("'{folder_path}' is not a folder"));
        }
        let mut out = Vec::new();
        let mut stack = vec![root.clone()];
        while let Some(dir) = stack.pop() {
            let mut entries: Vec<_> = std::fs::read_dir(&dir)
                .map_err(|e| e.to_string())?
                .flatten()
                .collect();
            entries.sort_by_key(|entry| entry.file_name());
            for entry in entries {
                let Ok(kind) = entry.file_type() else { continue };
                let path = entry.path();
                if kind.is_dir() {
                    stack.push(path);
                } else if kind.is_file() {
                    if out.len() >= 5000 {
                        return Err("This folder has more than 5,000 files; upload it in parts or as a zip".into());
                    }
                    let dir = path
                        .parent()
                        .and_then(|parent| parent.strip_prefix(&root).ok())
                        .map(|rel| {
                            rel.components()
                                .map(|c| c.as_os_str().to_string_lossy().to_string())
                                .collect::<Vec<_>>()
                                .join("/")
                        })
                        .unwrap_or_default();
                    out.push(FolderEntry {
                        path: path.to_string_lossy().to_string(),
                        dir,
                    });
                }
            }
        }
        Ok(out)
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Saves bytes pasted from the clipboard to a private temporary file and
/// returns its path, so it can be uploaded like any other file.
#[tauri::command]
pub async fn cmd_stage_pasted_file(
    name: String,
    bytes: Vec<u8>,
    app: tauri::AppHandle,
) -> Result<String, String> {
    if bytes.is_empty() {
        return Err("The clipboard item is empty".into());
    }
    if bytes.len() > 512 * 1024 * 1024 {
        return Err("Paste files up to 512 MB; upload larger ones from disk".into());
    }
    let safe: String = name
        .chars()
        .map(|c| if "\\/:*?\"<>|".contains(c) || c.is_control() { '_' } else { c })
        .collect();
    let safe = if safe.trim().is_empty() { "pasted".to_string() } else { safe };
    let dir = app
        .path()
        .app_cache_dir()
        .map_err(|e| e.to_string())?
        .join("pasted")
        .join(uuid::Uuid::new_v4().to_string());
    tokio::fs::create_dir_all(&dir)
        .await
        .map_err(|e| e.to_string())?;
    let path = dir.join(safe);
    tokio::fs::write(&path, bytes).await.map_err(|e| e.to_string())?;
    Ok(path.to_string_lossy().to_string())
}

/// Paths passed on the command line when the app was started from the
/// "Send to" menu, kept until the interface asks for them.
static LAUNCH_PATHS: Mutex<Vec<String>> = Mutex::new(Vec::new());

/// Files among the command-line arguments (the first argument is the program).
pub fn files_in_args(args: &[String]) -> Vec<String> {
    args.iter()
        .skip(1)
        .filter(|arg| !arg.starts_with('-'))
        .filter(|arg| Path::new(arg).is_file())
        .cloned()
        .collect()
}

pub fn remember_launch_paths(paths: Vec<String>) {
    if !paths.is_empty() {
        LAUNCH_PATHS.lock().unwrap().extend(paths);
    }
}

/// Hands files from "Send to" to the interface of a running instance.
pub fn deliver_external_files(app: &tauri::AppHandle, paths: Vec<String>) {
    if paths.is_empty() {
        return;
    }
    remember_launch_paths(paths);
    let _ = app.emit("external-files", ());
}

#[tauri::command]
pub fn cmd_take_external_files() -> Vec<String> {
    std::mem::take(&mut *LAUNCH_PATHS.lock().unwrap())
}

#[cfg(windows)]
fn send_to_shortcut() -> Result<PathBuf, String> {
    let appdata = std::env::var_os("APPDATA").ok_or("APPDATA is not set")?;
    Ok(PathBuf::from(appdata)
        .join("Microsoft")
        .join("Windows")
        .join("SendTo")
        .join("Telegram Storage.lnk"))
}

#[cfg(windows)]
fn run_powershell(script: &str) -> Result<String, String> {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    let output = std::process::Command::new("powershell.exe")
        .args(["-NoProfile", "-NonInteractive", "-Command", script])
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .map_err(|e| e.to_string())?;
    if output.status.success() {
        Ok(String::from_utf8_lossy(&output.stdout).trim().to_string())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).trim().to_string())
    }
}

#[cfg(windows)]
fn ps_quote(value: &str) -> String {
    format!("'{}'", value.replace('\'', "''"))
}

/// Whether the Windows right-click "Send to > Telegram Storage" entry exists.
#[tauri::command]
pub fn cmd_send_to_status() -> bool {
    #[cfg(windows)]
    {
        send_to_shortcut().is_ok_and(|path| path.exists())
    }
    #[cfg(not(windows))]
    {
        false
    }
}

/// Adds or removes the "Send to" entry (Windows only).
#[tauri::command]
pub fn cmd_send_to_set(enabled: bool) -> Result<bool, String> {
    #[cfg(windows)]
    {
        let shortcut = send_to_shortcut()?;
        if !enabled {
            if shortcut.exists() {
                std::fs::remove_file(&shortcut).map_err(|e| e.to_string())?;
            }
            return Ok(false);
        }
        let exe = std::env::current_exe().map_err(|e| e.to_string())?;
        let script = format!(
            "$s=(New-Object -ComObject WScript.Shell).CreateShortcut({});$s.TargetPath={};$s.IconLocation={};$s.Description='Upload to Telegram Storage';$s.Save()",
            ps_quote(&shortcut.to_string_lossy()),
            ps_quote(&exe.to_string_lossy()),
            ps_quote(&format!("{},0", exe.to_string_lossy())),
        );
        run_powershell(&script)?;
        Ok(shortcut.exists())
    }
    #[cfg(not(windows))]
    {
        let _ = enabled;
        Err("The Send to menu exists only on Windows".into())
    }
}

/// Drive letters currently free, for mapping WebDAV.
#[tauri::command]
pub fn cmd_free_drive_letters() -> Vec<String> {
    #[cfg(windows)]
    {
        ('D'..='Z')
            .rev()
            .filter(|letter| !Path::new(&format!("{letter}:\\")).exists())
            .map(|letter| format!("{letter}:"))
            .collect()
    }
    #[cfg(not(windows))]
    {
        Vec::new()
    }
}

/// Maps the local WebDAV address to a drive letter with `net use` (Windows).
#[tauri::command]
pub fn cmd_map_drive(letter: String, url: String) -> Result<(), String> {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        let letter = letter.trim().trim_end_matches(':').to_ascii_uppercase();
        if letter.len() != 1 || !letter.chars().all(|c| c.is_ascii_uppercase()) {
            return Err("Choose a drive letter".into());
        }
        if !(url.starts_with("http://127.0.0.1:") || url.starts_with("http://localhost:")) {
            return Err("Only the local WebDAV address can be mapped".into());
        }
        let output = std::process::Command::new("net")
            .args(["use", &format!("{letter}:"), &url, "/persistent:no"])
            .creation_flags(CREATE_NO_WINDOW)
            .output()
            .map_err(|e| e.to_string())?;
        if output.status.success() {
            Ok(())
        } else {
            let detail = String::from_utf8_lossy(&output.stderr).trim().to_string();
            Err(if detail.contains("67") || detail.contains("WebClient") {
                "Windows could not reach the WebDAV server. Make sure WebDAV is turned on here and the Windows \"WebClient\" service is running.".into()
            } else {
                detail
            })
        }
    }
    #[cfg(not(windows))]
    {
        let _ = (letter, url);
        Err("Drive letters exist only on Windows; mount the WebDAV address in your file manager".into())
    }
}

#[tauri::command]
pub fn cmd_unmap_drive(letter: String) -> Result<(), String> {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        let letter = letter.trim().trim_end_matches(':').to_ascii_uppercase();
        let output = std::process::Command::new("net")
            .args(["use", &format!("{letter}:"), "/delete", "/y"])
            .creation_flags(CREATE_NO_WINDOW)
            .output()
            .map_err(|e| e.to_string())?;
        if output.status.success() {
            Ok(())
        } else {
            Err(String::from_utf8_lossy(&output.stderr).trim().to_string())
        }
    }
    #[cfg(not(windows))]
    {
        let _ = letter;
        Ok(())
    }
}

/// A signed-in account kept aside while another one is active.
#[derive(serde::Serialize, serde::Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct SavedAccount {
    pub owner: String,
    pub name: String,
}

fn accounts_dir(root: &Path) -> PathBuf {
    root.join("accounts")
}

fn saved_accounts(root: &Path) -> Vec<SavedAccount> {
    let Ok(entries) = std::fs::read_dir(accounts_dir(root)) else {
        return Vec::new();
    };
    let mut out: Vec<SavedAccount> = entries
        .flatten()
        .filter(|entry| entry.path().join("telegram.session").is_file())
        .filter_map(|entry| {
            std::fs::read_to_string(entry.path().join("account.json"))
                .ok()
                .and_then(|text| serde_json::from_str(&text).ok())
        })
        .collect();
    out.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    out
}

/// The signed-in account.
#[tauri::command]
pub async fn cmd_account_current(state: State<'_, TelegramState>) -> Result<SavedAccount, String> {
    let client = state
        .client
        .lock()
        .await
        .clone()
        .ok_or("Not signed in")?;
    let me = client.get_me().await.map_err(|e| e.to_string())?;
    let name = match me.username() {
        Some(username) if me.full_name().trim().is_empty() => format!("@{username}"),
        _ => me.full_name(),
    };
    Ok(SavedAccount {
        owner: me.bare_id().to_string(),
        name,
    })
}

/// Accounts that are signed in but not active.
#[tauri::command]
pub fn cmd_accounts_list(app: tauri::AppHandle) -> Result<Vec<SavedAccount>, String> {
    let root = app.path().app_data_dir().map_err(|e| e.to_string())?;
    Ok(saved_accounts(&root))
}

/// Stops the connection so the session file can be moved.
async fn disconnect(state: &TelegramState) {
    let mut clients = state.client.lock().await;
    state.sync_readiness.invalidate();
    if let Some(shutdown) = state.runner_shutdown.lock().unwrap().take() {
        let _ = shutdown.send(());
    }
    crate::upload_lanes::reset();
    *clients = None;
    *state.session.lock().await = None;
    state.peer_cache.write().await.clear();
}

/// Puts the active account aside (keeping it signed in) and activates
/// `target`, or nothing so a new account can sign in. The interface then
/// reconnects or shows the sign-in screen.
#[tauri::command]
pub async fn cmd_account_switch(
    target: Option<String>,
    app: tauri::AppHandle,
    state: State<'_, TelegramState>,
) -> Result<(), String> {
    let root = app.path().app_data_dir().map_err(|e| e.to_string())?;
    let current = cmd_account_current(state.clone()).await?;
    let current_owner = current.owner;
    let current_name = current.name;
    if let Some(target) = &target {
        if !target.chars().all(|c| c.is_ascii_digit())
            || !accounts_dir(&root).join(target).join("telegram.session").is_file()
        {
            return Err("That account is no longer signed in here".into());
        }
    }
    disconnect(&state).await;
    // Give the runner a moment to release the session file.
    tokio::time::sleep(std::time::Duration::from_millis(300)).await;

    let active = root.join("telegram.session");
    let keep = accounts_dir(&root).join(&current_owner);
    std::fs::create_dir_all(&keep).map_err(|e| e.to_string())?;
    if active.is_file() {
        for suffix in ["", "-wal", "-shm", "-journal"] {
            let from = root.join(format!("telegram.session{suffix}"));
            if from.exists() {
                std::fs::rename(&from, keep.join(format!("telegram.session{suffix}")))
                    .map_err(|e| format!("Could not put the current account aside: {e}"))?;
            }
        }
        let info = SavedAccount {
            owner: current_owner.clone(),
            name: current_name,
        };
        std::fs::write(
            keep.join("account.json"),
            serde_json::to_vec(&info).map_err(|e| e.to_string())?,
        )
        .map_err(|e| e.to_string())?;
    }
    if let Some(target) = target {
        let from_dir = accounts_dir(&root).join(&target);
        for suffix in ["", "-wal", "-shm", "-journal"] {
            let from = from_dir.join(format!("telegram.session{suffix}"));
            if from.exists() {
                std::fs::rename(&from, root.join(format!("telegram.session{suffix}")))
                    .map_err(|e| format!("Could not activate the account: {e}"))?;
            }
        }
        let _ = std::fs::remove_file(from_dir.join("account.json"));
        let _ = std::fs::remove_dir(&from_dir);
    }
    Ok(())
}
