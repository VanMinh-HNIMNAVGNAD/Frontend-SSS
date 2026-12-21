import { memo } from 'react';
import { Folder, DotsThreeVertical as MoreVertical, UsersThree as Users, CheckSquare, Square, Star } from '@phosphor-icons/react';
import StarButton from '../common/StarButton';
import { getCardColorVars } from '../../utils/fileColors';
import { useLanguage } from '../../context/LanguageContext';
import ItemLocation from './ItemLocation';
import { TagIcons } from '../common/TagChips';

function FolderCard({ folder, onDoubleClick, onContextMenu, onStarToggle, isSelected, isCut = false, isDraggable, onToggleSelect, onSelectRange, onOpenLocation }) {
    const { t } = useLanguage();
    // Cả thẻ ăn theo màu hiệu lực (customColor, hoặc xám mặc định của thư mục):
    // nền, viền, tên và icon đều đọc từ cùng một bộ biến CSS đã cân tương phản.
    // Chi tiết xem đầu file FileCard.jsx và utils/fileColors.js.
    const colorVars = getCardColorVars(folder);

    // Ô chọn nằm trên biểu tượng thư mục ở mọi cỡ màn hình.
    const handleSelectClick = (e) => {
        e.stopPropagation();
        if (e.shiftKey) {
            e.preventDefault();
            onSelectRange && onSelectRange(folder.id);
        } else {
            onToggleSelect && onToggleSelect(folder.id);
        }
    };
    const stopDoubleClick = (e) => { e.stopPropagation(); e.preventDefault(); };

    // Trên thẻ hẹp, nhãn xuống dòng khi thiếu chỗ để tên thư mục vẫn đọc được.
    return (
        <div
            draggable={isDraggable}
            data-file-item={isDraggable ? folder.id : undefined}
            data-file-drop={isDraggable ? 'folder' : undefined}
            data-folder-id={isDraggable ? folder.id : undefined}
            onDoubleClick={() => onDoubleClick && onDoubleClick(folder)}
            onContextMenu={(e) => onContextMenu && onContextMenu(e, folder)}
            style={colorVars}
            className={`group relative flex items-center justify-between gap-0 compact:gap-1 p-2.5 phone:p-2 compact:min-h-16 rounded-xl cursor-pointer transition-colors border
                bg-[var(--fc-surface-l)] dark:bg-[var(--fc-surface-d)]
                hover:bg-[var(--fc-hover-l)] dark:hover:bg-[var(--fc-hover-d)]
                border-[var(--fc-border-l)] dark:border-[var(--fc-border-d)] ${
                isCut ? 'opacity-50 border-dashed' : ''
            } ${isSelected ? 'ring-2 ring-[var(--accent)]' : ''}`}
        >
            <div className="flex flex-1 items-center gap-2.5 phone:gap-1.5 min-w-0 pr-1 compact:pr-0">
                <div className="relative p-2 tablet:p-1.5 phone:p-1 rounded-lg shrink-0 bg-[var(--fc-panel-l)] dark:bg-[var(--fc-panel-d)] border border-[var(--fc-border-l)] dark:border-[var(--fc-border-d)]">
                    <Folder weight="fill" className={`w-5 h-5 text-[var(--fc-icon-l)] dark:text-[var(--fc-icon-d)] transition-opacity ${
                        isSelected ? 'opacity-0' : 'group-hover:opacity-0'
                    }`} />
                    {/* Ô chọn nằm ngay trên biểu tượng thư mục */}
                    <button
                        onClick={handleSelectClick}
                        onDoubleClick={stopDoubleClick}
                        role="checkbox"
                        aria-checked={isSelected}
                        aria-label={folder.name}
                        className={`flex absolute inset-0 items-center justify-center rounded-xl transition-opacity ${
                            isSelected
                                ? 'opacity-100 text-[var(--ink)]'
                                : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:bg-[var(--app-surface)] text-[var(--fc-muted-l)] dark:text-[var(--fc-muted-d)] hover:text-[var(--ink)]'
                        }`}
                        title={isSelected ? t('card.deselect') : t('card.select')}
                    >
                        {isSelected
                            ? <CheckSquare className="w-4 h-4" />
                            : <Square className="w-4 h-4" />}
                    </button>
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
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span
                            className="min-w-0 text-sm phone:text-[13px] font-semibold line-clamp-2 break-words leading-snug text-[var(--fc-ink-l)] dark:text-[var(--fc-ink-d)]"
                            title={folder.name}
                        >
                            {folder.name}
                        </span>
                        <TagIcons tags={folder.tags} stacked />
                    </div>
                    {folder.isShared && (
                        <span className="text-[11px] flex compact:hidden items-center gap-1 text-[var(--fc-muted-l)] dark:text-[var(--fc-muted-d)]">
                            <Users weight="bold" className="w-3 h-3 shrink-0" />
                            <span className="truncate">{t('card.sharedBadge')}</span>
                        </span>
                    )}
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
