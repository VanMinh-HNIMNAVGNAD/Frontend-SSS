import { Check, ListBullets as List, SquaresFour as LayoutGrid } from '@phosphor-icons/react';
import { useLanguage } from '../../context/LanguageContext';

const MODES = [
    { id: 'list', Icon: List, labelKey: 'view.list' },
    { id: 'grid', Icon: LayoutGrid, labelKey: 'view.grid' },
];

/**
 * Nút chuyển giữa danh sách và lưới.
 * @param {'list'|'grid'} viewMode
 * @param {(mode: 'list'|'grid') => void} setViewMode
 * @param {string} [className] Thêm class cho khung (ví dụ `shrink-0`)
 */
export default function ViewModeToggle({ viewMode, setViewMode, className = '' }) {
    const { t } = useLanguage();

    return (
        // Nút đôi viên thuốc như Google Drive: nửa đang chọn tô xanh nhạt và có dấu ✓.
        <div className={`flex items-center h-9 rounded-full border border-[var(--control-border)] overflow-hidden shrink-0 ${className}`}>
            {MODES.map(({ id, Icon, labelKey }) => (
                <button
                    key={id}
                    type="button"
                    onClick={() => setViewMode(id)}
                    title={t(labelKey)}
                    aria-label={t(labelKey)}
                    aria-pressed={viewMode === id}
                    data-ripple=""
                    className={`relative inline-flex items-center justify-center gap-1 h-full w-14 first:border-r border-[var(--control-border)] transition-colors cursor-pointer ${
                        viewMode === id ? 'bg-[var(--row-selected)] text-[var(--selected-ink)]' : 'text-[var(--ink-muted)] hover:bg-[var(--row-hover)]'
                    }`}
                >
                    {viewMode === id && <Check weight="bold" className="w-3.5 h-3.5" />}
                    <Icon className="w-[18px] h-[18px]" />
                </button>
            ))}
        </div>
    );
}
