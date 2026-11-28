//! Extra Telegram connections for large uploads.
//!
//! Telegram limits how fast a single connection accepts file parts: an upload
//! starts at full line speed, then settles around 1-2 MB/s no matter how many
//! parts are in flight on that connection. Large uploads therefore spread
//! their parts over several connections to the home data center. All of them
//! use the signed-in session's existing authorization key, the same way
//! Telegram Desktop runs several upload sessions.

use std::sync::Arc;

use grammers_client::Client;
use grammers_mtsender::{ConnectionParams, SenderPool};
use tokio::sync::oneshot;

use crate::vpn_optimizer::NetworkConfig;
use crate::TelegramState;

/// Connections a large upload uses, counting the main one.
pub const LANES: usize = 8;

struct Lanes {
    /// Identity of the session the extra connections were opened for.
    session: usize,
    clients: Vec<Client>,
    stop: Vec<oneshot::Sender<()>>,
}

static LANES_STATE: std::sync::Mutex<Option<Lanes>> = std::sync::Mutex::new(None);

/// Closes the extra connections. Called whenever the main connection is
/// replaced or the account signs out, so no connection outlives its session.
pub fn reset() {
    if let Some(lanes) = LANES_STATE.lock().unwrap().take() {
        log::info!("Closing {} extra upload connections", lanes.clients.len());
        for stop in lanes.stop {
            let _ = stop.send(());
        }
    }
}

/// The main client followed by the extra upload connections, opening those
/// on first use. Falls back to the main client alone when no session is
/// available.
pub async fn clients(state: &TelegramState, network: &NetworkConfig, main: &Client) -> Vec<Client> {
    let session = state.session.lock().await.clone();
    let api_id = *state.api_id.lock().await;
    let (Some(session), Some(api_id)) = (session, api_id) else {
        return vec![main.clone()];
    };
    let key = Arc::as_ptr(&session) as usize;

    let mut guard = LANES_STATE.lock().unwrap();
    if guard.as_ref().map(|lanes| lanes.session) != Some(key) {
        if let Some(old) = guard.take() {
            for stop in old.stop {
                let _ = stop.send(());
            }
        }
        let mut clients = Vec::with_capacity(LANES - 1);
        let mut stops = Vec::with_capacity(LANES - 1);
        for _ in 1..LANES {
            let mut params = ConnectionParams::default();
            params.proxy_url = network.effective_proxy_url();
            let pool = SenderPool::with_configuration(session.clone(), api_id, params);
            clients.push(Client::new(&pool));
            let SenderPool { runner, .. } = pool;
            let (stop_tx, stop_rx) = oneshot::channel::<()>();
            stops.push(stop_tx);
            tauri::async_runtime::spawn(async move {
                tokio::select! {
                    _ = runner.run() => {}
                    _ = stop_rx => {}
                }
            });
        }
        log::info!("Opened {} extra upload connections", clients.len());
        *guard = Some(Lanes {
            session: key,
            clients,
            stop: stops,
        });
    }

    let mut all = vec![main.clone()];
    all.extend(guard.as_ref().unwrap().clients.iter().cloned());
    all
}
