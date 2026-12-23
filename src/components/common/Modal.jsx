import { useEffect } from 'react';
import DialogHeader from '../ui/DialogHeader';

export default function Modal({
    isOpen,
    onClose,
    title,
    subtitle,
    icon,
    children,
    maxWidth = 'max-w-md',
    showCloseButton = true
}) {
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
            className="fixed inset-0 modal-overlay z-50 flex items-center justify-center p-4 cursor-pointer"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label={typeof title === 'string' ? title : undefined}
                className={`popup-surface animate-dialog relative w-full ${maxWidth} max-h-[calc(100dvh-2rem)] rounded-[28px] overflow-y-auto overscroll-contain cursor-default`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                {(title || showCloseButton) && (
                    <DialogHeader icon={icon} title={title} subtitle={subtitle} onClose={showCloseButton ? onClose : undefined} />
                )}

                {/* Body */}
                <div className="px-6 pt-1 pb-6">{children}</div>
            </div>
        </div>
    );
}
