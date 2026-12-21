import { ListBullets as List, SquaresFour as LayoutGrid } from '@phosphor-icons/react';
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
        <div className={`flex items-center gap-0.5 h-9 rounded-lg bg-[var(--panel)] border border-[var(--control-border)] p-0.5 shrink-0 ${className}`}>
            {MODES.map(({ id, Icon, labelKey }) => (
                <button
                    key={id}
                    type="button"
                    onClick={() => setViewMode(id)}
                    title={t(labelKey)}
                    aria-label={t(labelKey)}
                    aria-pressed={viewMode === id}
                    className={`inline-flex items-center justify-center h-full w-9 rounded-md transition-colors cursor-pointer ${
                        viewMode === id ? 'bg-[var(--primary)] text-white' : 'text-[var(--ink-muted)] hover:bg-[var(--row-hover)]'
                    }`}
                >
                    <Icon className="w-[18px] h-[18px]" />
                </button>
            ))}
        </div>
    );
}
