import { useCallback, useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { HardDrive, MousePointerClick, UserPlus, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { isAndroidPlatform } from '../../../../utils';
import { useConfirm } from '../../../../context/ConfirmContext';

interface SavedAccount { owner: string; name: string }

const isWindows = typeof navigator !== 'undefined' && /Windows/i.test(navigator.userAgent);

/** Other accounts signed in on this device, and switching between them. */
export function AccountsSettings() {
    const { t } = useTranslation();
    const { confirm } = useConfirm();
    const [current, setCurrent] = useState<SavedAccount | null>(null);
    const [others, setOthers] = useState<SavedAccount[]>([]);
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        void invoke<SavedAccount>('cmd_account_current').then(setCurrent).catch(() => setCurrent(null));
        void invoke<SavedAccount[]>('cmd_accounts_list').then(setOthers).catch(() => setOthers([]));
    }, []);
    const switchTo = async (target: SavedAccount | null) => {
        if (busy) return;
        if (!target && !await confirm({
            title: t('v2.add_account'),
            message: t('v2.add_account_hint'),
            confirmText: t('v2.add_account'),
            variant: 'info',
        })) return;
        setBusy(true);
        try {
            await invoke('cmd_account_switch', { target: target?.owner ?? null });
            // A fresh start connects the account now active, or shows sign-in.
            window.location.reload();
        } catch (error) {
            toast.error(String(error));
            setBusy(false);
        }
    };
    return (
        <section className="settings-group">
            <h3 className="flex items-center gap-2"><Users className="h-3.5 w-3.5" aria-hidden="true" />{t('v2.accounts')}</h3>
            <div className="space-y-1">
                {current && (
                    <div className="flex items-center justify-between rounded-control px-3 py-2">
                        <div>
                            <p className="text-ui font-medium text-app-text">{current.name}</p>
                            <p className="text-xs text-app-text-tertiary">{t('v2.account_active')}</p>
                        </div>
                    </div>
                )}
                {others.map(account => (
                    <div key={account.owner} className="flex items-center justify-between rounded-control px-3 py-2 hover:bg-app-hover">
                        <p className="text-ui text-app-text">{account.name}</p>
                        <button type="button" disabled={busy} onClick={() => void switchTo(account)} className="quiet-control px-3 py-1 text-ui font-medium text-app-accent disabled:opacity-50">
                            {t('v2.switch')}
                        </button>
                    </div>
                ))}
                <button type="button" disabled={busy || !current} onClick={() => void switchTo(null)} className="quiet-control flex w-full items-center gap-2 px-3 py-2 text-ui font-medium text-app-text-secondary hover:text-app-text disabled:opacity-50">
                    <UserPlus className="h-4 w-4" />{t('v2.add_account')}
                </button>
            </div>
        </section>
    );
}

/** Windows right-click "Send to" entry. */
export function SendToSettings() {
    const { t } = useTranslation();
    const [enabled, setEnabled] = useState(false);
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        if (isWindows && !isAndroidPlatform) void invoke<boolean>('cmd_send_to_status').then(setEnabled).catch(() => undefined);
    }, []);
    if (!isWindows || isAndroidPlatform) return null;
    const toggle = async () => {
        setBusy(true);
        try {
            setEnabled(await invoke<boolean>('cmd_send_to_set', { enabled: !enabled }));
        } catch (error) {
            toast.error(String(error));
        } finally {
            setBusy(false);
        }
    };
    return (
        <section className="settings-group">
            <h3 className="flex items-center gap-2"><MousePointerClick className="h-3.5 w-3.5" aria-hidden="true" />{t('v2.windows_integration')}</h3>
            <div className="flex items-center justify-between gap-4 px-3 py-2">
                <div>
                    <p className="text-ui font-medium text-app-text">{t('v2.send_to')}</p>
                    <p className="text-xs text-app-text-secondary">{t('v2.send_to_hint')}</p>
                </div>
                <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={t('v2.send_to')}
                    disabled={busy}
                    onClick={() => void toggle()}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${enabled ? 'bg-app-accent' : 'bg-app-border'} disabled:opacity-50`}
                >
                    <span className={`absolute start-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${enabled ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-0'}`} />
                </button>
            </div>
        </section>
    );
}

/** Maps the WebDAV address to a Windows drive letter. */
export function MapDriveSettings({ url }: { url: string | null }) {
    const { t } = useTranslation();
    const [letters, setLetters] = useState<string[]>([]);
    const [letter, setLetter] = useState('');
    const [mapped, setMapped] = useState<string | null>(() => localStorage.getItem('telegram-storage.mapped-drive'));
    const [busy, setBusy] = useState(false);
    const refresh = useCallback(() => {
        void invoke<string[]>('cmd_free_drive_letters').then(list => {
            setLetters(list);
            setLetter(previous => previous && list.includes(previous) ? previous : list[0] ?? '');
        }).catch(() => undefined);
    }, []);
    useEffect(() => { if (isWindows) refresh(); }, [refresh]);
    if (!isWindows || isAndroidPlatform) return null;
    const map = async () => {
        if (!url || !letter) return;
        setBusy(true);
        try {
            await invoke('cmd_map_drive', { letter, url });
            localStorage.setItem('telegram-storage.mapped-drive', letter);
            setMapped(letter);
            toast.success(t('v2.drive_mapped', { letter }));
            refresh();
        } catch (error) {
            toast.error(String(error));
        } finally {
            setBusy(false);
        }
    };
    const unmap = async () => {
        if (!mapped) return;
        setBusy(true);
        try {
            await invoke('cmd_unmap_drive', { letter: mapped });
        } catch { /* already gone */ }
        localStorage.removeItem('telegram-storage.mapped-drive');
        setMapped(null);
        setBusy(false);
        refresh();
    };
    return (
        <div className="space-y-2 rounded-lg bg-telegram-hover/50 p-3">
            <div className="flex items-center gap-2">
                <HardDrive className="h-4 w-4 shrink-0 text-telegram-subtext" />
                <div>
                    <p className="text-sm font-medium text-telegram-text">{t('v2.map_drive')}</p>
                    <p className="text-xs text-telegram-subtext">{mapped ? t('v2.drive_mapped', { letter: mapped }) : url ? t('v2.map_drive_hint') : t('v2.map_drive_needs_link')}</p>
                </div>
            </div>
            <div className="flex items-center justify-end gap-2">
                {mapped ? (
                    <button type="button" disabled={busy} onClick={() => void unmap()} className="quiet-control px-3 py-1.5 text-xs font-medium text-app-text-secondary hover:text-app-text disabled:opacity-50">{t('v2.unmap_drive')}</button>
                ) : (
                    <>
                        <select value={letter} onChange={event => setLetter(event.target.value)} disabled={!url || busy} aria-label={t('v2.map_drive')} className="settings-select">
                            {letters.map(item => <option key={item} value={item}>{item}</option>)}
                        </select>
                        <button type="button" disabled={!url || !letter || busy} onClick={() => void map()} className="flex items-center gap-1.5 rounded-lg bg-telegram-primary/10 px-3 py-1.5 text-xs font-medium text-telegram-primary transition hover:bg-telegram-primary/20 disabled:opacity-50">{t('v2.map')}</button>
                    </>
                )}
            </div>
        </div>
    );
}
