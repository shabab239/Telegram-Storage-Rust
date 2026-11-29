import type { TransferErrorCategory } from './transferActivity';

type Translate = (key: string, values?: Record<string, unknown>) => string;
interface Failure { error?: string; errorCategory?: TransferErrorCategory | null }

// Older queue entries and transfers running before native persistence can carry
// only a message. Match known reasons without exposing paths or remote errors.
const reasons: [RegExp, string][] = [
  [/FILE_TOO_BIG|FILE_PARTS_INVALID|FILE_PARTS_TOO_MANY|too large|2 GB|TelegramLimit/i, 'action_errors.file_limit'],
  [/AUTH_KEY_UNREGISTERED|SESSION_REVOKED|SESSION_EXPIRED|USER_DEACTIVATED/, 'activity.category_signed_out'],
  [/CHANNEL_PRIVATE|CHANNEL_INVALID|CHAT_WRITE_FORBIDDEN|CHAT_ADMIN_REQUIRED|PEER_ID_INVALID/, 'activity.category_folder_access'],
  [/FLOOD_WAIT|Telegram cooling down/i, 'activity.category_rate_limit'],
  [/read 0 bytes|IO failed|request error: read|connection (reset|closed|aborted)|timed out|broken pipe|unexpected eof/i, 'activity.category_network'],
  [/passphrase required|credentials required|VAULT_LOCKED|KEY_REQUIRED/i, 'activity.category_unlock'],
  [/save this (upload|download) for background recovery/i, 'activity.category_persistence'],
  [/Wi-Fi/i, 'offlinePacks.waiting_wifi'],
  [/waiting for .*network/i, 'offlinePacks.waiting_network'],
  [/no space|disk full|storage is low|free storage|permission denied/i, 'activity.category_storage'],
  [/network|connection|timed out/i, 'activity.category_network'],
  [/not found|no such file/i, 'activity.category_source_missing'],
  [/integrity|verification failed/i, 'activity.category_integrity'],
  [/ACCOUNT_/, 'activity.category_account'],
];

export function transferError({ error, errorCategory }: Failure, t: Translate): string {
  const reason = reasons.find(([pattern]) => pattern.test(error ?? ''))?.[1];
  if (reason) return t(reason);
  if (errorCategory && /^(network|rate_limit|unlock|source_missing|storage|integrity|account|interrupted|persistence|cancelled)$/.test(errorCategory)) return t('activity.category_' + errorCategory);
  // Unknown Telegram errors: name the reason instead of a bare "Transfer error".
  const code = /rpc error \d+: ([A-Z][A-Z0-9_]+)/.exec(error ?? '')?.[1];
  return code ? t('activity.category_other_detail', { reason: code }) : t('activity.category_other');
}
