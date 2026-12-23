import { lazy, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFiles } from '../../context/FileContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTags } from '../../context/TagsContext';
import { DEFAULT_TAG_COLOR } from '../../constants/tags';
import NewButton from './NewButton';
import LazyPanel from '../common/LazyPanel';
import { formatBytes } from '../../utils/formatFileSize';
import { getStorageStatus } from '../../utils/storageStatus';
import { staggerIn } from '../../utils/motion';
import { playIcon } from '../../utils/iconMotion';
import {
  House,
  HardDrives,
  FolderSimpleUser,
  UsersThree,
  ClockCounterClockwise,
  Star,
  ShieldWarning,
  Trash,
  Archive,
  CreditCard,
  Cloud,
  Tag,
  SlidersHorizontal,
  X,
} from '@phosphor-icons/react';

const QuickCleanupModal = lazy(() => import('../modals/QuickCleanupModal'));

const NAV_ICON_SIZE = 20;

/** Thanh bên hiện chừng này nhãn đầu (theo tên) — còn lại xem/sửa trong hộp quản lý. */
const SIDEBAR_TAG_LIMIT = 8;

function NavItem({ id, label, icon: Icon, fx, badge, isActive, isCollapsed, onSelect }) {
  const iconRef = useRef(null);
  return (
    <button
      type="button"
      onClick={() => {
        // Icon diễn hiệu ứng riêng của nó — phản hồi ngay cả khi trang mới còn đang tải.
        playIcon(iconRef.current?.querySelector('svg'), fx);
        onSelect(id);
      }}
      title={isCollapsed ? label : undefined}
      aria-label={label}
      aria-current={isActive ? 'page' : undefined}
      className="nav-item"
    >
      <span ref={iconRef} data-nav-icon="" className="shrink-0 inline-flex items-center justify-center">
        <Icon size={NAV_ICON_SIZE} weight={isActive ? 'fill' : 'regular'} />
      </span>
      {!isCollapsed && <span className="truncate flex-1">{label}</span>}
      {badge > 0 && (isCollapsed ? (
        <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[var(--hue-red)]" />
      ) : (
        <span className="text-xs tabular-nums">{badge}</span>
      ))}
    </button>
  );
}

export default function Sidebar({ isSidebarCollapsed, drawerOpen, closeDrawer }) {
  const { activeTab, setActiveTab, storageInfo, items, currentTagId } = useFiles();
  // Nhãn riêng của người dùng (##91) — `null` khi ngoài TagsProvider.
  const tagsCtx = useTags();
  const navigate = useNavigate();
  const tags = tagsCtx?.tags ?? [];
  const [isCleanupOpen, setIsCleanupOpen] = useState(false);
  const closeRef = useRef(null);
  const asideRef = useRef(null);

  // Lần đầu dựng thanh bên (và mỗi lần mở ngăn kéo trên màn hẹp): icon bật ra lần lượt từ trên
  // xuống (anime.js). Không lặp lại khi đổi trang.
  useEffect(() => {
    if (asideRef.current?.offsetParent === null) return;
    staggerIn(asideRef.current?.querySelectorAll('[data-nav-icon]'));
  }, [drawerOpen]);

  useEffect(() => {
    if (!drawerOpen) return;
    const previous = document.activeElement;
    closeRef.current?.focus();
    return () => previous?.focus();
  }, [drawerOpen]);

  const { t } = useLanguage();

  // Counts for badges
  const spamCount = items.filter((i) => i.isSpam && !i.isTrash).length;
  const trashCount = items.filter((i) => i.isTrash).length;

  // Đầy / vượt hạn mức tính từ BYTE (##87): `percentage` của backend bị kẹp ở 100 nên người hết
  // gói, đang dùng 600% hạn mức Miễn phí, trước đây chỉ đọc được "Gần đầy!".
  const storageStatus = getStorageStatus(storageInfo.usedBytes, storageInfo.limitBytes);

  const getProgressBarColor = (level) => {
    if (level === 'over' || level === 'full') return 'bg-[var(--tone-danger)]';
    if (level === 'almostFull' || level === 'warning') return 'bg-[var(--tone-warn)]';
    return 'bg-[var(--accent)]';
  };

  const storageBadge = {
    over: { labelKey: 'sidebar.storage.full', tone: 'text-[var(--tone-danger)] bg-[var(--tone-danger-soft)]' },
    full: { labelKey: 'sidebar.storage.full', tone: 'text-[var(--tone-danger)] bg-[var(--tone-danger-soft)]' },
    almostFull: { labelKey: 'sidebar.storage.almostFull', tone: 'text-[var(--tone-warn)] bg-[var(--tone-warn-soft)]' },
    warning: { labelKey: 'sidebar.storage.warning', tone: 'text-[var(--tone-warn)] bg-[var(--tone-warn-soft)]' },
  }[storageStatus.level];

  const selectTab = (id) => {
    closeDrawer();
    setActiveTab(id);
  };
  const manageTags = () => {
    closeDrawer();
    tagsCtx.openManager();
  };
  const navProps = (id) => ({ id, isActive: activeTab === id, isCollapsed: isSidebarCollapsed, onSelect: selectTab });

  return (
    <>
      {drawerOpen && <div className="fixed inset-0 modal-overlay z-40 lg:hidden" onClick={closeDrawer} />}
      <aside
        ref={asideRef}
        id="drive-sidebar"
        aria-label={t('mobileNav.aria')}
        className={`fixed inset-y-0 left-0 z-50 lg:static lg:z-auto lg:flex flex-col shrink-0 lg:bg-transparent select-none
          max-lg:rounded-r-3xl max-lg:shadow-[var(--popup-shadow)] max-lg:bg-[var(--app-surface)]
          ${drawerOpen ? 'flex is-drawer' : 'hidden'}
          ${isSidebarCollapsed ? 'w-[72px] is-collapsed' : 'w-72 max-w-[calc(100vw-2rem)] lg:w-64'}
        `}
      >
        <div className={`flex items-center shrink-0 gap-2 pt-2 pb-3 max-lg:pt-4 ${isSidebarCollapsed ? 'justify-center px-2' : 'pl-2 pr-4 max-lg:pl-4'}`}>
          <NewButton isCollapsed={isSidebarCollapsed} />
          <button
            type="button"
            ref={closeRef}
            onClick={closeDrawer}
            aria-label={t('common.close')}
            className="toolbar-button lg:hidden ml-auto"
          >
            <X size={20} />
          </button>
        </div>

        <nav className={`flex-1 overflow-y-auto overscroll-contain py-1 space-y-0.5 ${isSidebarCollapsed ? 'px-2' : 'pl-2 pr-4 max-lg:pl-3 max-lg:pr-3'}`}>
          <NavItem {...navProps('home')} label={t('nav.home')} icon={House} fx="home" />
          <NavItem {...navProps('my-drive')} label={t('nav.myDrive')} icon={HardDrives} fx="drives" />
          <NavItem {...navProps('shared-drives')} label={t('nav.sharedDrives')} icon={FolderSimpleUser} fx="folderUser" />
          <NavItem {...navProps('shared-with-me')} label={t('nav.sharedWithMe')} icon={UsersThree} fx="people" />
          <NavItem {...navProps('recent')} label={t('nav.recent')} icon={ClockCounterClockwise} fx="rewind" />
          <NavItem {...navProps('starred')} label={t('nav.starred')} icon={Star} fx="star" />

          {/* NHÃN (##91) — mỗi nhãn mở trang "Nhãn" của nó: mọi mục gắn nhãn đó, ở bất cứ đâu. */}
          {tagsCtx && (
            <div className="mt-3 short:mt-2">
              {!isSidebarCollapsed && (
                <div className="flex items-center justify-between pl-4 pr-1 pb-1 text-[13px] font-medium text-[var(--ink-muted)]">
                  <span title={t('tags.page.about')}>{t('tags.sidebar.title')}</span>
                  <button
                    type="button"
                    onClick={manageTags}
                    title={t('tags.menu.manage')}
                    aria-label={t('tags.menu.manage')}
                    className="p-1 rounded-full normal-case text-[var(--ink-subtle)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    <SlidersHorizontal size={15} weight="bold" />
                  </button>
                </div>
              )}
              {tags.length === 0 ? (
                <button
                  type="button"
                  onClick={manageTags}
                  title={t('tags.sidebar.create')}
                  aria-label={t('tags.sidebar.create')}
                  className="nav-item"
                >
                  <span data-nav-icon="" className="shrink-0 inline-flex"><Tag size={NAV_ICON_SIZE} weight="duotone" /></span>
                  {!isSidebarCollapsed && <span className="truncate">{t('tags.sidebar.create')}</span>}
                </button>
              ) : (
                tags.slice(0, SIDEBAR_TAG_LIMIT).map((tag) => {
                  const active = activeTab === 'tags' && currentTagId === tag.id;
                  const color = tag.colorHex || DEFAULT_TAG_COLOR;
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={(e) => {
                        playIcon(e.currentTarget.querySelector('[data-nav-icon] > *'), 'jelly');
                        closeDrawer();
                        navigate(`/app/tags/${tag.id}`);
                      }}
                      title={tag.name}
                      aria-label={tag.name}
                      aria-current={active ? 'page' : undefined}
                      className="nav-item"
                    >
                      {/* Màu của nhãn là một chấm tròn trong ô icon (như thẻ màu ở Finder) thay cho
                          cả một icon thẻ treo tô màu — bốn năm nhãn là bốn năm mảng màu trên thanh bên. */}
                      <span data-nav-icon="" className="w-5 h-5 shrink-0 flex items-center justify-center">
                        <span
                          className={`rounded-full ${active ? 'w-3 h-3' : 'w-2.5 h-2.5'}`}
                          style={{ backgroundColor: color }}
                        />
                      </span>
                      {!isSidebarCollapsed && <span className="truncate flex-1">{tag.name}</span>}
                      {!isSidebarCollapsed && tag.fileCount > 0 && (
                        <span className="text-xs font-medium tabular-nums text-[var(--ink-subtle)]">{tag.fileCount}</span>
                      )}
                    </button>
                  );
                })
              )}
              {!isSidebarCollapsed && tags.length > SIDEBAR_TAG_LIMIT && (
                <button
                  type="button"
                  onClick={manageTags}
                  className="w-full pl-11 pr-4 py-1.5 text-left text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] hover:underline cursor-pointer"
                >
                  {t('tags.sidebar.more', { count: tags.length - SIDEBAR_TAG_LIMIT })}
                </button>
              )}
            </div>
          )}

          <div className="my-2 short:my-1.5 mx-4 border-t border-divider" />
          <NavItem {...navProps('backups')} label={t('nav.backups')} icon={Archive} fx="archive" />
          <NavItem {...navProps('spam')} label={t('nav.spam')} icon={ShieldWarning} fx="shield" badge={spamCount} />
          <NavItem {...navProps('trash')} label={t('nav.trash')} icon={Trash} fx="trash" badge={trashCount} />
          <NavItem {...navProps('billing')} label={t('nav.billing')} icon={CreditCard} fx="flip" />
        </nav>

        <div className={`shrink-0 py-3 short:py-2 max-h-[42dvh] overflow-y-auto ${isSidebarCollapsed ? 'px-2' : 'pl-4 pr-6'}`}>
          {isSidebarCollapsed ? (
            <button
              type="button"
              onClick={() => selectTab('billing')}
              className="w-full flex flex-col items-center justify-center cursor-pointer p-1 rounded-2xl hover:bg-[var(--nav-hover)]"
              title={t('sidebar.storage.tooltip', {
                used: storageInfo.usedGB,
                total: storageInfo.totalGB,
                percent: storageStatus.percent,
              })}
            >
              <Cloud
                size={NAV_ICON_SIZE}
                weight="duotone"
                className={`mb-1 ${
                  storageStatus.isFull ? 'text-[var(--tone-danger)]' : 'text-[var(--ink)]'
                }`}
              />
              <span
                className={`text-[10px] font-bold tabular-nums ${
                  storageStatus.isFull ? 'text-[var(--tone-danger)]' : 'text-[var(--ink-muted)]'
                }`}
              >
                {storageStatus.percent}%
              </span>
            </button>
          ) : (
            <div className="py-1">
              <div className="flex items-center justify-between mb-2 text-sm font-medium text-[var(--ink)]">
                <div className="flex items-center gap-3">
                  <Cloud size={20} className="text-[var(--ink-muted)]" />
                  <span>{t('sidebar.storage.title')}</span>
                </div>
                {/* Nhãn cảnh báo theo mức: "Đã đầy!" khi dùng ≥ hạn mức (kể cả vượt xa sau khi
                    gói hết hạn) — trước ##87 mọi mức ≥ 90% đều là "Gần đầy!". */}
                {storageBadge ? (
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${storageBadge.tone}`}>
                    {t(storageBadge.labelKey)}
                  </span>
                ) : (
                  <span className="tabular-nums text-xs">{storageStatus.percent}%</span>
                )}
              </div>

              {/* Dynamic Color Progress Bar */}
              <div className="w-full bg-[var(--app-border)] rounded-full h-1 mb-2 overflow-hidden">
                <div
                  className={`${getProgressBarColor(storageStatus.level)} h-full rounded-full transition-[width] duration-700 ease-out`}
                  style={{ width: `${storageStatus.barPercent}%` }}
                />
              </div>

              <div className="text-xs text-[var(--ink-muted)] mb-3 short:mb-2">
                {t('sidebar.storage.usedLabel')}{' '}
                <span
                  className={`font-semibold ${
                    storageStatus.isFull ? 'text-[var(--tone-danger)]' : 'text-[var(--ink)]'
                  }`}
                >
                  {storageInfo.usedFormatted || `${storageInfo.usedGB} GB`}
                </span>{' '}
                {t('sidebar.storage.ofTotal', { total: storageInfo.totalGB })}
                {/* Đầy thì nói luôn hậu quả: tải lên bị chặn tới khi dọn bớt hoặc mua thêm. */}
                {storageStatus.isFull && (
                  <p className="mt-1 text-[11px] font-semibold leading-snug text-[var(--tone-danger)]">
                    {storageStatus.level === 'over'
                      ? t('sidebar.storage.overBy', { size: formatBytes(storageStatus.overBytes) })
                      : t('sidebar.storage.noSpace')}
                  </p>
                )}
              </div>

              {/* Action Buttons: Mua thêm & Quick Cleanup */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => selectTab('billing')}
                  data-ripple=""
                  className="relative flex-1 h-10 px-4 rounded-full text-sm font-medium border border-[var(--control-border)] text-[var(--accent)] hover:bg-[var(--row-hover)] truncate cursor-pointer transition-colors"
                >
                  {t('sidebar.storage.buy')}
                </button>
                <button
                  onClick={() => { closeDrawer(); setIsCleanupOpen(true); }}
                  data-ripple=""
                  className="relative h-10 px-4 rounded-full text-sm font-medium text-[var(--accent)] hover:bg-[var(--row-hover)] transition-colors shrink-0 cursor-pointer"
                  title={t('sidebar.storage.cleanupTitle')}
                >
                  {t('sidebar.storage.cleanup')}
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Quick Cleanup Modal */}
      <LazyPanel component={QuickCleanupModal} isOpen={isCleanupOpen} onClose={() => setIsCleanupOpen(false)} />
    </>
  );
}
