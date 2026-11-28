import { motion } from 'framer-motion';
import { useMotionPolicy } from '../../context/MotionContext';
import { Download, X, RefreshCw, Sparkles } from 'lucide-react';
import type { UpdateInstallPhase } from '../../services/updateReliability';
import { useTranslation } from 'react-i18next';

interface UpdateBannerProps {
    available: boolean;
    version: string | null;
    downloading: boolean;
    progress: number;
    phase: UpdateInstallPhase | null;
    managedByPackageManager: boolean;
    onUpdate: () => void;
    onDismiss: () => void;
}

export function UpdateBanner({
    available,
    version,
    downloading,
    progress,
    phase,
    managedByPackageManager,
    onUpdate,
    onDismiss
}: UpdateBannerProps) {
    const { t } = useTranslation();
    const { reducedMotion, transition } = useMotionPolicy();
    return (
        <>
            {available && (
                <motion.div
                    data-ui-motion
                    initial={reducedMotion ? false : { opacity: 0, y: -50 }}
                    transition={transition(160)}
                    animate={{ opacity: 1, y: 0 }}
                    className="fixed top-0 left-0 right-0 z-50 border-b border-app-border bg-app-surface-raised p-3"
                >
                    <div className="flex items-center justify-center gap-4 max-w-screen-lg mx-auto">
                        <Sparkles className="w-4 h-4 text-app-accent" />

                        <span className="text-sm font-medium text-app-text">
                            {downloading ? (
                                <>{phase === 'verifying' ? t('runtime.update_verifying') : phase === 'installing' ? t('runtime.update_installing') : t('runtime.update_downloading', {percent: progress})}</>
                            ) : (
                                <>{t('runtime.update_available', {version})}</>
                            )}
                        </span>

                        {downloading ? (
                            <div className="flex items-center gap-2">
                                <RefreshCw className="w-4 h-4 text-app-text-secondary animate-spin" />
                                <div className="w-32 h-1.5 bg-app-border rounded-full overflow-hidden">
                                    <motion.div
                                        className="h-full bg-app-accent rounded-full"
                                        data-ui-motion
                                        initial={reducedMotion ? false : { width: 0 }}
                                        transition={transition(120)}
                                        animate={{ width: `${progress}%` }}
                                    />
                                </div>
                            </div>
                        ) : (
                            <button
                                onClick={onUpdate}
                                className="quiet-control flex items-center gap-2 bg-app-accent px-3 py-1.5 text-sm font-medium text-app-accent-contrast hover:bg-app-accent-hover"
                            >
                                <Download className="w-4 h-4" />
                                {managedByPackageManager ? t('files.open') : t('settings.update_restart')}
                            </button>
                        )}

                        {!downloading && (
                            <button
                                onClick={onDismiss}
                                className="p-1 text-app-text-secondary hover:text-app-text transition-colors"
                                title={t('common.close')}
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </motion.div>
            )}
        </>
    );
}
