import { lazy, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useFiles, useFileSelection, useClipboard, useDriveAccess } from '../../context/FileContext';
import { downloadItemsAsZip, triggerDownload } from '../../utils/downloadItems';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useNavigate } from 'react-router-dom';
import SearchFilterModal from './SearchFilterModal';
import LazyPanel from '../common/LazyPanel';
import NotificationBell from './NotificationBell';
import { useAiPanel } from '../../context/AiPanelContext';
import { confirmDialog } from '../../utils/dialog';
import {
    List as Menu,
    SidebarSimple,
    MagnifyingGlass as Search,
    SlidersHorizontal,
    GearSix as Settings,
    Trash as Trash2,
    ArrowCounterClockwise as RotateCcw,
    X,
    CheckSquare,
    DownloadSimple as Download,
    Copy,
    Scissors,
    WarningCircle as AlertCircle,
    ClockCounterClockwise as History,
    Sparkle as Sparkles,
    DotsThreeVertical as MoreVertical,
} from '@phosphor-icons/react';
import FramedAvatar from '../ui/FramedAvatar';
import AnimatedBrand from './AnimatedBrand';
import cloudLogo from '../../assets/icon/cloud-acceleration-svgrepo-com.svg';
import { bounceIcon, tickNumber } from '../../utils/motion';

/** Bấm một nút tròn trên thanh: icon bên trong nảy lò xo như ở thanh bên (anime.js). */
function onIconPress(e) {
    bounceIcon(e.target?.closest?.('button')?.querySelector(':scope > svg') ?? null);
}

const SettingsModal = lazy(() => import('./SettingsModal'));
const AccountModal = lazy(() => import('./AccountModal'));
const ActivityLogDrawer = lazy(() => import('../file-manager/ActivityLogDrawer'));

export default function Header({ toggleSidebar, isSidebarCollapsed, compact }) {
    const { user, isAuthenticated, isLoading, isReconnecting } = useAuth();
    // Còn phiên nhưng chưa nạp được hồ sơ (mất mạng) thì vẫn là "đang tải", không phải "chưa đăng nhập".
    const isAuthLoading = isLoading || isReconnecting;
    const isGuest = !isAuthLoading && !isAuthenticated;
    const { openAi } = useAiPanel();
    const {
        searchQuery,
        setSearchQuery,
        filterType,
        filterDate,
        filterOwner,
        getSelectedItems,
        folders,
        files,
        activeTab,
        moveToTrashBulk,
        restoreFromTrash,
        markNotSpam,
        deletePermanentlyBulk,
        getDownloadUrl,
        refreshStorageInfo
    } = useFiles();

    // Thanh công cụ hàng loạt (hiện ra khi có mục được chọn) đọc từ context
    // riêng: nếu để chung useFiles() thì mỗi lần tích chọn một tệp là cả Header
    // — ô tìm kiếm, avatar, mọi modal treo trên nó — render lại.
    const { selectedIds, selectedCount, deselectAll, selectAll } = useFileSelection();

    const { cutItems, copyItems } = useClipboard();

    // "Đã chọn N mục" nhích nhẹ mỗi lần N đổi (không nhích lúc thanh chọn vừa hiện).
    const selectedCountRef = useRef(null);
    const lastSelectedCountRef = useRef(selectedCount);
    useEffect(() => {
        const prev = lastSelectedCountRef.current;
        lastSelectedCountRef.current = selectedCount;
        if (prev > 0 && selectedCount > 0 && prev !== selectedCount) tickNumber(selectedCountRef.current);
    }, [selectedCount]);

    const { t } = useLanguage();

    const navigate = useNavigate();

    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isAccountOpen, setIsAccountOpen] = useState(false);
    const accountToggleRef = useRef(null);
    const [isActivityLogOpen, setIsActivityLogOpen] = useState(false);
    // Màn hẹp hơn 360px: gom AI và Lịch sử vào menu "⋮" để chừa chỗ gõ tìm kiếm.
    const moreRef = useRef(null);
    const [isMoreOpen, setIsMoreOpen] = useState(false);
    // Nút mở bộ lọc — popover cần biết để cú bấm vào chính nút này không bị tính là
    // "bấm ra ngoài" (đóng) rồi ngay sau đó bị `onClick` mở lại.
    const filterToggleRef = useRef(null);
    const searchInputRef = useRef(null);

    // Dùng chung cho nút trên thanh và mục trong menu "⋮" (màn hẹp hơn 360px).
    // Chặn khách chưa đăng nhập ngay tại chỗ bấm — xem chú thích ở nút bên dưới.
    const handleOpenActivityLog = () => {
        if (!isAuthenticated) {
            toast.error(t('header.activityLog.needLogin'));
            navigate('/login');
            return;
        }
        setIsActivityLogOpen(true);
    };

    const handleOpenSettingsFromAccount = () => {
        setIsAccountOpen(false);
        setIsSettingsOpen(true);
    };
    // Mục "Cài đặt" đã biến mất cùng menu tài khoản: trả tiêu điểm về ảnh đại diện để người dùng
    // bàn phím không rơi về đầu trang.
    const handleCloseSettings = () => {
        setIsSettingsOpen(false);
        accountToggleRef.current?.focus();
    };

    const handleOpenAi = () => {
        if (!isAuthenticated) {
            toast.error(t('header.ai.needLogin'));
            navigate('/login');
            return;
        }
        openAi(null);
    };

    const isTrashTab = activeTab === 'trash';
    const isSpamTab = activeTab === 'spam';

    // Nút hàng loạt chỉ hiện khi MỌI mục đang chọn cho phép — cùng luật với menu chuột phải
    // (ContextMenu.jsx). Trước ##79 Xoá/Cắt luôn hiện ở tab "Được chia sẻ" và trong Bộ nhớ chung
    // chỉ-xem, bấm vào là nhận một toast lỗi cho từng mục; "Xoá vĩnh viễn" mục drive cũng vậy với
    // MEMBER. Vai trò chưa nạp (`null`) ⇒ hiện như cũ, backend vẫn là nơi chặn.
    const { driveRoleOf } = useDriveAccess();
    const selectedItems = selectedCount > 0 ? getSelectedItems(folders, files) : [];
    const isForeign = (it) => it.isSharedWithMe || activeTab === 'shared-with-me';
    const isDriveViewerItem = (it) => Boolean(it.sharedDriveId) && driveRoleOf(it.sharedDriveId) === 'VIEWER';
    const canTrashSelection = selectedItems.every((it) => !isForeign(it) && !isDriveViewerItem(it));
    const canCutSelection = selectedItems.every(
        (it) => (!isForeign(it) || it.sharedRole === 'EDITOR') && !isDriveViewerItem(it),
    );
    const canDeleteForeverSelection = selectedItems.every((it) => {
        const role = it.sharedDriveId ? driveRoleOf(it.sharedDriveId) : null;
        return !it.sharedDriveId || role == null || role === 'ADMIN';
    });
    const allCurrentSelected = (folders?.length + files?.length) > 0 && selectedCount >= (folders?.length + files?.length);

    /**
     * Gộp kết quả một thao tác hàng loạt thành ĐÚNG MỘT toast.
     *
     * Các hàm trong FileContext được gọi ở chế độ `silent` nên không tự thông
     * báo: xóa 10 tệp mà lỗi cả 10 thì trước đây là 10 toast đỏ xếp chồng nhau,
     * còn khi thành công thì tuyệt đối im lặng — người dùng không biết thao tác
     * đã chạy hay chưa.
     *
     * @param {number} total Số mục đã thử xử lý
     * @param {{name: string, reason: string}[]} errors Các mục thất bại, theo thứ tự xử lý
     * @param {string} successKey Khoá i18n cho toast thành công — nhận {count}
     * @param {string} errorKey Khoá i18n khi CHỈ MỘT mục thất bại — nhận {name}, {reason}
     * @param {string} partialKey Khoá i18n khi nhiều mục thất bại — nhận {failed}, {total}, {name}
     */
    const showBatchResult = (total, errors, successKey, errorKey, partialKey) => {
        if (!errors.length) {
            toast.success(t(successKey, { count: total }));
            return;
        }
        // Chi tiết từng mục đẩy ra console cho lúc cần truy vết, toast chỉ nêu
        // số lượng + một mục làm ví dụ (giống pasteItems trong FileContext).
        console.error(
            `[Header] ${errors.length}/${total} mục thất bại:`,
            errors.map((e) => `${e.name}: ${e.reason}`).join('\n'),
        );
        toast.error(
            errors.length === 1
                ? t(errorKey, { name: errors[0].name, reason: errors[0].reason })
                : t(partialKey, { failed: errors.length, total, name: errors[0].name }),
        );
    };

    /**
     * Chạy `run` lần lượt cho từng mục đã chọn rồi báo kết quả một lần.
     *
     * `run` trả về `{ ok, error }` (hợp đồng chung của FileContext ở chế độ
     * silent) và không throw; vẫn bọc try/catch để một lỗi ngoài dự kiến của
     * một mục không chặn những mục còn lại.
     *
     * @returns {number} Số mục xử lý thành công — phía gọi dùng để quyết định
     *          có cần đồng bộ lại danh sách hay không.
     */
    const runBatch = async (items, run, successKey, errorKey, partialKey) => {
        const errors = [];
        for (const item of items) {
            try {
                const res = await run(item);
                if (res && res.ok === false) {
                    errors.push({ name: item.name, reason: res.error?.message || t('common.unknownError') });
                }
            } catch (err) {
                errors.push({ name: item.name, reason: err?.message || t('common.unknownError') });
            }
        }
        deselectAll();
        showBatchResult(items.length, errors, successKey, errorKey, partialKey);
        return items.length - errors.length;
    };

    /**
     * Như `runBatch`, nhưng cho các thao tác đã có endpoint LÔ ở server: một request cho
     * cả tập chọn, thay vì N request nối tiếp.
     *
     * Vì sao đáng tách ra: `runBatch` chờ xong mục này mới gửi mục kế. Mỗi lượt là 4 câu
     * truy vấn đi từ dyno (region `us`) sang Postgres (ap-southeast-1), nên xoá 10 tệp
     * tốn khoảng 9 giây và người dùng nhìn thấy đúng cảnh chúng rụng xuống từng cái một.
     *
     * Server ở đây KHÔNG ném lỗi khi một vài id hỏng — nó trả `failed: [{ id, reason }]`.
     * Ghép lại thành tên để `showBatchResult` nói được "tệp nào", vì id thì người dùng
     * không đọc được.
     */
    const runBulk = async (items, call, successKey, errorKey, partialKey) => {
        const res = await call(items.map((item) => item.id));
        deselectAll();

        // Cả request hỏng (mất mạng, 401, 500): không có `failed` từng mục, nên quy mọi
        // mục về cùng một lý do — đó đúng là điều đã xảy ra với chúng.
        if (!res.ok) {
            const reason = res.error?.message || t('common.unknownError');
            showBatchResult(
                items.length,
                items.map((item) => ({ name: item.name, reason })),
                successKey, errorKey, partialKey,
            );
            return 0;
        }

        const nameById = new Map(items.map((item) => [item.id, item.name]));
        const errors = (res.failed || []).map((f) => ({
            name: nameById.get(f.id) || f.id,
            reason: f.reason || t('common.unknownError'),
        }));
        showBatchResult(items.length, errors, successKey, errorKey, partialKey);
        return items.length - errors.length;
    };

    const handleDeleteSelected = async () => {
        const items = getSelectedItems(folders, files);
        if (!items.length) return;
        if (!(await confirmDialog({ message: t('header.confirm.trash', { count: items.length }), confirmLabel: t('common.delete') }))) return;

        const succeeded = await runBulk(
            items,
            moveToTrashBulk,
            'header.success.delete',
            'header.error.delete',
            'header.error.deletePartial',
        );
        // Một lượt làm mới dung lượng cho cả lô, thay vì một lượt mỗi mục
        if (succeeded > 0) refreshStorageInfo();
    };

    /**
     * Nút "Khôi phục" phục vụ CẢ hai tab, nhưng gọi hai endpoint khác nhau.
     *
     * Tab Nội dung rác phải đi `markNotSpam`: mục ở đó có `is_trash = false` sẵn,
     * nên `restoreFromTrash` chỉ set lại đúng giá trị cũ — backend trả 200, dòng bị
     * xoá khỏi danh sách, và tệp thì không đi đâu cả. Đó là lỗi "khôi phục xong
     * không thấy tệp đâu".
     */
    const handleRestoreSelected = async () => {
        const items = getSelectedItems(folders, files);
        if (!items.length) return;
        const confirmKey = isSpamTab ? 'header.confirm.notSpam' : 'header.confirm.restore';
        if (!(await confirmDialog({ message: t(confirmKey, { count: items.length }), confirmLabel: t('common.restore') }))) return;

        // Nơi tệp quay về, để báo cho người dùng biết — họ đang đứng ở trang Nội dung
        // rác nên không nhìn thấy nó xuất hiện lại trong cây thư mục.
        const destinations = new Set();

        const succeeded = await runBatch(
            items,
            async (item) => {
                if (!isSpamTab) return restoreFromTrash(item.id, { silent: true });
                const res = await markNotSpam(item.id, { silent: true });
                if (res.ok) destinations.add(res.parentName || t('nav.myDrive'));
                return res;
            },
            isSpamTab ? 'header.success.notSpam' : 'header.success.restore',
            'header.error.restore',
            'header.error.restorePartial',
        );

        if (isSpamTab && succeeded > 0 && destinations.size === 1) {
            toast.success(t('header.success.notSpamTo', { folder: [...destinations][0] }));
        }
        if (succeeded > 0) refreshStorageInfo();
    };

    const handlePermanentDeleteSelected = async () => {
        const items = getSelectedItems(folders, files);
        if (!items.length) return;
        if (!(await confirmDialog({
            message: t('header.confirm.deleteForever', { count: items.length }),
            confirmLabel: t('common.deleteForever'),
            danger: true,
        }))) return;

        const succeeded = await runBulk(
            items,
            deletePermanentlyBulk,
            'header.success.deleteForever',
            'header.error.deleteForever',
            'header.error.deleteForeverPartial',
        );
        if (succeeded > 0) refreshStorageInfo();
    };

    const handleDownloadSelected = async () => {
        const items = getSelectedItems(folders, files);
        if (!items.length) return;

        const fileItems = items.filter((i) => i.type !== 'folder');
        const folderItems = items.filter((i) => i.type === 'folder');

        // Có thư mục trong lựa chọn -> gói tất cả (file + toàn bộ cây thư mục con)
        // thành 1 file ZIP duy nhất do backend nén.
        // Nhiều TỆP cũng đi đường này: N lượt click <a> liên tiếp bị Chrome chặn ở
        // lượt thứ hai ("Trang này đang cố tải nhiều tệp"), và với mỗi tệp là một
        // lượt ký presigned URL — một tệp ZIP là một lượt tải, luôn xong.
        if (folderItems.length > 0 || fileItems.length > 1) {
            await downloadItemsAsZip(items, { t });
            return;
        }

        const errors = [];
        let cancelled = 0;
        for (const item of fileItems) {
            try {
                const url = await getDownloadUrl(item.id, {
                    silent: true,
                    name: item.name,
                    sizeBytes: Number(item.sizeBytes ?? item.size ?? 0) || undefined,
                });
                if (!url) {
                    errors.push({ name: item.name, reason: t('header.error.noDownloadUrl') });
                    continue;
                }
                triggerDownload(url, item.name);
                await new Promise((r) => setTimeout(r, 300));
            } catch (err) {
                // Có mã độc: hộp thoại đã nói rõ (và người dùng đã chọn huỷ) — không báo lỗi lần hai.
                if (err?.handled) {
                    cancelled += 1;
                    continue;
                }
                errors.push({ name: item.name, reason: err?.message || t('common.unknownError') });
            }
        }
        if (cancelled === fileItems.length) return;
        showBatchResult(
            fileItems.length,
            errors,
            'header.success.download',
            'header.error.download',
            'header.error.downloadPartial',
        );
    };

    if (selectedCount > 0) {
        return (
            <header className="h-14 sm:h-16 flex items-center shrink-0 px-2 sm:px-4">
            <div onClickCapture={onIconPress} className="selection-bar animate-fade-in flex flex-1 items-center justify-between h-12 rounded-full shadow-[var(--elev-1)] pl-1 pr-2 sm:pr-3 bg-[var(--row-selected)] text-[var(--selected-ink)] gap-1 sm:gap-3">
                {/* Left */}
                <div className="relative flex items-center gap-2 sm:gap-4 min-w-0">
                    <button onClick={deselectAll} className="toolbar-button !text-current" aria-label={t('common.close')} title={t('common.close')}>
                        <X className="w-5 h-5" />
                    </button>
                    <span ref={selectedCountRef} aria-live="polite" className="inline-block font-medium text-sm sm:text-base truncate tabular-nums">{t('header.selected', { count: selectedCount })}</span>

                    <div className="w-px h-6 bg-black/10 dark:bg-white/15 mx-2 hidden sm:block" />

                    <button
                        onClick={() => allCurrentSelected ? deselectAll() : selectAll(folders, files)}
                        className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors text-sm font-medium cursor-pointer"
                    >
                        <CheckSquare className="w-4 h-4" />
                        <span>{allCurrentSelected ? t('common.deselectAll') : t('common.selectAll')}</span>
                    </button>
                </div>

                {/* Right */}
                <div className="selection-actions flex items-center gap-0.5 sm:gap-1 shrink-0">
                    {!isTrashTab && !isSpamTab ? (
                        <>
                            {canTrashSelection && (
                            <button onClick={handleDeleteSelected} className="flex items-center gap-1.5 px-3 py-2 hover:text-[var(--tone-danger)] rounded-lg transition-colors text-sm font-medium cursor-pointer" title={t('common.delete')}>
                                <Trash2 className="w-4 h-4" />
                                <span className="hidden xl:inline">{t('common.delete')}</span>
                            </button>
                            )}
                            {canCutSelection && (
                            <button
                                onClick={() => {
                                    cutItems(Array.from(selectedIds));
                                }}
                                className="flex items-center gap-1.5 px-3 py-2 rounded-lg transition-colors text-sm font-medium cursor-pointer"
                                title={t('header.action.cut')}
                            >
                                <Scissors className="w-4 h-4" />
                                <span className="hidden xl:inline">{t('common.cut')}</span>
                            </button>
                            )}
                            <button
                                onClick={() => {
                                    copyItems(Array.from(selectedIds));
                                }}
                                className="flex items-center gap-1.5 px-3 py-2 rounded-lg transition-colors text-sm font-medium cursor-pointer"
                                title={t('header.action.copy')}
                            >
                                <Copy className="w-4 h-4" />
                                <span className="hidden xl:inline">{t('common.copy')}</span>
                            </button>
                            <button onClick={handleDownloadSelected} className="flex items-center gap-1.5 px-3 py-2 rounded-lg transition-colors text-sm font-medium cursor-pointer" title={t('common.download')}>
                                <Download className="w-4 h-4" />
                                <span className="hidden xl:inline">{t('common.download')}</span>
                            </button>
                        </>
                    ) : (
                        <>
                            <button onClick={handleRestoreSelected} className="flex items-center gap-1.5 px-3 py-2 rounded-lg transition-colors text-sm font-medium cursor-pointer" title={t('common.restore')}>
                                <RotateCcw className="w-4 h-4" />
                                <span className="hidden xl:inline">{t('common.restore')}</span>
                            </button>
                            {canDeleteForeverSelection && (
                            <button onClick={handlePermanentDeleteSelected} className="flex items-center gap-1.5 px-3 py-2 text-[var(--tone-danger)] rounded-full transition-colors text-sm font-medium cursor-pointer" title={t('common.deleteForever')}>
                                <AlertCircle className="w-4 h-4" />
                                <span className="hidden xl:inline">{t('common.deleteForever')}</span>
                            </button>
                            )}
                        </>
                    )}
                </div>
            </div>
            </header>
        );
    }

    return (
        <header onClickCapture={onIconPress} className="relative h-14 sm:h-16 flex items-center gap-1 sm:gap-2 shrink-0 px-2 sm:px-4">
            {/* Khối trái rộng bằng thanh bên trên máy tính để ô tìm kiếm thẳng hàng với tấm nội dung
                — như Google Drive. */}
            <div className={`flex items-center gap-1 shrink-0 ${!compact && !isSidebarCollapsed ? 'lg:w-[232px]' : ''}`}>
            <button
                type="button"
                onClick={toggleSidebar}
                aria-controls="drive-sidebar"
                aria-expanded={!isSidebarCollapsed}
                aria-label={isSidebarCollapsed ? t('header.sidebar.expand') : t('header.sidebar.collapse')}
                title={isSidebarCollapsed ? t('header.sidebar.expand') : t('header.sidebar.collapse')}
                className="toolbar-button -ml-1 sm:-ml-2"
            >
                <SidebarSimple className="hidden lg:block w-[22px] h-[22px]" />
                <Menu className="lg:hidden w-[22px] h-[22px]" />
            </button>

            <AnimatedBrand logoSrc={cloudLogo} onClick={() => navigate('/app/home')} title={t('header.logo.title')} />
            </div>

            <div className="flex-1 min-w-0 max-w-[720px] relative">
                <div className="search-pill flex items-center h-11 sm:h-12 pl-2 sm:pl-1.5 pr-1.5 sm:pr-2">
                    <span className="hidden sm:inline-flex toolbar-button pointer-events-none mr-1">
                        <Search className="w-5 h-5" />
                    </span>
                    <input
                        id="global-search-input"
                        ref={searchInputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        // Esc xoá từ khoá đang gõ (##90) — như ô tìm kiếm của Google Drive.
                        onKeyDown={(e) => {
                            if (e.key === 'Escape' && searchQuery) {
                                e.preventDefault();
                                setSearchQuery('');
                            }
                        }}
                        placeholder={t(compact ? 'header.search.short' : 'header.search.placeholder')}
                        aria-label={t('header.search.placeholder')}
                        // 16px trên điện thoại: Safari iOS tự phóng to cả trang khi chạm vào
                        // ô nhập có chữ nhỏ hơn 16px, và không tự thu lại sau đó.
                        className="w-full min-w-0 bg-transparent border-none outline-none text-base sm:text-sm font-medium text-[var(--ink)] placeholder:text-[var(--ink-subtle)] text-ellipsis"
                    />

                    {/* Nút ✕ xoá từ khoá (##90): trước đây muốn bỏ tìm kiếm phải tự xoá từng chữ. */}
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => {
                                setSearchQuery('');
                                searchInputRef.current?.focus();
                            }}
                            title={t('header.search.clear')}
                            aria-label={t('header.search.clear')}
                            className="p-1 rounded-full text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-100 transition-colors ml-1 shrink-0 cursor-pointer"
                        >
                            <X className="w-4 h-4" weight="bold" />
                        </button>
                    )}

                    <button
                        ref={filterToggleRef}
                        onClick={() => setIsFilterOpen(!isFilterOpen)}
                        title={t('header.search.filter')}
                        aria-label={t('header.search.filter')}
                        aria-expanded={isFilterOpen}
                        className={`toolbar-button ml-1 ${isFilterOpen ? 'control-selected !text-[var(--ink)]' : ''}`}
                    >
                        <SlidersHorizontal className="w-5 h-5" />
                        {(filterType !== 'all' || filterDate !== 'all' || filterOwner !== 'all') && (
                            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                        )}
                    </button>
                </div>

                {/* Popover Bộ Lọc Tìm Kiếm */}
                <SearchFilterModal
                    isOpen={isFilterOpen}
                    onClose={() => setIsFilterOpen(false)}
                    toggleRef={filterToggleRef}
                />
            </div>

            <div className="flex items-center gap-0 sm:gap-1 shrink-0 relative ml-auto">
                {/* Nút Lịch sử hoạt động
                  *
                  * Khách chưa đăng nhập KHÔNG được mở drawer: lịch sử hoạt động là dữ
                  * liệu riêng của một tài khoản. Trước đây nút này bấm được ở mọi trạng
                  * thái — phiên vừa hết hạn là drawer vẫn mở ra, gọi API rồi mới bị 401
                  * và bị interceptor đá về /login, tức người dùng thấy panel lịch sử
                  * bật lên rồi trang mới nhảy đi. Nay chặn ngay tại chỗ bấm.
                  */}
                <button
                    onClick={handleOpenActivityLog}
                    disabled={isAuthLoading}
                    title={isAuthenticated ? t('header.activityLog') : t('header.activityLog.needLogin')}
                    // Khách trên điện thoại: nút này chỉ dẫn tới trang đăng nhập, nhường chỗ cho ô tìm kiếm.
                    className={`toolbar-button hidden ${isGuest ? 'sm:inline-flex' : 'min-[360px]:inline-flex'} disabled:opacity-40 disabled:cursor-not-allowed`}
                >
                    <History className="w-5 h-5" />
                </button>

                <button
                    type="button"
                    onClick={handleOpenAi}
                    disabled={isAuthLoading}
                    title={isAuthenticated ? t('header.ai') : t('header.ai.needLogin')}
                    aria-label={isAuthenticated ? t('header.ai') : t('header.ai.needLogin')}
                    className="toolbar-button hidden min-[360px]:inline-flex disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    <Sparkles className="w-5 h-5 text-[var(--hue-purple)]" />
                </button>

                {/* Chuông thông báo (##91) — chỉ khi đã đăng nhập: thông báo là dữ liệu riêng của
                    một tài khoản, và chuông tự hỏi máy chủ định kỳ. Hiện ở MỌI cỡ màn hình — một
                    lời mời chia sẻ mà phải mở menu "⋮" mới thấy thì coi như không có. */}
                {isAuthenticated && <NotificationBell />}

                {/* Cài đặt (gồm Sáng/Tối, ngôn ngữ) nằm trong menu ảnh đại diện. Khách chưa đăng nhập
                    không có menu đó nên giữ một nút ở đây — không thì họ hết đường đổi hai thứ này. */}
                {isGuest && (
                    <button
                        type="button"
                        onClick={() => setIsSettingsOpen(true)}
                        title={t('header.settings')}
                        aria-label={t('header.settings')}
                        className="toolbar-button hidden min-[360px]:inline-flex"
                    >
                        <Settings className="w-5 h-5" />
                    </button>
                )}

                <div
                    className="relative min-[360px]:hidden"
                    onKeyDown={(event) => {
                        if (event.key === 'Escape' && isMoreOpen) {
                            event.preventDefault();
                            setIsMoreOpen(false);
                            moreRef.current?.focus();
                        }
                    }}
                    onBlur={(event) => {
                        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
                            setIsMoreOpen(false);
                        }
                    }}
                >
                    <button
                        type="button"
                        ref={moreRef}
                        onClick={() => setIsMoreOpen((open) => !open)}
                        title={t('header.more')}
                        aria-label={t('header.more')}
                        aria-expanded={isMoreOpen}
                        className="toolbar-button"
                    >
                        <MoreVertical className="w-5 h-5" />
                    </button>
                    {isMoreOpen && (
                        <>
                            <div className="fixed inset-0 z-40" onClick={() => setIsMoreOpen(false)} />
                            <div className="absolute right-0 top-full mt-2 w-56 max-h-[calc(100dvh-5rem)] overflow-y-auto z-50 p-1.5 popup-surface rounded-2xl animate-fade-in">
                                {[
                                    { label: t('header.ai'), icon: <Sparkles size={20} />, action: handleOpenAi, disabled: isAuthLoading },
                                    { label: t('header.activityLog'), icon: <History size={20} />, action: handleOpenActivityLog, disabled: isAuthLoading },
                                    ...(isGuest ? [{ label: t('header.settings'), icon: <Settings size={20} />, action: () => setIsSettingsOpen(true) }] : []),
                                ].map(({ label, icon, action, disabled }) => (
                                    <button
                                        key={label}
                                        type="button"
                                        onClick={() => {
                                            setIsMoreOpen(false);
                                            action();
                                        }}
                                        disabled={disabled}
                                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium row-hover text-left cursor-pointer disabled:opacity-40"
                                    >
                                        {icon}
                                        <span>{label}</span>
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </div>

                {/* Nút Thông tin tài khoản — 3 trạng thái: loading / chưa login / đã login */}
                <div className="relative flex items-center sm:ml-2">
                    {isAuthLoading ? (
                        /* Skeleton khi đang kiểm tra auth */
                        <div className="w-9 h-9 rounded-full skel ml-1" />
                    ) : !isAuthenticated ? (
                        /* Chưa đăng nhập → hiện nút Đăng nhập */
                        <button
                            onClick={() => navigate('/login')}
                            data-ripple=""
                            className="relative ml-1 h-10 px-4 sm:px-6 rounded-full btn-accent text-[13px] sm:text-sm font-medium transition cursor-pointer whitespace-nowrap"
                        >
                            {t('common.login')}
                        </button>
                    ) : (
                        /* Đã đăng nhập → hiện avatar */
                        <>
                            <button
                                ref={accountToggleRef}
                                onClick={() => setIsAccountOpen(!isAccountOpen)}
                                title={t('header.account')}
                                aria-label={t('header.account')}
                                aria-expanded={isAccountOpen}
                                className="relative inline-flex w-10 h-10 sm:w-12 sm:h-12 items-center justify-center rounded-full ml-1 mr-0.5 cursor-pointer hover:bg-[var(--nav-hover)] transition-colors"
                            >
                                {/* Ảnh không có khung dùng đường viền cùng màu với các nút trên thanh công cụ. */}
                                <FramedAvatar
                                    src={user?.avatarUrl}
                                    name={user?.fullName || user?.email}
                                    frame={user?.avatarFrame}
                                    size={36}
                                    sizeClass="text-[36px] sm:text-[40px]"
                                    className={user?.avatarFrame ? '' : 'ring-1 ring-[var(--control-border)]'}
                                />
                            </button>

                            {/* Popover Thông Tin Tài Khoản */}
                            <LazyPanel
                                component={AccountModal}
                                toggleRef={accountToggleRef}
                                isOpen={isAccountOpen}
                                onClose={() => setIsAccountOpen(false)}
                                onOpenSettings={handleOpenSettingsFromAccount}
                            />
                        </>
                    )}
                </div>
            </div>

            {/* Modal Cài Đặt */}
            <LazyPanel
                component={SettingsModal}
                isOpen={isSettingsOpen}
                onClose={handleCloseSettings}
            />

            {/* Drawer Lịch sử hoạt động — chỉ dựng khi còn phiên. Nếu phiên bị thu hồi
                từ thiết bị khác trong lúc drawer đang mở thì `isAuthenticated` đổi về
                false và drawer đóng lại ngay, không giữ lại danh sách đã tải trên màn hình. */}
            <LazyPanel
                component={ActivityLogDrawer}
                isOpen={isActivityLogOpen && isAuthenticated}
                onClose={() => setIsActivityLogOpen(false)}
                fileId={null}
                fileName={null}
            />
        </header>
    );
}
