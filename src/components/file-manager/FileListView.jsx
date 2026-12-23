import { useState, useCallback, useRef, memo } from 'react';
import { useFiles, useFileSelection, useClipboard, useFilePreview, useDriveAccess } from '../../context/FileContext';
import { useLanguage } from '../../context/LanguageContext';
import { useAiPanel } from '../../context/AiPanelContext';
import { getFileIcon as getSharedFileIcon } from '../../utils/getFileIcon';
import { getCardColorVars } from '../../utils/fileColors';
import { sharingApi } from '../../services/api';
import toast from 'react-hot-toast';
import { formatBytes } from '../../utils/formatFileSize';
import FileSkeleton from '../common/FileSkeleton';
import { canDragFile } from '../../hooks/useFileDrag';
import useSelectAllShortcut from '../../hooks/useSelectAllShortcut';
import useItemGestures from '../../hooks/useItemGestures';
import ContextMenu from './ContextMenu';
import RenameModal from './RenameModal';
import ShareModal from './ShareModal';
import MoveModal from './MoveModal';
import StarButton from '../common/StarButton';
import FileThumbnail from './FileThumbnail';
import ItemLocation from './ItemLocation';
import TagChips from '../common/TagChips';
import { collectInputEntries } from '../../utils/uploadTree';
import tRich from '../../utils/tRich';
import { downloadSingleItem } from '../../utils/downloadItems';
import { formatListDate } from '../../utils/relativeTime';
import { localeTagOf } from '../../utils/locale';
import { alertDialog, promptDialog } from '../../utils/dialog';
import useListMotion from '../../hooks/useListMotion';
import {
    Folder,
    DotsThreeVertical as MoreVertical,
    FolderOpen,
    CaretLeft as ChevronLeft,
    CaretRight as ChevronRight,
    ArrowUp,
    ArrowDown,
    CheckSquare,
    Square,
    Minus,
    ShieldWarning as ShieldAlert,
    MagnifyingGlassMinus as SearchX,
} from '@phosphor-icons/react';

const TYPE_KEY_BY_EXT = [
    // Cùng nhóm đuôi với icon (`utils/getFileIcon.jsx`) và bộ lọc "Loại tệp" của backend
    // (`backend/src/files/file-filters.ts`). Trước ##83 bảng này chỉ biết vài đuôi: `.txt`,
    // `.gif`, `.xls`, `.mov`, `.java`… đều ghi "Tệp tin" trong khi icon và bộ lọc xếp chúng
    // vào đúng loại.
    [/\.pdf$/, 'fileType.pdf'],
    [/\.(xlsx|xls|xlsm|ods|csv|tsv|numbers)$/, 'fileType.spreadsheet'],
    [/\.(docx|doc|odt|rtf|pages)$/, 'fileType.word'],
    [/\.(txt|log|epub)$/, 'fileType.text'],
    [/\.(pptx|ppt|pps|ppsx|odp)$/, 'fileType.ppt'],
    [/\.svg$/, 'fileType.svg'],
    [/\.(png|jpe?g|gif|webp|bmp|tiff?|ico|heic|heif|avif)$/, 'fileType.image'],
    [/\.(psd|ai|sketch|xd)$/, 'fileType.design'],
    [/\.fig$/, 'fileType.figma'],
    [/\.(mp4|mkv|avi|mov|webm|m4v|wmv|flv|3gp|mpe?g)$/, 'fileType.video'],
    [/\.(mp3|wav|aac|flac|ogg|oga|opus|m4a|wma|aiff)$/, 'fileType.audio'],
    [/\.(py|pyw|ipynb)$/, 'fileType.python'],
    [/\.(sql|db|sqlite3?|mdb|accdb)$/, 'fileType.sql'],
    [/\.(md|markdown)$/, 'fileType.markdown'],
    [/\.(exe|msi)$/, 'fileType.exe'],
    [/\.(zip|rar|7z|tar|gz|tgz|bz2|xz|zst|iso|dmg|apk|deb|rpm)$/, 'fileType.archive'],
    [/\.(js|jsx|mjs|cjs|ts|tsx|java|class|jar|kt|kts|scala|c|cpp|cc|cxx|h|hpp|cs|go|rs|rb|php|swift|dart|lua|r|pl|sh|bash|zsh|fish|bat|ps1|json|ya?ml|toml|ini|conf|env|xml|html?|css|scss|sass|less|vue|svelte|graphql|gql|prisma)$/, 'fileType.script'],
];

/** Đuôi lạ thì đoán theo MIME (tệp tải lên từ điện thoại hay mang tên không đuôi). */
const TYPE_KEY_BY_MIME = [
    [/^image\//, 'fileType.image'],
    [/^video\//, 'fileType.video'],
    [/^audio\//, 'fileType.audio'],
    [/pdf/, 'fileType.pdf'],
    [/^text\/plain/, 'fileType.text'],
];

/**
 * Trả về KHOÁ DỊCH của loại tệp, không phải chuỗi hiển thị.
 *
 * Hàm ở ngoài component nên không gọi được `useLanguage()`; nếu trả chuỗi tiếng
 * Việt như trước thì cột "Loại" đứng nguyên tiếng Việt kể cả khi giao diện đã
 * chuyển sang English. Nơi render gọi `t(getFileTypeKey(item))`.
 */
const getFileTypeKey = (item) => {
    if (item.type === 'folder') return 'fileType.folder';
    const name = (item.name || '').toLowerCase();
    const byExt = TYPE_KEY_BY_EXT.find(([re]) => re.test(name));
    if (byExt) return byExt[1];
    const mime = (item.mimeType || '').toLowerCase();
    const byMime = TYPE_KEY_BY_MIME.find(([re]) => re.test(mime));
    return byMime ? byMime[1] : 'fileType.other';
};

/**
 * Icon tệp cho bảng danh sách.
 *
 * Trước đây đây là một bảng if/else riêng với màu Tailwind cứng, nên tệp đã đổi
 * màu (customColor) vẫn hiện đúng màu mặc định của đuôi tệp — đổi màu ở chế độ
 * lưới thì thấy, chuyển sang danh sách là mất. Nay dùng chung util
 * utils/getFileIcon.jsx (đã ưu tiên customColor) để hai chế độ xem không lệch.
 */
const getFileIcon = (file) => getSharedFileIcon(file, 'w-4 h-4');


/**
 * Hàng danh sách: không còn tô nền theo màu loại tệp — hàng trong suốt, rê
 * chuột sáng lên, chọn thì tô nền (`row-hover` / `row-selected`, index.css). Màu
 * của tệp chỉ còn ở icon/ô icon.
 */
const rowClass = (isSelected, isCut) =>
    `transition-colors group cursor-pointer ${isCut ? 'opacity-50' : ''} ${isSelected ? 'row-selected' : 'row-hover'}`;

/** Ô chọn đầu hàng — chỉ ô này bật/tắt chọn (Shift = chọn dải). */
function SelectCell({ id, name, isSelected, onToggleSelect, onSelectRange }) {
    return (
        <td
            className="py-2 pl-3 pr-1 text-center"
            onClick={(e) => {
                e.stopPropagation();
                if (e.shiftKey) {
                    e.preventDefault();
                    onSelectRange(id);
                } else {
                    onToggleSelect(id);
                }
            }}
            onDoubleClick={(e) => { e.stopPropagation(); e.preventDefault(); }}
        >
            <button
                type="button"
                role="checkbox"
                aria-label={name}
                aria-checked={isSelected}
                className={`flex items-center justify-center transition-colors cursor-pointer ${
                    isSelected ? 'text-[var(--accent)]' : 'text-[var(--ink-subtle)] hover:text-[var(--ink)]'
                }`}
            >
                {isSelected ? <CheckSquare className="w-4 h-4" weight="fill" /> : <Square className="w-4 h-4" />}
            </button>
        </td>
    );
}

/** Cột "Chủ sở hữu": ở tab Được chia sẻ là avatar + tên + quyền của mình (chip xám). */
function OwnerCell({ item, activeTab }) {
    const { t } = useLanguage();
    return (
        <td className="py-2 px-3 text-[var(--ink-muted)] truncate hidden @min-[960px]:table-cell">
            {activeTab === 'shared-with-me' && item.sharedOwner ? (
                <div className="flex items-center gap-2 min-w-0">
                    {item.sharedOwner.avatarUrl ? (
                        <img src={item.sharedOwner.avatarUrl} alt="" draggable={false} className="w-5 h-5 rounded-full object-cover shrink-0" />
                    ) : (
                        <div className="w-5 h-5 rounded-full bg-[var(--avatar)] flex items-center justify-center text-white text-[9px] font-bold shrink-0">
                            {item.sharedOwner.fullName?.charAt(0)?.toUpperCase() || '?'}
                        </div>
                    )}
                    <span className="truncate" title={item.sharedOwner.fullName || item.owner}>{item.sharedOwner.fullName || item.owner}</span>
                    <span className="chip shrink-0 px-1.5 py-px text-[10px]">
                        {item.sharedRole === 'EDITOR' ? t('list.role.editor') : t('list.role.viewer')}
                    </span>
                </div>
            ) : (
                item.owner || t('list.owner.me')
            )}
        </td>
    );
}

/** Nhãn ngày của một hàng (tab Được chia sẻ: ngày được chia sẻ) — dạng gọn + bản đầy đủ cho tooltip. */
function useDateLabel(item, activeTab) {
    const { language } = useLanguage();
    const locale = localeTagOf(language);
    const shared = activeTab === 'shared-with-me' && item.sharedAt;
    const label = shared
        ? formatListDate(item.sharedAtMs, locale) || item.sharedAt
        : formatListDate(item.updatedAtMs, locale) || item.updatedAt;
    return { label, full: shared ? item.sharedAt : item.updatedAt };
}

/** Cột "Sửa đổi" (tab Được chia sẻ: ngày được chia sẻ) — dạng gọn, đầy đủ trong tooltip. */
function DateCell({ item, activeTab }) {
    const { label, full } = useDateLabel(item, activeTab);
    return (
        <td
            className="py-2 px-3 text-[var(--ink-muted)] tabular-nums truncate hidden sm:table-cell"
            title={full}
        >
            {label}
        </td>
    );
}

/**
 * Dòng phụ dưới tên — CHỈ điện thoại (< 640px). Ở đó bảng không đủ chỗ cho cột Kích thước và
 * Sửa đổi (trước đây bảng `min-w-[560px]` bị đẩy ngang, nút ⋮ và hai cột này nằm ngoài mép màn hình
 * mà không có gì báo là còn cuộn được), nên gộp chúng thành một dòng nhỏ: "2,4 MB · 7 thg 12".
 */
function MobileMeta({ item, activeTab, showSize }) {
    const { label } = useDateLabel(item, activeTab);
    const parts = [showSize ? formatBytes(item.size) : null, label].filter(Boolean);
    if (parts.length === 0) return null;
    return (
        <div className="sm:hidden text-[11.5px] leading-tight text-[var(--ink-muted)] tabular-nums truncate mt-0.5">
            {parts.join(' · ')}
        </div>
    );
}

/** Nút ⋮ cuối hàng. */
function MoreCell({ item, onContextMenu }) {
    const { t } = useLanguage();
    return (
        <td className="py-2 px-1 text-center">
            <button
                onClick={(e) => onContextMenu(e, item)}
                title={t('card.fileOptions')}
                className="p-1 rounded-md text-[var(--ink-muted)] hover:bg-[var(--chip-fill)] transition-colors cursor-pointer"
            >
                <MoreVertical weight="bold" className="w-[18px] h-[18px]" />
            </button>
        </td>
    );
}

const FolderTableRow = memo(function FolderTableRow({
    folder,
    isDraggable,
    isSelected,
    isCut,
    activeTab,
    onKeyDown,
    onDoubleClick,
    onContextMenu,
    isSelectionActive,
    onSelectOnly,
    onToggleSelect,
    onSelectRange,
    onToggleStar,
    onOpenLocation,
}) {
    const { t } = useLanguage();
    const gestures = useItemGestures({
        id: folder.id,
        isSelected,
        isSelectionActive,
        onOpen: () => onDoubleClick(folder),
        onContextMenu: (e) => onContextMenu(e, folder),
        onSelectOnly,
        onToggleSelect,
        onSelectRange,
    });
    return (
        <tr
            tabIndex={0}
            draggable={isDraggable}
            data-file-item={folder.id}
            data-file-drop={isDraggable ? 'folder' : undefined}
            data-folder-id={isDraggable ? folder.id : undefined}
            onKeyDown={(e) => onKeyDown(e, folder)}
            {...gestures}
            data-select-item
            aria-selected={isSelected}
            style={getCardColorVars(folder)}
            className={rowClass(isSelected, isCut)}
        >
            <SelectCell id={folder.id} name={folder.name} isSelected={isSelected} onToggleSelect={onToggleSelect} onSelectRange={onSelectRange} />

            {/* Tệp người khác chia sẻ: cột is_starred thuộc chủ sở hữu nên chỉ hiển
                thị trạng thái, không cho bấm (backend chặn non-owner) */}
            <td className="py-2 px-1 text-center">
                <StarButton
                    size="sm"
                    isStarred={folder.isStarred}
                    readOnly={folder.isSharedWithMe}
                    onToggle={() => onToggleStar(folder.id)}
                />
            </td>

            {/* Tên — chip nhãn cùng dòng với tên; dòng "nơi chứa" chỉ có ở kết quả tìm kiếm */}
            <td className="py-2 px-3">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center bg-[var(--fc-surface-l)] dark:bg-[var(--fc-surface-d)] border border-[var(--fc-border-l)] dark:border-[var(--fc-border-d)]">
                        <Folder weight="fill" className="w-4 h-4 text-[var(--fc-icon-l)] dark:text-[var(--fc-icon-d)]" />
                    </div>
                    <div className="min-w-0 flex-1 flex flex-col">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                            <span className="font-semibold truncate max-w-full text-[var(--ink)]" title={folder.name}>
                                {folder.name}
                            </span>
                            {/* Nhãn riêng của người xem (##91) */}
                            <TagChips tags={folder.tags} max={2} className="max-w-full" />
                        </div>
                        <MobileMeta item={folder} activeTab={activeTab} />
                        {/* Kết quả tìm kiếm: thư mục này nằm ở đâu (##90) */}
                        <ItemLocation item={folder} onOpen={onOpenLocation} />
                    </div>
                </div>
            </td>

            <td className="py-2 px-3 text-[var(--ink-subtle)] hidden sm:table-cell">—</td>

            <td className="py-2 px-3 text-[var(--ink-muted)] truncate hidden @min-[810px]:table-cell">
                {t('fileType.folder')}
            </td>

            <OwnerCell item={folder} activeTab={activeTab} />
            <DateCell item={folder} activeTab={activeTab} />
            <MoreCell item={folder} onContextMenu={onContextMenu} />
        </tr>
    );
});

const FileTableRow = memo(function FileTableRow({
    file,
    isDraggable,
    isSelected,
    isCut,
    activeTab,
    onKeyDown,
    onDoubleClick,
    onContextMenu,
    isSelectionActive,
    onSelectOnly,
    onToggleSelect,
    onSelectRange,
    onToggleStar,
    onOpenLocation,
}) {
    const { t } = useLanguage();
    const gestures = useItemGestures({
        id: file.id,
        isSelected,
        isSelectionActive,
        onOpen: () => onDoubleClick(file),
        onContextMenu: (e) => onContextMenu(e, file),
        onSelectOnly,
        onToggleSelect,
        onSelectRange,
    });
    return (
        <tr
            tabIndex={0}
            draggable={isDraggable}
            data-file-item={file.id}
            onKeyDown={(e) => onKeyDown(e, file)}
            {...gestures}
            data-select-item
            aria-selected={isSelected}
            className={rowClass(isSelected, isCut)}
        >
            <SelectCell id={file.id} name={file.name} isSelected={isSelected} onToggleSelect={onToggleSelect} onSelectRange={onSelectRange} />

            {/* Star Column — xem ghi chú ở hàng thư mục */}
            <td className="py-2 px-1 text-center">
                <StarButton
                    size="sm"
                    isStarred={file.isStarred}
                    readOnly={file.isSharedWithMe}
                    onToggle={() => onToggleStar(file.id)}
                />
            </td>

            {/* Tên */}
            <td className="py-2 px-3">
                <div className="flex items-center gap-2.5 min-w-0">
                    {/* Mini thumbnail (ảnh / video / trang đầu PDF), loại còn lại rơi về
                        icon theo đuôi tệp — giống hàng ở Trang chủ. */}
                    <FileThumbnail
                        file={file}
                        className="w-8 h-8 rounded-lg surface-muted"
                        fallback={getFileIcon(file)}
                    />
                    <div className="min-w-0 flex-1 flex flex-col">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                            <span className="font-semibold truncate max-w-full text-[var(--ink)]" title={file.name}>
                                {file.name}
                            </span>
                            {/* Lý do bị gắn cờ do Spam Guard — chỉ tệp trong mục Nội dung rác mới có */}
                            {file.isSpam && (
                                <span
                                    className="shrink-0 text-[var(--ink-muted)]"
                                    title={file.suspiciousReason || t('list.suspicious')}
                                >
                                    <ShieldAlert weight="bold" className="w-3.5 h-3.5" />
                                </span>
                            )}
                            {/* Nhãn riêng của người xem (##91) */}
                            <TagChips tags={file.tags} max={2} className="max-w-full" />
                        </div>
                        <MobileMeta item={file} activeTab={activeTab} showSize />
                        {/* Kết quả tìm kiếm: tệp này nằm ở đâu (##90) */}
                        <ItemLocation item={file} onOpen={onOpenLocation} />
                    </div>
                </div>
            </td>

            <td className="py-2 px-3 text-[var(--ink-muted)] tabular-nums truncate hidden sm:table-cell">
                {formatBytes(file.size)}
            </td>

            {/* Loại — chữ xám thường, không còn badge xanh/hổ phách */}
            <td className="py-2 px-3 text-[var(--ink-muted)] truncate hidden @min-[810px]:table-cell" title={t(getFileTypeKey(file))}>
                {t(getFileTypeKey(file))}
            </td>

            <OwnerCell item={file} activeTab={activeTab} />
            <DateCell item={file} activeTab={activeTab} />
            <MoreCell item={file} onContextMenu={onContextMenu} />
        </tr>
    );
});

// ──────────────────────────────────────────────────────────────────

/**
 * Ô tiêu đề cột bấm được để sắp xếp. `onSort = null` là cột chỉ để đọc (tab "Gần đây").
 */
function SortHeader({ field, label, className = '', onSort, sortField, sortDirection }) {
    const active = onSort && sortField === field;
    const ascending = sortDirection === 'asc';
    return (
        <th
            scope="col"
            aria-sort={active ? (ascending ? 'ascending' : 'descending') : undefined}
            className={`font-medium ${active ? 'text-[var(--ink)]' : ''} ${className}`}
        >
            {onSort ? (
                <button
                    type="button"
                    onClick={() => onSort(field)}
                    className="flex items-center gap-1 w-full py-2.5 px-3 cursor-pointer hover:text-[var(--ink)] focus-visible:-outline-offset-2"
                >
                    {label}
                    {active && (ascending
                        ? <ArrowUp weight="bold" className="w-3 h-3" />
                        : <ArrowDown weight="bold" className="w-3 h-3" />)}
                </button>
            ) : (
                <span className="block py-2 px-3">{label}</span>
            )}
        </th>
    );
}

const EMPTY_LIST = [];

export default function FileListView() {
    const { t } = useLanguage();
    const {
        folders,
        files,
        currentFilteredItems,
        openFolder,
        toggleStar,
        updateColor,
        moveToTrash,
        restoreFromTrash,
        markNotSpam,
        deletePermanently,
        renameItem,
        getDownloadUrl,
        activeTab,
        isLoading,
        isRefreshing,
        currentPage,
        setCurrentPage,
        pageSize,
        totalItems,
        totalPages,
        sortField,
        setSortField,
        sortDirection,
        setSortDirection,
        // Upload / tạo thư mục (right-click vùng nền trống)
        createFolder,
        enqueueUpload,
        currentFolderId,
        currentSharedDriveId,
        uploadEntries,
        isInForeignFolder,
        openItemLocation,
        searchQuery,
        filterType,
        filterDate,
        filterOwner,
    } = useFiles();
    // Rỗng vì đang TÌM / LỌC thì nói "không có kết quả", không phải "chưa có tệp nào ở đây".
    const isQuerying = Boolean(searchQuery?.trim()) || filterType !== 'all' || filterDate !== 'all' || filterOwner !== 'all';

    // Ba nhóm dưới đây đọc từ context riêng thay vì useFiles(): chúng đổi theo
    // từng cú bấm chuột, gộp chung sẽ kéo cả Sidebar và Header render theo.
    const {
        selectedIds,
        selectedCount,
        isSelected,
        toggleSelect,
        selectRange,
        selectAll,
        deselectAll,
        selectOnly,
        hasSelection,
    } = useFileSelection();
    useSelectAllShortcut(folders, files);

    const { clipboard, isPasting, cutItems, copyItems, pasteItems } = useClipboard();

    const { openInfoDrawer, openPreview } = useFilePreview();


    /**
     * Gỡ một tệp khỏi Nội dung rác từ menu chuột phải.
     *
     * Toast nêu rõ tệp về thư mục nào: người dùng vẫn đang đứng ở trang Nội dung rác
     * sau thao tác, dòng vừa biến mất khỏi bảng mà không kèm lời nào thì trông y hệt
     * lỗi cũ ("khôi phục xong không thấy tệp đâu").
     */
    const handleNotSpam = useCallback(async (item) => {
        const res = await markNotSpam(item.id);
        if (res.ok) {
            toast.success(t('file.notSpam.done', {
                name: item.name,
                folder: res.parentName || t('nav.myDrive'),
            }));
        }
    }, [markNotSpam, t]);

    // Context menu state
    const [contextMenu, setContextMenu] = useState({ isOpen: false, x: 0, y: 0, item: null });
    const [isBuildingTree, setIsBuildingTree] = useState(false);

    // Panel AI mount MỘT bản duy nhất ở `AiPanelProvider`: view chỉ nói "mở cho mục này".
    // Nhờ vậy nút "Hỏi AI" trong cửa sổ xem trước — vốn không phải con của view này — gọi
    // được đúng panel đó thay vì phải có bản riêng.
    const { openAi } = useAiPanel();

    // Modals state
    const [renameItemTarget, setRenameItemTarget] = useState(null);
    const [shareItemTarget, setShareItemTarget] = useState(null);
    // Các mục đang mở hộp thoại "Di chuyển tới…" (##90) — null = đóng
    const [moveTargets, setMoveTargets] = useState(null);

    // Hidden inputs cho "Tải tệp lên" / "Tải thư mục lên" từ menu vùng nền trống
    const fileInputRef = useRef(null);
    const folderInputRef = useRef(null);
    const setFolderInputRef = useCallback((el) => {
        folderInputRef.current = el;
        if (el) {
            el.setAttribute('webkitdirectory', '');
            el.setAttribute('directory', '');
        }
    }, []);

    const handleCreateFolderPrompt = useCallback(async () => {
        if (activeTab === 'shared-drives' && !currentSharedDriveId && !currentFolderId) {
            await alertDialog(t('newBtn.needDrive.folder'));
            return;
        }
        const name = await promptDialog({
            message: t('newBtn.prompt.folderName'),
            defaultValue: t('newBtn.defaultFolderName'),
        });
        if (name && name.trim()) {
            createFolder(name.trim());
        }
    }, [activeTab, currentSharedDriveId, currentFolderId, createFolder, t]);

    const handleFileInputChange = useCallback((e) => {
        const selectedFiles = Array.from(e.target.files || []);
        e.target.value = '';
        if (selectedFiles.length === 0) return;
        if (activeTab === 'shared-drives' && !currentSharedDriveId && !currentFolderId) {
            alertDialog(t('newBtn.needDrive.file'));
            return;
        }
        selectedFiles.forEach((file) => enqueueUpload(file));
    }, [activeTab, currentSharedDriveId, currentFolderId, enqueueUpload, t]);

    /**
     * Tải thư mục lên từ menu chuột phải — dùng chung `uploadEntries` của
     * FileContext (xây cây thư mục + đưa từng tệp vào hàng đợi, chỉ chèn thêm
     * card mới thay vì tải lại toàn bộ danh sách).
     */
    const handleFolderInputChange = useCallback(async (e) => {
        const tree = collectInputEntries(e.target.files);
        e.target.value = '';
        if (tree.entries.length === 0) return;

        if (activeTab === 'shared-drives' && !currentSharedDriveId && !currentFolderId) {
            alertDialog(t('newBtn.needDrive.uploadFolder'));
            return;
        }

        setIsBuildingTree(true);
        try {
            await uploadEntries(tree);
        } finally {
            setIsBuildingTree(false);
        }
    }, [activeTab, currentSharedDriveId, currentFolderId, uploadEntries, t]);

    // Thư mục người khác chia sẻ (##78) hoặc Bộ nhớ chung mình chỉ là VIEWER (##79): menu chuột phải
    // không có nhóm tạo mới / Dán — backend không nhận ghi vào đó; nút "Mới" ở thanh bên nói lý do.
    const { driveRoleOf, isDriveReadOnly } = useDriveAccess();
    const createActions = isInForeignFolder || isDriveReadOnly
        ? {}
        : {
              onUploadFile: () => fileInputRef.current?.click(),
              onUploadFolder: () => folderInputRef.current?.click(),
              onCreateFolder: handleCreateFolderPrompt,
          };

    // ── Selection Helpers ──
    const allCurrentCount = (folders?.length || 0) + (files?.length || 0);
    const allSelected = allCurrentCount > 0 && selectedCount >= allCurrentCount;
    const someSelected = selectedCount > 0 && !allSelected;

    const handleSort = useCallback((field) => {
        if (sortField === field) {
            setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortDirection('asc');
        }
    }, [sortField, setSortDirection, setSortField]);

    // "Gần đây" luôn theo thứ tự mở gần nhất (FileContext giữ nguyên thứ tự server ở
    // tab này), nên tiêu đề cột ở đó không bấm được và không có mũi tên: một mũi tên
    // "Tên ↑" trên danh sách không xếp theo tên là nói sai.
    const sortProps = activeTab === 'recent'
        ? { onSort: null }
        : { onSort: handleSort, sortField, sortDirection };

    // Folders and files are already sorted by FileContext
    const sortedFolders = folders || EMPTY_LIST;
    // Hằng dùng chung chứ không `[]` mới mỗi lần render: `sortedFiles` nằm trong deps của
    // `handleItemDoubleClick` (để cửa sổ xem trước có nút ‹ › đi trong đúng danh sách này).
    const sortedFiles = files || EMPTY_LIST;

    const handleItemDoubleClick = useCallback((item) => {
        if (item.type === 'folder' && !item.isTrash && !item.isSpam) {
            openFolder(item);
        } else {
            // Kèm danh sách đang hiện để cửa sổ xem trước có nút ‹ › sang tệp kế bên.
            openPreview(item, sortedFiles);
        }
    }, [openFolder, openPreview, sortedFiles]);

    const handleQuickCopyLink = useCallback(async (item) => {
        // Toast chờ là bắt buộc ở đây, không chỉ để cho đẹp: "sao chép liên kết" tạo một
        // share link ở backend trước khi có gì để chép, mà thao tác chép vào clipboard
        // thì vốn không có phản hồi nhìn thấy được. Không có toast này thì cả giây chờ
        // là hoàn toàn im lặng và người dùng bấm lại lần nữa, tạo thêm một link nữa.
        const toastId = toast.loading(t('list.share.copying'));
        try {
            // Không gửi `role`: link công khai luôn chỉ xem/tải, backend không đọc nó (##79).
            const res = await sharingApi.createShareLink(item.id, {
                isDownloadAllowed: true,
                isPreviewOnly: false,
            });
            const fullShareUrl = `${window.location.origin}/share/${res.shareToken}`;
            await navigator.clipboard.writeText(fullShareUrl);
            toast.success(t('list.share.copied'), { id: toastId });
        } catch (error) {
            console.error('Lỗi khi sao chép nhanh liên kết chia sẻ:', error);
            toast.error(error?.message || t('list.share.copyFailed'), { id: toastId });
        }
    }, [t]);

    const openContextMenu = useCallback((e, item) => {
        e.preventDefault();
        e.stopPropagation();
        setContextMenu({
            isOpen: true,
            x: e.clientX,
            y: e.clientY,
            item
        });
    }, []);

    const openBlankContextMenu = useCallback((e) => {
        e.preventDefault();
        setContextMenu({
            isOpen: true,
            x: e.clientX,
            y: e.clientY,
            item: null
        });
    }, []);

    const closeContextMenu = useCallback(() => {
        setContextMenu({ isOpen: false, x: 0, y: 0, item: null });
    }, []);

    const handleKeyDown = useCallback((e, item) => {
        if (e.ctrlKey && e.altKey && (e.key === 'e' || e.key === 'E')) {
            e.preventDefault();
            setRenameItemTarget(item);
        } else if (e.key === 'Delete') {
            e.preventDefault();
            moveToTrash(item.id);
        }
    }, [moveToTrash]);

    const handleSelectRange = useCallback((id) => {
        selectRange(id, folders, files);
    }, [selectRange, folders, files]);

    // Hàng lướt tới chỗ mới khi sắp xếp/xoá/thêm, hiện dần khi mở thư mục (anime.js/WAAPI).
    const rowsRef = useRef(null);
    useListMotion(rowsRef, [...sortedFolders, ...sortedFiles].map((item) => item.id));

    if (isLoading) {
        return <FileSkeleton count={10} type="table" />;
    }

    if (currentFilteredItems.length === 0) {
        return (
            <div
                onContextMenu={openBlankContextMenu}
                className="flex flex-col items-center justify-center h-full py-20 select-none"
            >
                <div className="surface-muted w-16 h-16 rounded-[20px] flex items-center justify-center mb-3 text-[var(--ink-subtle)]">
                    {isQuerying ? <SearchX className="w-7 h-7" /> : <FolderOpen className="w-7 h-7" />}
                </div>
                <p className="text-sm font-medium text-[var(--ink)]">
                    {isQuerying ? t('list.empty.noResults') : t('list.empty.title')}
                </p>
                {isQuerying && (
                    <p className="text-xs text-[var(--ink-muted)] mt-1 text-center px-4">{t('list.empty.noResultsHint')}</p>
                )}

                <input type="file" ref={fileInputRef} onChange={handleFileInputChange} multiple className="hidden" aria-label={t('newBtn.aria.pickFiles')} />
                <input type="file" ref={setFolderInputRef} onChange={handleFolderInputChange} multiple className="hidden" aria-label={t('newBtn.aria.pickFolder')} />

                <ContextMenu
                    isOpen={contextMenu.isOpen}
                    x={contextMenu.x}
                    y={contextMenu.y}
                    item={contextMenu.item}
                    isTrashTab={activeTab === 'trash'}
                    isSpamTab={activeTab === 'spam'}
                    activeTab={activeTab}
                    onClose={closeContextMenu}
                    {...createActions}
                    isBuildingTree={isBuildingTree}
                    onPaste={(targetParentId) => pasteItems(targetParentId)}
                    canPaste={clipboard.items.length > 0 && !isDriveReadOnly}
                    isPasting={isPasting}
                />
            </div>
        );
    }

    return (
        <div
            onContextMenu={openBlankContextMenu}
            className="w-full flex flex-col min-h-full select-none text-xs sm:text-sm relative"
        >
            <input type="file" ref={fileInputRef} onChange={handleFileInputChange} multiple className="hidden" aria-label={t('newBtn.aria.pickFiles')} />
            <input type="file" ref={setFolderInputRef} onChange={handleFolderInputChange} multiple className="hidden" aria-label={t('newBtn.aria.pickFolder')} />

            {/* Extended Metadata Table View */}
            {/* `isRefreshing` = vẫn đứng nguyên thư mục này, chỉ đang lọc / tìm lại.
                Làm mờ và khoá tương tác thay vì thay bằng skeleton: xoá cả bảng đi
                rồi dựng lại sau mỗi 400ms gõ phím là màn hình nhấp nháy liên tục. */}
            {/* KHÔNG có thẻ bao (viền + bo góc + bóng) và KHÔNG tự cuộn dọc: bảng dài theo
                nội dung và cuộn cùng khung trang. Trước đây khung này `flex-1` trong một cột
                `h-full` nên bảng cuộn TRONG một ô riêng, còn bên dưới luôn chừa 96px trống —
                danh sách dừng cách đáy màn hình một đoạn, và thẻ trắng bao quanh làm rối mắt. */}
            <div
                className={`@container w-full overflow-x-auto sm:border-b transition-opacity duration-150 border-divider ${
                    isRefreshing ? 'opacity-50 pointer-events-none' : ''
                }`}
                aria-busy={isRefreshing}
            >
                {/* Cột tên nhận phần chiều rộng còn lại. Nhãn tự xuống dòng trước khi đẩy nút ⋮ ra ngoài. */}
                <table className="file-table w-full text-left border-collapse table-fixed">
                    <thead>
                        <tr className="border-b text-[13px] font-medium text-[var(--ink-muted)] select-none border-divider">
                            {/* Checkbox Header */}
                            <th className="py-2 pl-3 pr-1 w-8 text-center">
                                <button
                                    type="button"
                                    role="checkbox"
                                    aria-checked={allSelected || (someSelected ? 'mixed' : false)}
                                    aria-label={allSelected ? t('common.deselectAll') : t('common.selectAll')}
                                    onClick={() => allSelected ? deselectAll() : selectAll(folders, files)}
                                    className={`flex items-center justify-center transition-colors cursor-pointer ${
                                        allSelected || someSelected ? 'text-[var(--ink)]' : 'text-[var(--ink-subtle)] hover:text-[var(--ink)]'
                                    }`}
                                    title={allSelected ? t('common.deselectAll') : t('common.selectAll')}
                                >
                                    {allSelected ? (
                                        <CheckSquare className="w-4 h-4" />
                                    ) : someSelected ? (
                                        <Minus className="w-4 h-4" />
                                    ) : (
                                        <Square className="w-4 h-4" />
                                    )}
                                </button>
                            </th>

                            {/* Star Header */}
                            <th className="py-2 px-1 w-8 text-center"></th>

                            {/* Tiêu đề cột bấm để sắp xếp — xem `SortHeader`. */}
                            <SortHeader field="name" label={t('list.col.name')} {...sortProps} />
                            <SortHeader field="size" label={t('list.col.size')} className="hidden sm:table-cell w-32" {...sortProps} />
                            <SortHeader field="type" label={t('list.col.type')} className="hidden @min-[810px]:table-cell w-[164px]" {...sortProps} />
                            <SortHeader field="owner" label={t('list.col.owner')} className="hidden @min-[960px]:table-cell w-[180px]" {...sortProps} />
                            <SortHeader field="updatedAt" label={t('list.col.modified')} className="hidden sm:table-cell w-32" {...sortProps} />

                            {/* Actions Header */}
                            <th className="py-2 px-1 w-10 text-center"></th>
                        </tr>
                    </thead>

                    <tbody ref={rowsRef} className="file-rows divide-y divide-[var(--app-border)] text-sm">
                        {/* Render Folders */}
                        {sortedFolders.map((folder) => (
                            <FolderTableRow
                                key={folder.id}
                                folder={folder}
                                isDraggable={canDragFile(folder, activeTab, driveRoleOf)}
                                isSelected={isSelected(folder.id)}
                                isCut={clipboard.mode === 'cut' && clipboard.items.some((e) => e.id === folder.id)}
                                activeTab={activeTab}
                                onKeyDown={handleKeyDown}
                                onDoubleClick={handleItemDoubleClick}
                                onContextMenu={openContextMenu}
                                isSelectionActive={hasSelection}
                                onSelectOnly={selectOnly}
                                onToggleSelect={toggleSelect}
                                onSelectRange={handleSelectRange}
                                onToggleStar={toggleStar}
                                onOpenLocation={openItemLocation}
                            />
                        ))}

                        {/* Render Files */}
                        {sortedFiles.map((file) => (
                            <FileTableRow
                                key={file.id}
                                file={file}
                                isDraggable={canDragFile(file, activeTab, driveRoleOf)}
                                isSelected={isSelected(file.id)}
                                isCut={clipboard.mode === 'cut' && clipboard.items.some((e) => e.id === file.id)}
                                activeTab={activeTab}
                                onKeyDown={handleKeyDown}
                                onDoubleClick={handleItemDoubleClick}
                                onContextMenu={openContextMenu}
                                isSelectionActive={hasSelection}
                                onSelectOnly={selectOnly}
                                onToggleSelect={toggleSelect}
                                onSelectRange={handleSelectRange}
                                onToggleStar={toggleStar}
                                onOpenLocation={openItemLocation}
                            />
                        ))}
                    </tbody>
                </table>
            </div>

            {/*
              Vùng nền trống bên dưới bảng — right-click vào đây để tải lên / tạo thư mục mới.
              `flex-1` lấp phần còn thừa khi thư mục ít mục; `min-h-12` giữ một dải 48px ở
              cuối khi danh sách dài hơn màn hình, đủ chỗ mở menu vùng trống mà không bắt
              người dùng nhìn một khoảng trống lớn.
            */}
            <div className="flex-1 min-h-12 shrink-0" aria-hidden="true" />

            {/* Pagination Controls */}
            {totalPages > 1 && (
                <div className="flex items-center justify-between pt-4 text-xs text-[var(--ink-muted)]">
                    <div>
                        {tRich(t('list.pagination.showing'), {
                            from: <span className="font-semibold text-[var(--ink)]">{((currentPage - 1) * pageSize) + 1}</span>,
                            to: <span className="font-semibold text-[var(--ink)]">{Math.min(currentPage * pageSize, totalItems)}</span>,
                            total: <span className="font-semibold text-[var(--ink)]">{totalItems}</span>,
                        })}
                    </div>
                    <div className="flex items-center gap-1.5">
                        <button
                            disabled={currentPage === 1}
                            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                            className="surface-muted p-1.5 rounded-full disabled:opacity-40 transition-colors text-[var(--ink)] cursor-pointer disabled:cursor-not-allowed"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <span className="px-2 font-semibold text-[var(--ink)] tabular-nums">
                            {t('list.pagination.page', { page: currentPage, total: totalPages })}
                        </span>
                        <button
                            disabled={currentPage === totalPages}
                            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                            className="surface-muted p-1.5 rounded-full disabled:opacity-40 transition-colors text-[var(--ink)] cursor-pointer disabled:cursor-not-allowed"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}

            {/* Context Menu floating */}
            <ContextMenu
                isOpen={contextMenu.isOpen}
                x={contextMenu.x}
                y={contextMenu.y}
                item={contextMenu.item}
                isTrashTab={activeTab === 'trash'}
                isSpamTab={activeTab === 'spam'}
                activeTab={activeTab}
                onClose={closeContextMenu}
                {...createActions}
                isBuildingTree={isBuildingTree}
                onPreview={(item) => openPreview(item, sortedFiles)}
                onDownload={(item) => downloadSingleItem(item, getDownloadUrl, { t })}
                onRename={(item) => setRenameItemTarget(item)}
                onCut={(targetItem) => {
                    if (selectedIds.has(targetItem.id) && selectedIds.size > 1) {
                        cutItems(Array.from(selectedIds));
                    } else {
                        cutItems([targetItem.id]);
                    }
                }}
                onCopy={(targetItem) => {
                    if (selectedIds.has(targetItem.id) && selectedIds.size > 1) {
                        copyItems(Array.from(selectedIds));
                    } else {
                        copyItems([targetItem.id]);
                    }
                }}
                // Như Cắt: bấm chuột phải lên một mục ĐANG nằm trong tập chọn thì chuyển cả tập.
                onMove={(targetItem) => {
                    const selected = selectedIds.has(targetItem.id) && selectedIds.size > 1
                        ? [...sortedFolders, ...sortedFiles].filter((it) => selectedIds.has(it.id))
                        : [];
                    setMoveTargets(selected.length > 1 ? selected : [targetItem]);
                }}
                onPaste={(targetParentId) => pasteItems(targetParentId)}
                canPaste={clipboard.items.length > 0 && !isDriveReadOnly}
                isPasting={isPasting}
                onShare={(item) => setShareItemTarget(item)}
                onQuickCopyLink={handleQuickCopyLink}
                onGemini={openAi}
                onToggleStar={(item) => toggleStar(item.id)}
                onMoveToTrash={(item) => moveToTrash(item.id)}
                onRestore={(item) => restoreFromTrash(item.id)}
                onNotSpam={(item) => handleNotSpam(item)}
                onDeletePermanently={(item) => deletePermanently(item.id)}
                onShowInfo={(item, tab) => openInfoDrawer(item, tab)}
                onChangeColor={(item, color) => updateColor(item.id, color)}
            />

            {/* Modals */}
            <RenameModal
                isOpen={!!renameItemTarget}
                item={renameItemTarget}
                onClose={() => setRenameItemTarget(null)}
                onRename={(id, newName) => renameItem(id, newName)}
            />

            <ShareModal
                isOpen={!!shareItemTarget}
                item={shareItemTarget}
                onClose={() => setShareItemTarget(null)}
            />

            <MoveModal
                isOpen={!!moveTargets}
                items={moveTargets}
                onClose={() => setMoveTargets(null)}
                onMoved={deselectAll}
            />

        </div>
    );
}
