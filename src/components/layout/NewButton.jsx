import { useState, useRef, useEffect } from 'react';
import { useFiles, useDriveAccess } from '../../context/FileContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTags } from '../../context/TagsContext';
// Phosphor như thanh bên (SideBar.jsx) — nút này đứng đầu cột icon của thanh bên.
import { FolderSimplePlus, FileArrowUp, UploadSimple, CircleNotch } from '@phosphor-icons/react';
import { collectInputEntries } from '../../utils/uploadTree';
import { alertDialog, promptDialog } from '../../utils/dialog';

/**
 * Dấu + bốn màu (xanh, đỏ, vàng, lục) của nút "Mới" kiểu Google Drive. Mỗi nhánh là một nét riêng
 * để hoạt ảnh xoay khi mở menu vẫn giữ màu đúng chỗ.
 */
function ColorPlus({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="new-plus shrink-0">
      <path d="M12 4v8" stroke="var(--g-blue)" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M12 12h8" stroke="var(--g-red)" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M12 12v8" stroke="var(--g-green)" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M4 12h8" stroke="var(--g-yellow)" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * @param {object}  props
 * @param {boolean} [props.isCollapsed] thanh bên thu gọn (chỉ dấu +)
 * @param {'sidebar'|'mobile'} [props.variant] Nút ở thanh dưới mở menu hướng lên trên.
 */
export default function NewButton({ isCollapsed, variant = 'sidebar' }) {
  const isMobile = variant === 'mobile';
  const [isOpen, setIsOpen] = useState(false);
  const [isBuildingTree, setIsBuildingTree] = useState(false); // đang tạo sub-folders

  const {
    createFolder,
    enqueueUpload,
    uploadEntries,
    currentFolderId,
    currentSharedDriveId,
    currentTagId,
    activeTab,
    isInForeignFolder,
  } = useFiles();
  const { isDriveReadOnly } = useDriveAccess();
  const { t } = useLanguage();
  // Đứng ở trang Nhãn (##92): trang đó không phải thư mục — mục mới vào Drive của tôi và tự mang
  // nhãn đang xem. Nói trước ngay trong menu, đừng để người dùng tự đoán tệp đã đi đâu.
  const tagsCtx = useTags();
  const viewTag = activeTab === 'tags' ? tagsCtx?.tags.find((tag) => tag.id === currentTagId) ?? null : null;
  // Chỗ đang đứng không ghi được: thư mục người khác chia sẻ (##78) hoặc Bộ nhớ chung mình chỉ là
  // VIEWER (##79). Khoá ba lệnh và nói lý do ngay trong menu.
  const writeLockKey = isInForeignFolder
    ? 'newBtn.foreignFolder'
    : isDriveReadOnly
      ? 'newBtn.driveViewer'
      : null;
  const isWriteLocked = Boolean(writeLockKey);

  const dropdownRef   = useRef(null);
  const fileInputRef  = useRef(null); // upload nhiều file
  const folderInputRef = useRef(null); // upload folder (giữ cấu trúc)

  // Gán webkitdirectory qua ref để tránh ESLint prop warning
  const setFolderInputRef = (el) => {
    folderInputRef.current = el;
    if (el) {
      el.setAttribute('webkitdirectory', '');
      el.setAttribute('directory', '');
    }
  };

  // Đóng dropdown khi click ra ngoài
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setIsOpen(false);
      dropdownRef.current?.querySelector('button')?.focus();
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleCreateFolderPrompt = async () => {
    setIsOpen(false);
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
  };

  /** Tải nhiều file lên — mỗi file thêm vào queue riêng biệt */
  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    if (activeTab === 'shared-drives' && !currentSharedDriveId && !currentFolderId) {
      alertDialog(t('newBtn.needDrive.file'));
      e.target.value = '';
      setIsOpen(false);
      return;
    }
    files.forEach((file) => enqueueUpload(file));
    setIsOpen(false);
    e.target.value = '';
  };

  /**
   * Tải thư mục lên, GIỮ NGUYÊN CẤU TRÚC THƯ MỤC CON.
   *
   * Toàn bộ thuật toán (gom đường dẫn → tạo folder theo lô → enqueue từng tệp)
   * nay nằm trong `FileContext.uploadEntries`, dùng chung với menu chuột phải và
   * với kéo–thả. Ở đây chỉ còn việc đọc `input.files`.
   *
   * Hộp thoại của trình duyệt CHỈ cho chọn một thư mục mỗi lần (giới hạn của
   * `webkitdirectory`). Muốn nhiều thư mục cùng lúc thì kéo–thả vào vùng danh
   * sách; hoặc bấm nút này nhiều lần liên tiếp — các lần chọn sau không còn làm
   * gián đoạn/tải lại những gì đang tải dở nữa.
   */
  const handleFolderChange = async (e) => {
    const tree = collectInputEntries(e.target.files);
    e.target.value = '';
    if (tree.entries.length === 0) return;

    if (activeTab === 'shared-drives' && !currentSharedDriveId && !currentFolderId) {
      alertDialog(t('newBtn.needDrive.uploadFolder'));
      setIsOpen(false);
      return;
    }

    setIsOpen(false);
    setIsBuildingTree(true);
    try {
      await uploadEntries(tree);
    } finally {
      setIsBuildingTree(false);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Hidden input: chọn nhiều file */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        multiple
        className="hidden"
        aria-label={t('newBtn.aria.pickFiles')}
      />

      {/* Hidden input: chọn folder (webkitdirectory) */}
      <input
        type="file"
        ref={setFolderInputRef}
        onChange={handleFolderChange}
        multiple
        className="hidden"
        aria-label={t('newBtn.aria.pickFolder')}
      />

      {/* Nút + Mới */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        type="button"
        className={`new-fab ${
          isMobile ? '!h-12 !w-12 !p-0 justify-center !rounded-2xl' : isCollapsed ? '!w-14 !p-0 justify-center' : ''
        }`}
        title={t('newBtn.title')}
        aria-label={t('newBtn.title')}
        aria-expanded={isOpen}
      >
        <ColorPlus size={isMobile ? 26 : 24} />
        {!isCollapsed && !isMobile && <span>{t('newBtn.label')}</span>}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          className={`popup-surface absolute rounded-2xl p-1.5 max-h-[calc(100dvh-6rem)] overflow-y-auto z-50 animate-fade-in ${
            isMobile
              ? 'bottom-full mb-3 right-0 w-64 max-w-[75vw]'
              : 'top-0 left-0 w-72 max-w-[calc(100vw-2rem)]'
          }`}
        >
          {/* Thư mục người khác chia sẻ: nói lý do NGAY trong menu và khoá ba lệnh — không để
              người dùng chọn tệp, tải lên rồi mới bị từ chối (##78). */}
          {isWriteLocked && (
            <div role="note" className="mx-0.5 mb-1 rounded-xl bg-[var(--tone-warn-soft)] px-3 py-2">
              <p className="text-[12.5px] leading-snug text-[var(--ink)]">{t(writeLockKey)}</p>
            </div>
          )}
          {viewTag && (
            <div role="note" className="mx-0.5 mb-1 rounded-xl bg-[var(--chip-fill)] px-3 py-2">
              <p className="text-[12.5px] leading-snug text-[var(--ink-muted)]">{t('newBtn.tagView', { name: viewTag.name })}</p>
            </div>
          )}

          {/* Tạo thư mục mới */}
          <button
            onClick={handleCreateFolderPrompt}
            disabled={isWriteLocked}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-[var(--row-hover)] text-sm text-[var(--ink)] cursor-pointer pointer-coarse:active:bg-black/[0.05] dark:pointer-coarse:active:bg-white/[0.08] transition-colors text-left disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <FolderSimplePlus size={20} weight="duotone" className="text-[var(--hue-blue)] shrink-0" />
            <span>{t('newBtn.newFolder')}</span>
          </button>

          <div className="my-1 border-t border-divider" />

          {/* Tải nhiều file lên */}
          <button
            onClick={() => {
              setIsOpen(false);
              fileInputRef.current?.click();
            }}
            disabled={isWriteLocked}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-[var(--row-hover)] text-sm text-[var(--ink)] cursor-pointer pointer-coarse:active:bg-black/[0.05] dark:pointer-coarse:active:bg-white/[0.08] transition-colors text-left disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <FileArrowUp size={20} weight="duotone" className="text-[var(--hue-indigo)] shrink-0" />
            <div className="flex flex-col items-start">
              <span className="font-medium">{t('newBtn.uploadFile')}</span>
            </div>
          </button>

          {/* Tải thư mục lên (giữ cấu trúc) */}
          <button
            onClick={() => {
              setIsOpen(false);
              folderInputRef.current?.click();
            }}
            disabled={isBuildingTree || isWriteLocked}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-[var(--row-hover)] text-sm text-[var(--ink)] cursor-pointer pointer-coarse:active:bg-black/[0.05] dark:pointer-coarse:active:bg-white/[0.08] transition-colors text-left ${
              isWriteLocked
                ? 'disabled:opacity-40 disabled:cursor-not-allowed'
                : 'disabled:opacity-60 disabled:cursor-wait'
            }`}
          >
            {isBuildingTree
              ? <CircleNotch size={20} weight="bold" className="text-[var(--ink-muted)] animate-spin shrink-0" />
              : <UploadSimple size={20} weight="duotone" className="text-[var(--hue-cyan)] shrink-0" />
            }
            <div className="flex flex-col items-start">
              <span className="font-medium">
                {isBuildingTree ? t('menu.buildingTree') : t('newBtn.uploadFolder')}
              </span>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}