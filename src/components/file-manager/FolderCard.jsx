import { memo } from 'react';
import { Folder, DotsThreeVertical as MoreVertical, UsersThree as Users, Star } from '@phosphor-icons/react';
import StarButton from '../common/StarButton';
import { getCardColorVars } from '../../utils/fileColors';
import { useLanguage } from '../../context/LanguageContext';
import ItemLocation from './ItemLocation';
import { TagIcons } from '../common/TagChips';
import useItemGestures from '../../hooks/useItemGestures';

function FolderCard({ folder, onDoubleClick, onContextMenu, onStarToggle, isSelected, isCut = false, isDraggable, isSelectionActive, onSelectOnly, onToggleSelect, onSelectRange, onOpenLocation }) {
    const { t } = useLanguage();
    // Cả thẻ ăn theo màu hiệu lực (customColor, hoặc xám mặc định của thư mục):
    // nền, viền, tên và icon đều đọc từ cùng một bộ biến CSS đã cân tương phản.
    // Chi tiết xem đầu file FileCard.jsx và utils/fileColors.js.
    const colorVars = getCardColorVars(folder);

    const gestures = useItemGestures({
        id: folder.id,
        isSelected,
        isSelectionActive,
        onOpen: () => onDoubleClick && onDoubleClick(folder),
        onContextMenu: (e) => onContextMenu && onContextMenu(e, folder),
        onSelectOnly,
        onToggleSelect,
        onSelectRange,
    });
    const stopDoubleClick = (e) => { e.stopPropagation(); e.preventDefault(); };

    // Tên dài cắt bằng "…", không xuống dòng: thẻ nào cũng cao bằng nhau. Tên đầy đủ ở tooltip.
    return (
        <div
            draggable={isDraggable}
            data-file-item={isDraggable ? folder.id : undefined}
            data-file-drop={isDraggable ? 'folder' : undefined}
            data-folder-id={isDraggable ? folder.id : undefined}
            {...gestures}
            data-select-item
            aria-selected={Boolean(isSelected)}
            style={colorVars}
            className={`group relative flex items-center justify-between gap-0 compact:gap-1 p-2.5 phone:p-2 compact:min-h-16 elev-card rounded-2xl cursor-pointer border
                bg-[var(--fc-surface-l)] dark:bg-[var(--fc-surface-d)]
                hover:bg-[var(--fc-hover-l)] dark:hover:bg-[var(--fc-hover-d)]
                border-[var(--fc-border-l)] dark:border-[var(--fc-border-d)] ${
                isCut ? 'opacity-50 border-dashed' : ''
            } ${isSelected ? 'selected-glow' : ''}`}
        >
            <div className="flex flex-1 items-center gap-2.5 phone:gap-1.5 min-w-0 pr-1 compact:pr-0">
                <div className="relative p-2 tablet:p-1.5 phone:p-1 shrink-0">
                    <Folder weight="fill" className="w-5 h-5 text-[var(--fc-icon-l)] dark:text-[var(--fc-icon-d)]" />
                    {/* Thẻ gọn: sao và "được chia sẻ" thành huy hiệu ở góc icon, nhường chỗ cho tên */}
                    {folder.isStarred && !folder.isSharedWithMe && (
                        <span role="img" aria-label={t('card.starredBadge')} className="hidden compact:flex absolute -top-1 -right-1 pointer-events-none items-center justify-center w-4 h-4 rounded-full bg-[var(--panel)] ring-1 ring-[var(--fc-border-l)] dark:ring-[var(--fc-border-d)]">
                            <Star weight="fill" className="w-2.5 h-2.5 text-[var(--ink)]" />
                        </span>
                    )}
                    {folder.isShared && (
                        <span role="img" aria-label={t('card.sharedBadge')} className="hidden compact:flex absolute -bottom-1 -right-1 pointer-events-none items-center justify-center w-4 h-4 rounded-full bg-[var(--panel)] ring-1 ring-[var(--fc-border-l)] dark:ring-[var(--fc-border-d)]">
                            <Users weight="bold" className="w-2.5 h-2.5 text-[var(--ink-muted)]" />
                        </span>
                    )}
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                    <span
                        className="text-sm phone:text-[13px] font-semibold truncate leading-snug text-[var(--fc-ink-l)] dark:text-[var(--fc-ink-d)]"
                        title={folder.name}
                    >
                        {folder.name}
                    </span>
                    {/* Dòng phụ: "được chia sẻ" và icon nhãn — để riêng để tên được trọn chiều ngang */}
                    <div className="flex items-center gap-1.5 min-w-0 empty:hidden">
                        {folder.isShared && (
                            <span className="text-[11px] flex compact:hidden items-center gap-1 min-w-0 text-[var(--fc-muted-l)] dark:text-[var(--fc-muted-d)]">
                                <Users weight="bold" className="w-3 h-3 shrink-0" />
                                <span className="truncate">{t('card.sharedBadge')}</span>
                            </span>
                        )}
                        <TagIcons tags={folder.tags} stacked />
                    </div>
                    {/* Kết quả tìm kiếm: thư mục này nằm ở đâu (##90) */}
                    <ItemLocation item={folder} onOpen={onOpenLocation} />
                </div>
            </div>

            <div className="flex items-center gap-1 compact:gap-0 shrink-0">
                {/* Tep nguoi khac chia se: cot is_starred thuoc chu so huu nen an nut */}
                {!folder.isSharedWithMe && (
                    <StarButton
                        size="sm"
                        isStarred={folder.isStarred}
                        onToggle={() => onStarToggle && onStarToggle(folder.id)}
                        className="compact:hidden"
                    />
                )}
                <button
                    onClick={(e) => onContextMenu && onContextMenu(e, folder)}
                    onDoubleClick={stopDoubleClick}
                    className="p-1 rounded-full transition-colors text-[var(--fc-muted-l)] dark:text-[var(--fc-muted-d)] hover:text-[var(--fc-ink-l)] dark:hover:text-[var(--fc-ink-d)]"
                    title={t('home.moreActions')}
                >
                    <MoreVertical weight="bold" className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
}

export default memo(FolderCard);
