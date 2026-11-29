import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Layer } from '../../ui/Layer';
import { Button, Input } from '../../ui';

interface PathPromptDialogProps {
    title: string;
    description?: string;
    initialValue?: string;
    confirmText: string;
    /** Existing subfolder paths offered as suggestions. */
    suggestions?: string[];
    allowEmpty?: boolean;
    onSubmit: (value: string) => Promise<void> | void;
    onClose: () => void;
}

/** Asks for a subfolder name or path (`Photos/2026`). */
export function PathPromptDialog({ title, description, initialValue = '', confirmText, suggestions = [], allowEmpty = false, onSubmit, onClose }: PathPromptDialogProps) {
    const { t } = useTranslation();
    const [value, setValue] = useState(initialValue);
    const [busy, setBusy] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    useEffect(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
    }, []);
    const cleaned = value.split(/[\\/]/).map(part => part.trim()).filter(part => part && part !== '.' && part !== '..').join('/');
    const valid = allowEmpty || cleaned.length > 0;
    const submit = async () => {
        if (!valid || busy) return;
        setBusy(true);
        try {
            await onSubmit(cleaned);
            onClose();
        } finally {
            setBusy(false);
        }
    };
    return (
        <Layer>
            <div
                className="fixed inset-0 z-[220] flex items-center justify-center bg-black/55 p-4"
                onMouseDown={event => { if (event.target === event.currentTarget && !busy) onClose(); }}
                onKeyDown={event => { if (event.key === 'Escape' && !busy) onClose(); }}
            >
                <form
                    role="dialog"
                    aria-modal="true"
                    aria-label={title}
                    className="w-full max-w-md rounded-xl border border-app-border bg-app-surface p-5 shadow-2xl"
                    onSubmit={event => { event.preventDefault(); void submit(); }}
                >
                    <h2 className="text-base font-semibold text-app-text">{title}</h2>
                    {description && <p className="mt-1 text-ui text-app-text-secondary">{description}</p>}
                    <Input
                        ref={inputRef}
                        className="mt-4 w-full"
                        value={value}
                        list="subfolder-suggestions"
                        placeholder={t('v2.subfolder_placeholder')}
                        onChange={event => setValue(event.target.value)}
                    />
                    <datalist id="subfolder-suggestions">
                        {suggestions.map(item => <option key={item} value={item} />)}
                    </datalist>
                    <div className="mt-5 flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>{t('common.cancel')}</Button>
                        <Button type="submit" variant="primary" disabled={!valid || busy}>{confirmText}</Button>
                    </div>
                </form>
            </div>
        </Layer>
    );
}
