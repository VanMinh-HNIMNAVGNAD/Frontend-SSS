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

function NavItem({ id, label, icon: Icon, badge, isActive, isCollapsed, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(id)}
      title={isCollapsed ? label : undefined}
      aria-label={label}
      aria-current={isActive ? 'page' : undefined}
      className="nav-item"
    >
      <Icon size={NAV_ICON_SIZE} weight={isActive ? 'fill' : 'regular'} className="shrink-0" />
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
        id="drive-sidebar"
        aria-label={t('mobileNav.aria')}
        className={`fixed inset-y-0 left-0 z-50 lg:static lg:z-auto lg:flex flex-col shrink-0 bg-[var(--app-sidebar)] border-r border-divider select-none
          ${drawerOpen ? 'flex' : 'hidden'}
          ${isSidebarCollapsed ? 'w-[72px] is-collapsed' : 'w-72 max-w-[calc(100vw-2rem)] lg:w-64'}
        `}
      >
        <div className="flex items-center h-16 shrink-0 gap-2 px-4 border-b border-divider">
          <NewButton isCollapsed={isSidebarCollapsed} />
          <button
            type="button"
            ref={closeRef}
            onClick={closeDrawer}
            aria-label={t('common.close')}
            className="toolbar-button lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto overscroll-contain px-3 py-4 short:py-1.5 space-y-1 short:space-y-0.5">
          <NavItem {...navProps('home')} label={t('nav.home')} icon={House} />
          <NavItem {...navProps('my-drive')} label={t('nav.myDrive')} icon={HardDrives} />
          <NavItem {...navProps('shared-drives')} label={t('nav.sharedDrives')} icon={FolderSimpleUser} />
          <NavItem {...navProps('shared-with-me')} label={t('nav.sharedWithMe')} icon={UsersThree} />
          <NavItem {...navProps('recent')} label={t('nav.recent')} icon={ClockCounterClockwise} />
          <NavItem {...navProps('starred')} label={t('nav.starred')} icon={Star} />

          {/* NHÃN (##91) — mỗi nhãn mở trang "Nhãn" của nó: mọi mục gắn nhãn đó, ở bất cứ đâu. */}
          {tagsCtx && (
            <div className="mt-3 pt-3 short:mt-2 short:pt-2 border-t border-divider">
              {!isSidebarCollapsed && (
                <div className="flex items-center justify-between pl-3 pr-1 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-subtle)]">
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
                  <Tag size={NAV_ICON_SIZE} weight="duotone" className="shrink-0 text-[var(--ink)]" />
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
                      onClick={() => {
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
                      <span className="w-5 h-5 shrink-0 flex items-center justify-center">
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

          <div className="my-3 short:my-2 border-t border-divider" />
          <NavItem {...navProps('backups')} label={t('nav.backups')} icon={Archive} />
          <NavItem {...navProps('spam')} label={t('nav.spam')} icon={ShieldWarning} badge={spamCount} />
          <NavItem {...navProps('trash')} label={t('nav.trash')} icon={Trash} badge={trashCount} />
          <NavItem {...navProps('billing')} label={t('nav.billing')} icon={CreditCard} />
        </nav>

        <div className="border-t border-divider shrink-0 px-3 py-3 short:py-2 max-h-[42dvh] overflow-y-auto">
          {isSidebarCollapsed ? (
            <button
              type="button"
              onClick={() => selectTab('billing')}
              className="w-full flex flex-col items-center justify-center cursor-pointer p-1 rounded-lg hover:bg-[var(--nav-hover)]"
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
            <div className="px-2 py-1">
              <div className="flex items-center justify-between mb-2 text-[13px] font-semibold text-[var(--ink)]">
                <div className="flex items-center gap-2">
                  <Cloud size={17} weight="duotone" className="text-[var(--ink)]" />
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
              <div className="w-full bg-[var(--app-border)] rounded-full h-1.5 mb-2 overflow-hidden">
                <div
                  className={`${getProgressBarColor(storageStatus.level)} h-full rounded-full`}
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
                  className="flex-1 py-2 px-2 rounded-lg text-xs font-semibold bg-[var(--row-selected)] text-[var(--selected-ink)] hover:underline truncate cursor-pointer"
                >
                  {t('sidebar.storage.buy')}
                </button>
                <button
                  onClick={() => { closeDrawer(); setIsCleanupOpen(true); }}
                  className="py-2 px-3 border border-[var(--control-border)] hover:bg-[var(--nav-hover)] text-[var(--ink)] rounded-lg text-xs font-semibold transition-colors shrink-0 cursor-pointer"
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
