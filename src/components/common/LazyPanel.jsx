import { Suspense, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import ErrorBoundary, { ErrorFallback } from './ErrorBoundary';

function PendingPanel({ onClose }) {
    const { t } = useLanguage();

    useEffect(() => {
        const cancel = (event) => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', cancel);
        return () => window.removeEventListener('keydown', cancel);
    }, [onClose]);

    return (
        <div className="pending-panel fixed inset-0 z-[100] flex justify-center items-start pt-20" onClick={onClose}>
            <button type="button" className="popup-surface rounded-xl text-sm px-4 py-2 cursor-pointer">
                {t('common.loading')} · {t('common.cancel')}
            </button>
        </div>
    );
}

// Chỉ dựng bảng khi mở. Tải chậm hoặc lỗi tải không làm mất danh sách tệp.
export default function LazyPanel({ component: Panel, isOpen, onClose, ...props }) {
    if (!isOpen) return null;
    return (
        <ErrorBoundary fallback={({ error }) => (
            <ErrorFallback error={error} variant="overlay" onClose={onClose} />
        )}>
            <Suspense fallback={<PendingPanel onClose={onClose} />}>
                <Panel isOpen onClose={onClose} {...props} />
            </Suspense>
        </ErrorBoundary>
    );
}
