import { ArrowSquareIn as FolderInput, CircleNotch as Loader2 } from '@phosphor-icons/react';
import { useClipboard } from '../../context/FileContext';
import { useLanguage } from '../../context/LanguageContext';

/** Nút "Dán (n)" ở đầu trang: điện thoại không có chuột phải vào vùng trống hay Ctrl+V. */
export default function PasteButton() {
    const { t } = useLanguage();
    const { clipboard, isPasting, pasteItems } = useClipboard();
    const count = clipboard?.items?.length ?? 0;
    if (count === 0) return null;

    return (
        <button
            disabled={isPasting}
            onClick={() => pasteItems()}
            className="surface-muted flex items-center gap-1.5 h-8 pointer-coarse:h-10 px-3 text-[var(--ink)] disabled:opacity-50 disabled:cursor-not-allowed rounded-full text-xs font-semibold transition-colors cursor-pointer"
            title={t('myDrive.pasteTitle', { count })}
        >
            {isPasting ? (
                <Loader2 className="w-4 h-4 text-[var(--ink-muted)] animate-spin" />
            ) : (
                <FolderInput className="w-4 h-4 text-[var(--ink-muted)]" />
            )}
            <span>{t('myDrive.paste', { count })}</span>
        </button>
    );
}
