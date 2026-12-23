import { ArrowSquareIn as FolderInput, CircleNotch as Loader2, X } from '@phosphor-icons/react';
import { useClipboard } from '../../context/FileContext';
import { useLanguage } from '../../context/LanguageContext';

/** Nút "Dán (n)" và nút huỷ ở đầu trang: điện thoại không có chuột phải vào vùng trống, Ctrl+V hay Esc. */
export default function PasteButton() {
    const { t } = useLanguage();
    const { clipboard, isPasting, pasteItems, clearClipboard } = useClipboard();
    const count = clipboard?.items?.length ?? 0;
    if (count === 0) return null;

    return (
        <div className="surface-muted flex items-center h-8 pointer-coarse:h-10 rounded-full text-[var(--ink)] text-xs font-semibold">
            <button
                type="button"
                disabled={isPasting}
                onClick={() => pasteItems()}
                className="flex h-full items-center gap-1.5 pl-3 pr-2 rounded-l-full row-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                title={t('myDrive.pasteTitle', { count })}
            >
                {isPasting ? (
                    <Loader2 className="w-4 h-4 text-[var(--ink-muted)] animate-spin" />
                ) : (
                    <FolderInput className="w-4 h-4 text-[var(--ink-muted)]" />
                )}
                <span>{t('myDrive.paste', { count })}</span>
            </button>
            <span className="w-px h-4 bg-[var(--app-border)]" aria-hidden="true" />
            <button
                type="button"
                disabled={isPasting}
                onClick={clearClipboard}
                aria-label={t('myDrive.cancelPaste')}
                title={`${t('myDrive.cancelPaste')} (Esc)`}
                className="flex h-full min-w-9 pointer-coarse:min-w-11 items-center justify-center gap-1 px-2 rounded-r-full row-hover text-[var(--ink-muted)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
                <X className="w-4 h-4" />
                <kbd className="pointer-coarse:hidden font-sans text-[10px] font-medium" aria-hidden="true">Esc</kbd>
            </button>
        </div>
    );
}
