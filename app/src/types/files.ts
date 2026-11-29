import type { EncryptionState, FileEncryptionInfo } from './encryption';

export interface TelegramFile {
  id: number;
  name: string;
  size: number;
  sizeStr: string;
  created_at?: string;
  type?: 'folder' | 'file';
  folder_id?: number | null;
  encryption?: FileEncryptionInfo;
  encryption_state?: EncryptionState;
  mime_type?: string;
  file_ext?: string;
  is_favorite?: boolean;
  is_pinned?: boolean;
  last_opened_at?: number;
  offline_available?: boolean;
  /** Subfolder path inside the Telegram folder (`a/b`), from the caption. */
  folder_path?: string;
  /** SHA-256 recorded at upload. */
  sha256?: string;
  /** Set on each piece of a file stored in parts. */
  split?: SplitInfo;
  /** For a grouped split file: every piece's message id, in order. */
  piece_ids?: number[];
  /** For a grouped split file: false when a piece is missing. */
  pieces_complete?: boolean;
  /** For a subfolder entry: its full path. */
  subpath?: string;
  /** Older uploads with the same name in the same place, newest first. */
  versions?: TelegramFile[];
}

export interface SplitInfo {
  group: string;
  index: number;
  count: number;
  total: number;
}

export type SmartView = 'recents' | 'favorites' | 'pinned' | 'offline' | 'large' | 'old' | 'duplicates';

export interface OfflineCacheStatus {
  file_count: number;
  total_bytes: number;
  max_files: number;
  max_bytes: number;
}

export interface StorageInsightResult {
  files: TelegramFile[];
  complete: boolean;
  scanned_count: number;
  duplicate_groups: number;
}

export interface TelegramFolder {
  id: number;
  name: string;
  parent_id?: number;
  username?: string;
  /** Whether the channel has a public username set. */
  is_public?: boolean;
  group_id?: number | null;
  display_order?: number;
}

export interface FolderGroup {
  id: number;
  name: string;
  color_hex: string;
  display_order: number;
}

export interface FolderInviteInfo {
  link: string;
  is_public: boolean;
  username?: string;
}

export interface BandwidthStats {
  date: string;
  up_bytes: number;
  down_bytes: number;
  limit_bytes: number;
  period: 'weekly';
}
