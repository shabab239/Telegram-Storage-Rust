import { ChevronRight, FolderPlus, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '../../ui';

interface PathBarProps {
    rootName: string;
    path: string;
    onNavigate: (path: string) => void;
    onNewSubfolder?: () => void;
    detailsOpen: boolean;
    onToggleDetails: () => void;
}

/** Where you are inside a folder, plus the two actions that belong to a place. */
export function PathBar({ rootName, path, onNavigate, onNewSubfolder, detailsOpen, onToggleDetails }: PathBarProps) {
    const { t } = useTranslation();
    const parts = path ? path.split('/') : [];
    return (
        <nav aria-label={t('v2.location')} className="flex h-9 shrink-0 items-center gap-1 px-4 text-ui">
            <ol className="flex min-w-0 flex-1 items-center gap-0.5 overflow-hidden">
                <li className="min-w-0">
                    <button
                        type="button"
                        onClick={() => onNavigate('')}
                        aria-current={parts.length === 0 ? 'page' : undefined}
                        className={`quiet-control max-w-[16rem] truncate px-1.5 py-0.5 ${parts.length === 0 ? 'font-semibold text-app-text' : 'text-app-text-secondary hover:text-app-text'}`}
                    >
                        {rootName}
                    </button>
                </li>
                {parts.map((part, index) => {
                    const target = parts.slice(0, index + 1).join('/');
                    const last = index === parts.length - 1;
                    return (
                        <li key={target} className="flex min-w-0 items-center gap-0.5">
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-app-text-tertiary" aria-hidden="true" />
                            <button
                                type="button"
                                onClick={() => onNavigate(target)}
                                aria-current={last ? 'page' : undefined}
                                className={`quiet-control max-w-[12rem] truncate px-1.5 py-0.5 ${last ? 'font-semibold text-app-text' : 'text-app-text-secondary hover:text-app-text'}`}
                            >
                                {part}
                            </button>
                        </li>
                    );
                })}
            </ol>
            {onNewSubfolder && (
                <IconButton size="sm" label={t('v2.new_subfolder')} onClick={onNewSubfolder}>
                    <FolderPlus className="h-4 w-4" />
                </IconButton>
            )}
            <IconButton size="sm" label={t('v2.details')} aria-pressed={detailsOpen} onClick={onToggleDetails}>
                <Info className={`h-4 w-4 ${detailsOpen ? 'text-app-accent' : ''}`} />
            </IconButton>
        </nav>
    );
}
