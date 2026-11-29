//! Downloads one Telegram file over several connections at once.
//!
//! Telegram limits how fast a single connection serves file chunks, the same
//! way it limits uploads (see `upload_lanes`). Large downloads fetch 512 KB
//! chunks over the upload lanes, a few per connection, and hand them out in
//! order, so memory stays bounded to the chunks in flight.

use std::collections::BTreeMap;
use std::future::Future;
use std::pin::Pin;

use futures::stream::{FuturesUnordered, StreamExt};
use grammers_client::Client;
use grammers_mtsender::InvocationError;
use grammers_tl_types as tl;

pub const CHUNK_BYTES: u64 = 512 * 1024;

pub enum ParallelError {
    /// This file cannot be fetched this way (another data center, a CDN);
    /// nothing was handed out yet, use the sequential download instead.
    Unsupported(String),
    Failed(String),
}

type Fetch = Pin<Box<dyn Future<Output = Result<(u64, Vec<u8>), ParallelError>> + Send>>;

/// Yields the chunks of one file in order, fetching ahead over all clients.
pub struct ParallelChunks {
    clients: Vec<Client>,
    location: tl::enums::InputFileLocation,
    chunks: u64,
    next: u64,
    hand_out: u64,
    retries: u32,
    ready: BTreeMap<u64, Vec<u8>>,
    tasks: FuturesUnordered<Fetch>,
}

impl ParallelChunks {
    pub fn new(
        clients: Vec<Client>,
        location: tl::enums::InputFileLocation,
        total: u64,
        retries: u32,
    ) -> Self {
        Self {
            clients,
            location,
            chunks: total.div_ceil(CHUNK_BYTES),
            next: 0,
            hand_out: 0,
            retries,
            ready: BTreeMap::new(),
            tasks: FuturesUnordered::new(),
        }
    }

    fn fetch(&self, index: u64) -> Fetch {
        let client = self.clients[(index % self.clients.len() as u64) as usize].clone();
        let request = tl::functions::upload::GetFile {
            precise: true,
            cdn_supported: false,
            location: self.location.clone(),
            offset: (index * CHUNK_BYTES) as i64,
            limit: CHUNK_BYTES as i32,
        };
        let retries = self.retries;
        Box::pin(async move {
            let mut attempt = 0;
            loop {
                match client.invoke(&request).await {
                    Ok(tl::enums::upload::File::File(file)) => return Ok((index, file.bytes)),
                    Ok(tl::enums::upload::File::CdnRedirect(_)) => {
                        return Err(ParallelError::Unsupported("served from a CDN".into()))
                    }
                    Err(InvocationError::Rpc(error)) if error.code == 303 => {
                        return Err(ParallelError::Unsupported(format!(
                            "file is on data center {:?}",
                            error.value
                        )))
                    }
                    Err(InvocationError::Rpc(error)) if error.name == "FLOOD_WAIT" => {
                        let wait = error.value.unwrap_or(5).min(300) as u64;
                        tokio::time::sleep(std::time::Duration::from_secs(wait)).await;
                    }
                    Err(error) if attempt < retries => {
                        attempt += 1;
                        log::warn!("Download chunk {index} failed (attempt {attempt}): {error}");
                        tokio::time::sleep(std::time::Duration::from_millis(500 * attempt as u64))
                            .await;
                    }
                    Err(error) => return Err(ParallelError::Failed(error.to_string())),
                }
            }
        })
    }

    /// The next chunk in file order, or `None` at the end.
    pub async fn next_chunk(&mut self) -> Option<Result<Vec<u8>, ParallelError>> {
        if self.clients.is_empty() {
            return Some(Err(ParallelError::Unsupported("no connection".into())));
        }
        loop {
            if let Some(bytes) = self.ready.remove(&self.hand_out) {
                self.hand_out += 1;
                return Some(Ok(bytes));
            }
            if self.hand_out >= self.chunks {
                return None;
            }
            let max_in_flight = self.clients.len() * 2;
            while self.tasks.len() < max_in_flight && self.next < self.chunks {
                let task = self.fetch(self.next);
                self.tasks.push(task);
                self.next += 1;
            }
            match self.tasks.next().await? {
                Ok((index, bytes)) => {
                    self.ready.insert(index, bytes);
                }
                Err(ParallelError::Unsupported(reason)) if self.hand_out > 0 => {
                    return Some(Err(ParallelError::Failed(reason)))
                }
                Err(error) => return Some(Err(error)),
            }
        }
    }
}
