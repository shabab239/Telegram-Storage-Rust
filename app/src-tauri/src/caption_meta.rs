//! Telegram Storage metadata kept in a message caption.
//!
//! Telegram stores a file as a message, so the only place for our own
//! metadata that every device sees is the caption. A marker line at the end
//! carries it: `[ts:path=Movies%2F2023;sha256=ab12...;split=k3j9/1/3/2557979203]`.
//! Values are percent-encoded, unknown keys are ignored, and the text before
//! the marker stays readable in any Telegram app.

use serde::{Deserialize, Serialize};

/// Bytes per upload part, fixed by Telegram for big files.
pub const PART_BYTES: u64 = 512 * 1024;

/// Largest single file Telegram accepts: 4000 parts (2000 MiB), or 8000
/// parts with Telegram Premium.
pub fn max_file_bytes(premium: bool) -> u64 {
    (if premium { 8000 } else { 4000 }) * PART_BYTES
}

/// Size of each piece when a file is split, a little under the limit.
pub fn piece_bytes(premium: bool) -> u64 {
    (if premium { 7800 } else { 3800 }) * PART_BYTES
}

/// One piece of a file that was split because it exceeded the limit.
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct SplitMarker {
    /// Random identifier shared by all pieces of one file.
    pub group: String,
    /// 1-based piece number.
    pub index: u32,
    pub count: u32,
    /// Size of the whole original file.
    pub total: u64,
}

#[derive(Clone, Debug, Default, Serialize, Deserialize, PartialEq, Eq)]
pub struct CaptionMeta {
    /// Folder path inside a top-level folder, `/`-separated, no leading slash.
    pub path: Option<String>,
    /// SHA-256 of the bytes stored in this message, lowercase hex.
    pub sha256: Option<String>,
    pub split: Option<SplitMarker>,
}

const OPEN: &str = "[ts:";

fn encode(value: &str) -> String {
    let mut out = String::with_capacity(value.len());
    for ch in value.chars() {
        match ch {
            '%' | ';' | '=' | ']' | '[' | '\n' | '\r' => {
                let mut buf = [0u8; 4];
                for byte in ch.encode_utf8(&mut buf).bytes() {
                    out.push_str(&format!("%{byte:02X}"));
                }
            }
            _ => out.push(ch),
        }
    }
    out
}

fn decode(value: &str) -> String {
    let bytes = value.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let Some(byte) = value
                .get(i + 1..i + 3)
                .and_then(|hex| u8::from_str_radix(hex, 16).ok())
            {
                out.push(byte);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// Normalizes a folder path: forward slashes, no empty or dot segments.
pub fn clean_path(path: &str) -> Option<String> {
    let parts: Vec<&str> = path
        .split(['/', '\\'])
        .map(str::trim)
        .filter(|part| !part.is_empty() && *part != "." && *part != "..")
        .collect();
    (!parts.is_empty()).then(|| parts.join("/"))
}

impl CaptionMeta {
    pub fn is_empty(&self) -> bool {
        self.path.is_none() && self.sha256.is_none() && self.split.is_none()
    }

    /// Reads the marker from a caption. Captions without one give an empty value.
    pub fn parse(text: &str) -> Self {
        let mut meta = Self::default();
        let Some(start) = text.rfind(OPEN) else {
            return meta;
        };
        let body = &text[start + OPEN.len()..];
        let Some(end) = body.find(']') else {
            return meta;
        };
        for pair in body[..end].split(';') {
            let Some((key, value)) = pair.split_once('=') else {
                continue;
            };
            let value = decode(value);
            match key {
                "path" => meta.path = clean_path(&value),
                "sha256" if value.len() == 64 && value.bytes().all(|b| b.is_ascii_hexdigit()) => {
                    meta.sha256 = Some(value.to_ascii_lowercase())
                }
                "split" => {
                    let fields: Vec<&str> = value.split('/').collect();
                    if let [group, index, count, total] = fields[..] {
                        if let (Ok(index), Ok(count), Ok(total)) =
                            (index.parse(), count.parse(), total.parse())
                        {
                            if index >= 1 && index <= count && !group.is_empty() {
                                meta.split = Some(SplitMarker {
                                    group: group.to_string(),
                                    index,
                                    count,
                                    total,
                                });
                            }
                        }
                    }
                }
                _ => {}
            }
        }
        meta
    }

    /// The marker line, or `None` when there is nothing to record.
    pub fn render(&self) -> Option<String> {
        if self.is_empty() {
            return None;
        }
        let mut pairs = Vec::new();
        if let Some(path) = &self.path {
            pairs.push(format!("path={}", encode(path)));
        }
        if let Some(sha) = &self.sha256 {
            pairs.push(format!("sha256={sha}"));
        }
        if let Some(split) = &self.split {
            pairs.push(format!(
                "split={}/{}/{}/{}",
                encode(&split.group),
                split.index,
                split.count,
                split.total
            ));
        }
        Some(format!("{OPEN}{}]", pairs.join(";")))
    }

    /// `visible` followed by the marker on its own line.
    pub fn caption(&self, visible: &str) -> String {
        match (visible.trim().is_empty(), self.render()) {
            (_, None) => visible.to_string(),
            (true, Some(marker)) => marker,
            (false, Some(marker)) => format!("{visible}\n{marker}"),
        }
    }
}

/// `Movie.mkv` piece 2 -> `Movie.mkv.002` (7-Zip split naming, so other tools can join them).
pub fn piece_name(name: &str, index: u32) -> String {
    format!("{name}.{index:03}")
}

/// `Movie.mkv.002` -> `Movie.mkv`.
pub fn original_name(piece: &str) -> &str {
    match piece.rsplit_once('.') {
        Some((stem, digits)) if digits.len() == 3 && digits.bytes().all(|b| b.is_ascii_digit()) => stem,
        _ => piece,
    }
}

/// A short random identifier for a split group.
pub fn new_group() -> String {
    const ALPHABET: &[u8] = b"abcdefghijklmnopqrstuvwxyz0123456789";
    (0..10)
        .map(|_| ALPHABET[rand::random::<u32>() as usize % ALPHABET.len()] as char)
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn round_trip() {
        let meta = CaptionMeta {
            path: Some("Movies/2023 [HD]; best=yes".into()),
            sha256: Some("a".repeat(64)),
            split: Some(SplitMarker {
                group: "k3j9".into(),
                index: 2,
                count: 3,
                total: 2_557_979_203,
            }),
        };
        let caption = meta.caption("Godzilla.mkv, part 2 of 3");
        assert!(caption.starts_with("Godzilla.mkv, part 2 of 3\n[ts:"));
        assert_eq!(CaptionMeta::parse(&caption), meta);
    }

    #[test]
    fn plain_captions_have_no_meta() {
        assert!(CaptionMeta::parse("holiday photos").is_empty());
        assert!(CaptionMeta::parse("").is_empty());
        assert!(CaptionMeta::parse("[ts:split=x/5/3/10]").split.is_none());
    }

    #[test]
    fn piece_names() {
        assert_eq!(piece_name("a.mkv", 2), "a.mkv.002");
        assert_eq!(original_name("a.mkv.002"), "a.mkv");
        assert_eq!(original_name("a.mkv"), "a.mkv");
    }

    #[test]
    fn paths_are_cleaned() {
        assert_eq!(clean_path("/a//b\\c/../"), Some("a/b/c".into()));
        assert_eq!(clean_path(" / "), None);
    }
}
