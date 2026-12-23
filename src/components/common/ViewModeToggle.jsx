import { ListBullets as List, SquaresFour as LayoutGrid } from '@phosphor-icons/react';
import { useLanguage } from '../../context/LanguageContext';
import PillGroup from '../ui/PillGroup';

/**
 * Nút chuyển giữa danh sách và lưới.
 * @param {'list'|'grid'} viewMode
 * @param {(mode: 'list'|'grid') => void} setViewMode
 * @param {string} [className] Thêm class cho khung (ví dụ `shrink-0`)
 */
export default function ViewModeToggle({ viewMode, setViewMode, className = '' }) {
    const { t } = useLanguage();
    return (
        <PillGroup
            iconOnly
            value={viewMode}
            onChange={setViewMode}
            options={[
                { value: 'list', Icon: List, label: t('view.list') },
                { value: 'grid', Icon: LayoutGrid, label: t('view.grid') },
            ]}
            className={`flex items-center gap-0.5 h-9 p-[3px] rounded-full border border-[var(--control-border)] shrink-0 ${className}`}
            itemClass="inline-flex items-center justify-center h-full w-12 rounded-full"
            iconClass="w-[18px] h-[18px]"
        />
    );
}
