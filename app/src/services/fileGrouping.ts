import type { TelegramFile } from '../types';
import { formatBytes } from '../utils';

/** `Movie.mkv.002` -> `Movie.mkv`. */
export function originalPieceName(name: string): string {
  const match = /^(.*)\.\d{3}$/.exec(name);
  return match ? match[1] : name;
}

/**
 * Files stored in pieces (see the backend's caption_meta) show as one file:
 * the first piece stands for the group, named and sized as the original.
 */
export function groupSplitFiles(files: TelegramFile[]): TelegramFile[] {
  const groups = new Map<string, TelegramFile[]>();
  const out: TelegramFile[] = [];
  for (const file of files) {
    if (!file.split) {
      out.push(file);
      continue;
    }
    const key = `${file.folder_id ?? 'saved'}:${file.split.group}`;
    const pieces = groups.get(key);
    if (pieces) pieces.push(file);
    else {
      groups.set(key, [file]);
      out.push(file);
    }
  }
  if (groups.size === 0) return files;
  return out.map(file => {
    if (!file.split) return file;
    const pieces = groups.get(`${file.folder_id ?? 'saved'}:${file.split.group}`) ?? [file];
    pieces.sort((a, b) => (a.split?.index ?? 0) - (b.split?.index ?? 0));
    const first = pieces[0];
    const total = first.split?.total ?? first.size;
    return {
      ...first,
      name: originalPieceName(first.name),
      size: total,
      sizeStr: formatBytes(total),
      file_ext: originalPieceName(first.name).split('.').pop()?.toLowerCase() ?? first.file_ext,
      piece_ids: pieces.map(piece => piece.id),
      pieces_complete: pieces.length === (first.split?.count ?? 1),
    };
  });
}

/** Every message id a file stands for (all pieces of a split file). */
export function messageIdsOf(file: TelegramFile): number[] {
  return file.piece_ids?.length ? file.piece_ids : [file.id];
}

export function expandMessageIds(files: TelegramFile[], ids: number[]): number[] {
  const wanted = new Set(ids);
  const out: number[] = [];
  for (const file of files) {
    if (wanted.has(file.id)) out.push(...messageIdsOf(file));
  }
  for (const id of ids) if (!out.includes(id)) out.push(id);
  return out;
}

function pathOf(file: TelegramFile): string {
  return file.folder_path ?? '';
}

/** A stable negative id for a subfolder entry, so it never collides with a message id. */
export function subfolderId(path: string): number {
  let hash = 0;
  for (let i = 0; i < path.length; i += 1) hash = (hash * 31 + path.charCodeAt(i)) | 0;
  return -(Math.abs(hash) + 1);
}

/**
 * What one level of a folder shows: the files directly at `path` plus one
 * entry per subfolder below it (from file paths and remembered empty folders).
 */
export function filesAtPath(files: TelegramFile[], path: string, emptyFolders: string[] = []): TelegramFile[] {
  const prefix = path ? `${path}/` : '';
  const here: TelegramFile[] = [];
  const children = new Map<string, { count: number; size: number; date?: string }>();
  const addChild = (childPath: string, file?: TelegramFile) => {
    const entry = children.get(childPath) ?? { count: 0, size: 0 };
    if (file) {
      entry.count += 1;
      entry.size += file.size;
      if (!entry.date || (file.created_at ?? '') > entry.date) entry.date = file.created_at;
    }
    children.set(childPath, entry);
  };
  for (const file of files) {
    const filePath = pathOf(file);
    if (filePath === path) {
      here.push(file);
    } else if (filePath.startsWith(prefix) || (!path && filePath)) {
      const rest = filePath.slice(prefix.length);
      const child = rest.split('/')[0];
      if (child) addChild(prefix + child, file);
    }
  }
  for (const folder of emptyFolders) {
    if (folder.startsWith(prefix) || !path) {
      const rest = folder.slice(prefix.length);
      const child = rest.split('/')[0];
      if (child && (path ? folder.startsWith(prefix) : true)) addChild(prefix + child);
    }
  }
  const folders: TelegramFile[] = [...children.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([childPath, info]) => ({
      id: subfolderId(childPath),
      name: childPath.split('/').pop() ?? childPath,
      size: info.size,
      sizeStr: formatBytes(info.size),
      created_at: info.date,
      type: 'folder' as const,
      subpath: childPath,
    }));
  return [...folders, ...here];
}

/**
 * Files uploaded again under the same name in the same place: the newest one
 * stays in the list and carries the older ones as versions.
 */
export function groupVersions(files: TelegramFile[]): TelegramFile[] {
  const byKey = new Map<string, TelegramFile[]>();
  for (const file of files) {
    if (file.type === 'folder' || file.encryption_state && file.encryption_state !== 'plain') continue;
    const key = `${file.folder_id ?? 'saved'}|${pathOf(file)}|${file.name.toLocaleLowerCase()}`;
    byKey.set(key, [...(byKey.get(key) ?? []), file]);
  }
  const older = new Set<number>();
  const versionsOf = new Map<number, TelegramFile[]>();
  for (const group of byKey.values()) {
    if (group.length < 2) continue;
    group.sort((a, b) => b.id - a.id);
    versionsOf.set(group[0].id, group.slice(1));
    for (const file of group.slice(1)) older.add(file.id);
  }
  if (!older.size) return files;
  return files
    .filter(file => !older.has(file.id))
    .map(file => (versionsOf.has(file.id) ? { ...file, versions: versionsOf.get(file.id) } : file));
}

const EMPTY_FOLDERS_KEY = 'telegram-storage.empty-subfolders.v1';

function readEmptyFolders(): Record<string, string[]> {
  try {
    const value = JSON.parse(localStorage.getItem(EMPTY_FOLDERS_KEY) ?? '{}');
    return value && typeof value === 'object' ? value : {};
  } catch {
    return {};
  }
}

/** Subfolders created in the app before any file is in them. */
export function emptySubfolders(ownerId: string | null, folderId: number | null): string[] {
  return readEmptyFolders()[`${ownerId ?? ''}:${folderId ?? 'saved'}`] ?? [];
}

export function rememberSubfolder(ownerId: string | null, folderId: number | null, path: string): void {
  const all = readEmptyFolders();
  const key = `${ownerId ?? ''}:${folderId ?? 'saved'}`;
  all[key] = [...new Set([...(all[key] ?? []), path])];
  localStorage.setItem(EMPTY_FOLDERS_KEY, JSON.stringify(all));
}

export function forgetSubfolder(ownerId: string | null, folderId: number | null, path: string): void {
  const all = readEmptyFolders();
  const key = `${ownerId ?? ''}:${folderId ?? 'saved'}`;
  all[key] = (all[key] ?? []).filter(item => item !== path && !item.startsWith(`${path}/`));
  localStorage.setItem(EMPTY_FOLDERS_KEY, JSON.stringify(all));
}
