import { useEffect } from 'react';
import { X } from '@phosphor-icons/react';
import { useLanguage } from '../../context/LanguageContext';

export default function Modal({
    isOpen,
    onClose,
    title,
    children,
    maxWidth = 'max-w-md',
    showCloseButton = true
}) {
    const { t } = useLanguage();
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && isOpen) {
                onClose && onClose();
            }
        };
        if (isOpen) {
            document.body.style.overflow = 'hidden';
            window.addEventListener('keydown', handleKeyDown);
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 modal-overlay z-50 flex items-center justify-center p-4 duration-200 cursor-pointer animate-fade-in"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label={typeof title === 'string' ? title : undefined}
                className={`popup-surface relative w-full ${maxWidth} max-h-[calc(100dvh-2rem)] rounded-2xl overflow-y-auto overscroll-contain cursor-default`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                {(title || showCloseButton) && (
                    <div className="flex items-center justify-between px-6 py-4 border-b border-divider">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">{title}</h3>
                        {showCloseButton && (
                            <button
                                onClick={onClose}
                                aria-label={t('common.close')}
                                className="toolbar-button"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        )}
                    </div>
                )}

                {/* Body */}
                <div className="p-6">{children}</div>
            </div>
        </div>
    );
}
