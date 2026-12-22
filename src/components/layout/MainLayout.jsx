import { lazy, Suspense, useState, useRef, useCallback, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useFiles, useFilePreview, useDriveAccess } from '../../context/FileContext';
import { useLanguage } from '../../context/LanguageContext';
import useGlobalShortcuts from '../../hooks/useGlobalShortcuts';
import useFileDrag from '../../hooks/useFileDrag';
import Sidebar from './SideBar';
import Header from './Header';
import MobileNav from './MobileNav';
import { confirmDialog, promptDialog } from '../../utils/dialog';
import LazyPanel from '../common/LazyPanel';
import ShareModal from '../file-manager/ShareModal';
import RenameModal from '../file-manager/RenameModal';
import TagManagerModal from '../file-manager/TagManagerModal';
import TermsAcceptanceGate from '../security/TermsAcceptanceGate';
import ErrorBoundary, { ErrorFallback } from '../common/ErrorBoundary';
import UploadProgress from '../file-manager/UploadProgress';
import ResumeUploads from '../file-manager/ResumeUploads';
import { pageIn } from '../../utils/motion';

// Xem trước kéo theo bộ đọc PDF, Word và tô cú pháp. Cả hai ngăn chỉ tải khi mở.
const FileInfoDrawer = lazy(() => import('../file-manager/FileInfoDrawer'));
const FilePreviewModal = lazy(() => import('../file-manager/FilePreviewModal'));

// id của ô tìm kiếm trên Header — dùng cho phím tắt Ctrl + Win + K
export const SEARCH_INPUT_ID = 'global-search-input';

function FileDragArea({ ref, pageKey, children }) {
    const dragEvents = useFileDrag(pageKey);
    return <div ref={ref} className="h-full" {...dragEvents}>{children}</div>;
}

export default function MainLayout() {
    const { t } = useLanguage();
    const location = useLocation();
    const {
        renameItem,
        // ── Phục vụ hệ thống phím tắt ──
        activeTab,
        currentFolderId,
        currentSharedDriveId,
        isInForeignFolder,
        folders,
        files,
        getSelectedItems,
        createFolder,
        enqueueUpload,
        toggleStar,
        moveToTrashBulk,
        refreshStorageInfo,
    } = useFiles();

    // Ngăn thông tin và cửa sổ xem trước đi context riêng: mở/đóng chúng không
    // được phép kéo theo một lần render của Sidebar, Header và cả cây danh sách.
    const {
        isInfoDrawerOpen,
        infoDrawerItem,
        infoDrawerTab,
        closeInfoDrawer,
        previewItem,
        previewList,
        previewPanel,
        openPreview,
        showPreviewItem,
        closePreview,
    } = useFilePreview();

    // Liên kết từ thông báo (##91): `?file=<id>` mở xem trước đúng tệp đó khi nó có trong danh
    // sách đang hiện, `&panel=comments` mở sẵn cột nhận xét. Xoá tham số ngay sau khi dùng để F5
    // hay bấm Back không mở lại lần nữa. Tệp chưa có trong danh sách (đang nạp) thì chờ: effect
    // chạy lại khi `files` đổi.
    const navigate = useNavigate();
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const fileId = params.get('file');
        if (!fileId) return;
        const target = files.find((f) => f.id === fileId);
        if (!target) return;
        openPreview(target, files, { panel: params.get('panel') });
        params.delete('file');
        params.delete('panel');
        const rest = params.toString();
        navigate({ pathname: location.pathname, search: rest ? `?${rest}` : '' }, { replace: true });
    }, [location.search, location.pathname, files, openPreview, navigate]);

    // Thanh thu gọn trên máy tính và ngăn kéo trên màn hẹp có trạng thái riêng.
    // Đổi kích thước không mở ngăn kéo ngoài ý muốn hoặc làm mất lựa chọn trên máy tính.
    const [compact, setCompact] = useState(() => window.matchMedia('(width < 64rem)').matches);
    const [collapsed, setCollapsed] = useState(false);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const toggleSidebar = () => compact ? setDrawerOpen((open) => !open) : setCollapsed((prev) => !prev);

    useEffect(() => {
        const media = window.matchMedia('(width < 64rem)');
        const onChange = () => {
            setCompact(media.matches);
            setDrawerOpen(false);
        };
        media.addEventListener('change', onChange);
        return () => media.removeEventListener('change', onChange);
    }, []);

    useEffect(() => {
        if (!drawerOpen) return;
        const onEscape = (event) => {
            if (event.key === 'Escape' && !event.defaultPrevented) setDrawerOpen(false);
        };
        window.addEventListener('keydown', onEscape);
        return () => window.removeEventListener('keydown', onEscape);
    }, [drawerOpen]);

    // Đổi trang: nội dung mới trồi lên và rõ dần (anime.js, utils/motion.js → pageIn).
    const pageRef = useRef(null);
    const lastPathRef = useRef(location.pathname);
    useEffect(() => {
        if (lastPathRef.current === location.pathname) return;
        lastPathRef.current = location.pathname;
        pageIn(pageRef.current);
    }, [location.pathname]);

    const [shareTargetItem, setShareTargetItem] = useState(null);
    const [renameTargetItem, setRenameTargetItem] = useState(null);

    // Input ẩn cho phím tắt "Tải tệp lên" (Ctrl + Win + U)
    const uploadInputRef = useRef(null);

    /**
     * Ở tab "Bộ nhớ dùng chung", phải mở một Shared Drive cụ thể thì mới biết
     * ghi file/thư mục vào đâu — chặn sớm giống NewButton.jsx. Thư mục người khác
     * chia sẻ thì không ghi được (##78) — nói lý do thay vì để backend báo sai.
     */
    const { isDriveReadOnly } = useDriveAccess();
    const blockedBySharedDrive = useCallback(() => {
        if (isInForeignFolder) {
            toast.error(t('newBtn.foreignFolder'), { duration: 6000 });
            return true;
        }
        // VIEWER của Bộ nhớ chung chỉ xem (##79) — nói lý do thay vì để backend trả 403.
        if (isDriveReadOnly) {
            toast.error(t('newBtn.driveViewer'), { duration: 6000 });
            return true;
        }
        if (activeTab === 'shared-drives' && !currentSharedDriveId && !currentFolderId) {
            toast.error(t('shortcutToast.needDrive'));
            return true;
        }
        return false;
    }, [activeTab, currentSharedDriveId, currentFolderId, isInForeignFolder, isDriveReadOnly, t]);

    /** Danh sách mục đang được chọn ở khung nội dung hiện tại */
    const getSelection = useCallback(
        () => getSelectedItems(folders, files),
        [getSelectedItems, folders, files],
    );

    // ── Handlers cho từng phím tắt ──────────────────────────────────────────

    const handleNewFolder = useCallback(async () => {
        if (blockedBySharedDrive()) return;
        const name = await promptDialog({
            message: t('newBtn.prompt.folderName'),
            defaultValue: t('newBtn.defaultFolderName'),
        });
        if (name && name.trim()) {
            createFolder(name.trim());
        }
    }, [blockedBySharedDrive, createFolder, t]);

    const handleUploadFile = useCallback(() => {
        if (blockedBySharedDrive()) return;
        uploadInputRef.current?.click();
    }, [blockedBySharedDrive]);

    const handleUploadInputChange = (e) => {
        const picked = Array.from(e.target.files || []);
        picked.forEach((file) => enqueueUpload(file));
        e.target.value = ''; // cho phép chọn lại đúng tệp đó lần sau
    };

    const handleFocusSearch = useCallback(() => {
        const input = document.getElementById(SEARCH_INPUT_ID);
        if (!input) return;
        input.focus();
        input.select?.(); // gõ đè luôn từ khoá cũ
    }, []);

    const handleRename = useCallback(() => {
        const selected = getSelection();
        if (selected.length === 0) {
            toast(t('shortcutToast.pickForRename'));
            return;
        }
        if (selected.length > 1) {
            toast.error(t('shortcutToast.renameOneOnly'));
            return;
        }
        setRenameTargetItem(selected[0]);
    }, [getSelection, t]);

    const handleToggleStar = useCallback(async () => {
        const selected = getSelection();
        if (selected.length === 0) {
            toast(t('shortcutToast.pickForStar'));
            return;
        }
        // `silent` để toggleStar không bắn một toast cho từng mục; gộp lại một câu
        const results = await Promise.all(
            selected.map((item) => toggleStar(item.id, { silent: true })),
        );
        const done = results.filter((r) => r?.ok);
        const failed = results.length - done.length;
        if (done.length === 1) {
            toast.success(done[0].isStarred === false ? t('file.star.removed') : t('file.star.added'));
        } else if (done.length > 1) {
            toast.success(t('shortcutToast.starBatch', { count: done.length }));
        }
        if (failed > 0) {
            toast.error(t('shortcutToast.starBatchFailed', { count: failed }));
        }
    }, [getSelection, toggleStar, t]);

    const handleMoveToTrash = useCallback(async () => {
        if (activeTab === 'trash') return; // trong thùng rác thì không "xoá" thêm được
        const selected = getSelection();
        if (selected.length === 0) {
            toast(t('shortcutToast.pickForTrash'));
            return;
        }
        const label = selected.length === 1
            ? `"${selected[0].name}"`
            : t('shortcutToast.selectionCount', { count: selected.length });
        if (!(await confirmDialog({ message: t('shortcutToast.confirmTrash', { label }), confirmLabel: t('common.delete') }))) return;

        // MỘT request cho cả tập, không phải N request song song. `Promise.all` trước
        // đây đã bỏ được phần chờ nối tiếp, nhưng vẫn bắt server chạy 4 câu truy vấn cho
        // mỗi mục và mở N kết nối cùng lúc từ một dyno 512MB. Endpoint lô làm đúng việc
        // đó bằng số câu truy vấn không đổi theo số mục.
        //
        // Server trả `failed: [{ id, reason }]` thay vì ném lỗi, nên một tệp hỏng không
        // kéo theo phần còn lại; ghép id → tên để câu thông báo còn đọc được.
        const res = await moveToTrashBulk(selected.map((item) => item.id));
        const failed = [];
        if (!res.ok) {
            const reason = res.error?.message || t('common.unknownError');
            selected.forEach((item) => failed.push({ name: item.name, reason }));
        } else {
            const nameById = new Map(selected.map((item) => [item.id, item.name]));
            (res.failed || []).forEach((f) => {
                failed.push({ name: nameById.get(f.id) || f.id, reason: f.reason || t('common.unknownError') });
            });
        }

        if (failed.length === 0) {
            toast.success(
                selected.length === 1
                    ? t('shortcutToast.trashedOne', { label })
                    : t('shortcutToast.trashedMany', { count: selected.length }),
            );
        } else {
            // Chi tiết ra console, toast chỉ nêu số lượng + một mục làm ví dụ
            console.error(
                `[MainLayout] ${failed.length}/${selected.length} mục thất bại:`,
                failed.map((f) => `${f.name}: ${f.reason}`).join('\n'),
            );
            toast.error(
                failed.length === 1
                    ? t('header.error.delete', { name: failed[0].name, reason: failed[0].reason })
                    : t('header.error.deletePartial', {
                          failed: failed.length,
                          total: selected.length,
                          name: failed[0].name,
                      }),
            );
        }

        // Một lượt làm mới dung lượng cho cả lô, thay vì một lượt mỗi mục
        if (failed.length < selected.length) refreshStorageInfo();
    }, [activeTab, getSelection, moveToTrashBulk, refreshStorageInfo, t]);

    // ── Đăng ký phím tắt toàn cục ───────────────────────────────────────────
    // Tạm tắt khi đang mở modal chặn thao tác để phím không "xuyên" qua lớp phủ
    useGlobalShortcuts(
        {
            onNewFolder: handleNewFolder,
            onUploadFile: handleUploadFile,
            onFocusSearch: handleFocusSearch,
            onRename: handleRename,
            onToggleStar: handleToggleStar,
            onMoveToTrash: handleMoveToTrash,
        },
        { enabled: !drawerOpen && !previewItem && !renameTargetItem && !shareTargetItem },
    );

    return (
        <div className="flex flex-col h-dvh w-full overflow-hidden relative text-[var(--ink)] bg-[var(--app-bg)]">
            {/* Input ẩn phục vụ phím tắt Ctrl + Win + U */}
            <input
                type="file"
                ref={uploadInputRef}
                onChange={handleUploadInputChange}
                multiple
                className="hidden"
                aria-label={t('shortcut.aria.pickFile')}
            />

            {/* Bố cục kiểu Google Drive: thanh đầu trang trải hết chiều ngang (logo, ô tìm kiếm,
                nút), bên dưới là thanh bên + tấm nội dung trắng bo góc nằm trên nền trang. */}
            <div inert={drawerOpen} className="shrink-0">
                <Header
                    isSidebarCollapsed={compact ? !drawerOpen : collapsed}
                    compact={compact}
                    toggleSidebar={toggleSidebar}
                />
            </div>

            <div className="flex-1 flex min-h-0">
                <Sidebar
                    isSidebarCollapsed={!compact && collapsed}
                    drawerOpen={drawerOpen}
                    closeDrawer={() => setDrawerOpen(false)}
                />

                <div inert={drawerOpen} className="flex-1 flex flex-col min-w-0">
                    {/* Các menu và hộp thoại fixed trong trang cần nằm trên cả thanh điều hướng dưới. */}
                    <main className="content-card flex-1 min-h-0 overflow-hidden relative mx-2 sm:mx-3 lg:ml-0 lg:mr-4 mb-2 lg:mb-4 px-3 sm:px-5 lg:px-6 pt-3 sm:pt-4 pb-2 sm:pb-4">
                        <FileDragArea ref={pageRef} pageKey={location.key}>
                            <ErrorBoundary variant="inline" resetKey={location.pathname}>
                                <Outlet />
                            </ErrorBoundary>
                        </FileDragArea>
                    </main>

                    {/* Thanh tab và nút tạo mới — chỉ điện thoại / tablet dọc (< lg), xem MobileNav. */}
                    <MobileNav toggleSidebar={toggleSidebar} />
                </div>
            </div>

            {/* Google Drive Info Drawer Panel */}
            <LazyPanel
                component={FileInfoDrawer}
                isOpen={isInfoDrawerOpen}
                item={infoDrawerItem}
                activeTab={infoDrawerTab}
                onClose={closeInfoDrawer}
                onOpenShare={(item) => setShareTargetItem(item)}
            />

            {/* Shared Modals if opened from Info Drawer */}
            <ShareModal
                isOpen={!!shareTargetItem}
                item={shareTargetItem}
                onClose={() => setShareTargetItem(null)}
            />

            <RenameModal
                isOpen={!!renameTargetItem}
                item={renameTargetItem}
                onClose={() => setRenameTargetItem(null)}
                onRename={(id, newName) => renameItem(id, newName)}
            />

            {/* File Preview Modal */}
            {previewItem && (
                <ErrorBoundary
                    resetKey={previewItem.id}
                    fallback={({ error }) => (
                        <ErrorFallback error={error} variant="overlay" onClose={closePreview} />
                    )}
                >
                    <Suspense fallback={null}>
                        <FilePreviewModal
                            item={previewItem}
                            siblings={previewList}
                            onNavigate={showPreviewItem}
                            onClose={closePreview}
                            initialPanel={previewPanel}
                        />
                    </Suspense>
                </ErrorBoundary>
            )}

            {/* Hộp quản lý nhãn (##91) — một bản, mở từ menu chuột phải, thanh bên hay trang Nhãn */}
            <TagManagerModal />

            {/* Global Upload Progress — floating bottom-right */}
            <UploadProgress />

            {/* Tệp lớn còn tải dở từ phiên trước (F5, đóng tab, mất điện) */}
            <ResumeUploads />

            {/*
              Màn chặn "chưa đồng ý điều khoản". Tự trả về null khi không cần, nên
              đặt thẳng ở đây không thêm điều kiện.

              ĐẶT TRONG MainLayout, tức là chỉ trong khung /app: đây là cổng của
              người ĐÃ đăng nhập. Trang đăng ký có cổng riêng (ô tích + CAPTCHA),
              còn /share/:token là route công khai cho người nhận link — họ không
              có tài khoản nào để mà đồng ý.

              Là phần tử CUỐI trong cây để nó nằm sau mọi lớp khác trong thứ tự
              vẽ; bản thân nó còn đặt z-[200] cao hơn mọi drawer/modal của app.
            */}
            <TermsAcceptanceGate />
        </div>
    );
}
