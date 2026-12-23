import { lazy, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useFiles } from '../../context/FileContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useNavigate } from 'react-router-dom';
import SearchFilterModal from './SearchFilterModal';
import LazyPanel from '../common/LazyPanel';
import NotificationBell from './NotificationBell';
import { useAiPanel } from '../../context/AiPanelContext';
import {
    List as Menu,
    SidebarSimple,
    MagnifyingGlass as Search,
    SlidersHorizontal,
    GearSix as Settings,
    X,
    ClockCounterClockwise as History,
    DotsThreeVertical as MoreVertical,
} from '@phosphor-icons/react';
import AiSpark from '../ui/AiSpark';
import AvatarButton from './AvatarButton';
import AnimatedBrand from './AnimatedBrand';
import cloudLogo from '../../assets/icon/cloud-acceleration-svgrepo-com.svg';
import { preloadable } from '../../utils/preloadable';
import { bounceIcon, sparkBurst, sparkHover } from '../../utils/motion';

/** Bấm một nút tròn trên thanh: icon bên trong nảy lò xo như ở thanh bên (anime.js). */
function onIconPress(e) {
    bounceIcon(e.target?.closest?.('button')?.querySelector(':scope > svg') ?? null);
}

const { Component: SettingsModal, preload: preloadSettings } = preloadable(() => import('./SettingsModal'));
const { Component: AccountModal, preload: preloadAccount } = preloadable(() => import('./AccountModal'));
/** Con trỏ / ngón tay vừa chạm tới ảnh đại diện: tải trước để menu nở ra ngay khi bấm. */
const preloadAccountMenu = () => {
    preloadAccount();
    preloadSettings();
};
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
    } = useFiles();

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
                    onClick={(e) => {
                        sparkBurst(e.currentTarget.querySelector('[data-ai-spark]'));
                        handleOpenAi();
                    }}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && sparkHover(e.currentTarget.querySelector('[data-ai-spark]'))}
                    disabled={isAuthLoading}
                    title={isAuthenticated ? t('header.ai') : t('header.ai.needLogin')}
                    aria-label={isAuthenticated ? t('header.ai') : t('header.ai.needLogin')}
                    className="toolbar-button hidden min-[360px]:inline-flex disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    {/* Bọc span: `onIconPress` chỉ nảy svg là con TRỰC TIẾP của nút, icon này có hoạt ảnh riêng. */}
                    <span className="inline-flex"><AiSpark className="w-[22px] h-[22px] text-[var(--hue-purple)]" /></span>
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
                                    { label: t('header.ai'), icon: <AiSpark className="w-5 h-5" />, action: handleOpenAi, disabled: isAuthLoading },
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
                            <AvatarButton
                                ref={accountToggleRef}
                                user={user}
                                isOpen={isAccountOpen}
                                onClick={() => setIsAccountOpen(!isAccountOpen)}
                                onIntent={preloadAccountMenu}
                                label={t('header.account')}
                            />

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
