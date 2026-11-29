import { Copy, Download, History, Layers, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { TelegramFile } from '../../../types';
import { formatBytes } from '../../../utils';
import { FileTypeIcon } from '../../shared/FileTypeIcon';
import { IconButton } from '../../ui';

interface DetailsPanelProps {
    file: TelegramFile | null;
    selectedCount: number;
    locationName: string;
    onDownload: (file: TelegramFile) => void;
    onClose: () => void;
}

function formatDate(value: string | undefined, language: string): string {
    if (!value) return '';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString(language, { dateStyle: 'medium', timeStyle: 'short' });
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="grid grid-cols-[6.5rem_1fr] gap-2 py-1.5 text-ui">
            <dt className="text-app-text-tertiary">{label}</dt>
            <dd className="min-w-0 break-words text-app-text">{children}</dd>
        </div>
    );
}

/** Facts about the selected file: where it is, how it is stored, older versions. */
export function DetailsPanel({ file, selectedCount, locationName, onDownload, onClose }: DetailsPanelProps) {
    const { t, i18n } = useTranslation();
    return (
        <aside aria-label={t('v2.details')} className="flex w-72 shrink-0 flex-col border-s border-app-border-subtle bg-app-canvas">
            <header className="flex h-11 items-center justify-between px-4">
                <h2 className="text-ui font-semibold text-app-text">{t('v2.details')}</h2>
                <IconButton size="sm" label={t('common.close')} onClick={onClose}><X className="h-4 w-4" /></IconButton>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
                {!file ? (
                    <p className="pt-6 text-center text-ui text-app-text-secondary">
                        {selectedCount > 1 ? t('workspace.selected_count', { count: selectedCount }) : t('v2.details_empty')}
                    </p>
                ) : (
                    <>
                        <div className="flex flex-col items-center gap-3 py-5">
                            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-app-surface">
                                <FileTypeIcon filename={file.type === 'folder' ? '' : file.name} className="h-8 w-8" />
                            </div>
                            <p className="max-w-full break-words text-center text-sm font-semibold text-app-text">{file.name}</p>
                        </div>
                        <dl className="divide-y divide-app-border-subtle">
                            <Row label={t('v2.size')}>{formatBytes(file.size)}</Row>
                            {file.created_at && <Row label={t('v2.uploaded')}>{formatDate(file.created_at, i18n.language)}</Row>}
                            <Row label={t('v2.location')}>{[locationName, file.subpath ?? file.folder_path].filter(Boolean).join(' / ')}</Row>
                            {file.split && (
                                <Row label={t('v2.stored_as')}>
                                    <span className="inline-flex items-center gap-1.5">
                                        <Layers className="h-3.5 w-3.5 text-app-text-tertiary" />
                                        {t('v2.parts', { count: file.split.count })}
                                        {file.pieces_complete === false && <span className="text-app-danger">{t('v2.parts_missing')}</span>}
                                    </span>
                                </Row>
                            )}
                            {file.sha256 && (
                                <Row label="SHA-256">
                                    <button
                                        type="button"
                                        title={file.sha256}
                                        className="inline-flex items-center gap-1.5 font-mono text-xs text-app-text-secondary hover:text-app-text"
                                        onClick={() => { void navigator.clipboard.writeText(file.sha256!); toast.success(t('v2.copied')); }}
                                    >
                                        {file.sha256.slice(0, 16)}… <Copy className="h-3 w-3" />
                                    </button>
                                </Row>
                            )}
                            {file.encryption_state && file.encryption_state !== 'plain' && <Row label={t('v2.protection')}>{t('v2.encrypted')}</Row>}
                        </dl>
                        {file.versions && file.versions.length > 0 && (
                            <section className="mt-5">
                                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-app-text-tertiary">
                                    <History className="h-3.5 w-3.5" />{t('v2.older_versions', { count: file.versions.length })}
                                </h3>
                                <ul className="space-y-1">
                                    {file.versions.map(version => (
                                        <li key={version.id} className="flex items-center gap-2 rounded-control px-2 py-1.5 hover:bg-app-hover">
                                            <div className="min-w-0 flex-1 text-ui">
                                                <p className="truncate text-app-text">{formatDate(version.created_at, i18n.language)}</p>
                                                <p className="text-xs text-app-text-tertiary">{formatBytes(version.size)}</p>
                                            </div>
                                            <IconButton size="sm" label={t('files.download')} onClick={() => onDownload(version)}>
                                                <Download className="h-3.5 w-3.5" />
                                            </IconButton>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}
                    </>
                )}
            </div>
        </aside>
    );
}
