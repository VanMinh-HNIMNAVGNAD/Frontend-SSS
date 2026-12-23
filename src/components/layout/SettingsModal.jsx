import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { X, GearSix as Settings, Keyboard, Sun, Moon, Laptop, ShieldCheck } from '@phosphor-icons/react';
import {
  SHORTCUT_HINTS,
  PLATFORM_LABEL,
  PLATFORM_LABEL_KEY,
  SHORTCUTS_ENABLED_KEY,
  areShortcutsEnabled,
} from '../../hooks/useGlobalShortcuts';
import useTheme from '../../hooks/useTheme';
import { useLanguage } from '../../context/LanguageContext';
import { userApi } from '../../services/api';
import PillGroup from '../ui/PillGroup';
import Switch from '../ui/Switch';
import { revealItems, rollIn, themeIcon } from '../../utils/motion';
import { playIcon } from '../../utils/iconMotion';
import { STARTUP_PAGE_KEY, STARTUP_PAGES, readStartupPage } from '../../constants/routes';
import { alertDialog } from '../../utils/dialog';
import { writeAccountSetting } from '../../utils/accountSettings';
import {
  PRIVACY_DISCOVERABLE_KEY,
  SHARE_ROLES,
  readDiscoverableByEmail,
  readDefaultShareRole,
  writeDefaultShareRole,
} from '../../constants/privacy';

// ─────────────────────────────────────────────────────────────────────────────
// Trừ MỘT ngoại lệ, cài đặt trong modal này là cấu hình THUẦN UI: lưu ở
// localStorage của trình duyệt theo TỪNG TÀI KHOẢN (utils/accountSettings.js),
// KHÔNG gọi API và KHÔNG lưu DB. Mỗi khoá được
// khai báo ở đúng file mà bên ĐỌC nó cũng import — modal chỉ là bên GHI:
//
//   • STARTUP_PAGE_KEY      → constants/routes.js  (AppRouter.jsx đọc)
//   • SHORTCUTS_ENABLED_KEY → hooks/useGlobalShortcuts.js (listener phím đọc)
//   • PRIVACY_SHARE_ROLE_KEY → constants/privacy.js (ShareModal.jsx đọc)
//   • driveR_settings_theme → hooks/useTheme.js (modal không tự chạm vào)
//   • driveR_settings_language → context/LanguageContext.jsx (nt)
//
// NGOẠI LỆ — PRIVACY_DISCOVERABLE_KEY: nguồn sự thật là cột
// `users.is_discoverable_by_email` ở DB, vì bên ĐỌC nó là BACKEND
// (FilesService.addShareAccess, lúc tra email người được chia sẻ) chứ không phải
// một màn hình nào của app này. localStorage chỉ còn là cache đọc-trước —
// handleToggleDiscoverable() ghi cache rồi PATCH /users/me.
//
// Không khai báo lại tên khoá dưới dạng chuỗi ở đây: lệch một ký tự là cài đặt
// ghi một nơi, đọc một nẻo mà không ai báo lỗi.
// ─────────────────────────────────────────────────────────────────────────────

/** Ghi localStorage không làm sập UI khi trình duyệt chặn storage (ẩn danh, iframe) */
function safeSetItem(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* không lưu được thì phiên này vẫn đổi bình thường, chỉ là F5 sẽ mất */
  }
}

/**
 * 3 lựa chọn theme — khai báo một chỗ thay vì lặp 3 khối JSX giống hệt nhau.
 * `value` được truyền thẳng cho `setMode()` của useTheme, nên bảng này không
 * được chứa giá trị nào ngoài 'light' | 'dark' | 'system'.
 */
const THEME_OPTIONS = [
  { value: 'light', Icon: Sun, titleKey: 'settings.theme.light', labelKey: 'settings.theme.lightShort' },
  { value: 'dark', Icon: Moon, titleKey: 'settings.theme.dark', labelKey: 'settings.theme.darkShort' },
  { value: 'system', Icon: Laptop, titleKey: 'settings.theme.system', labelKey: 'settings.theme.systemShort' },
];

/**
 * Các tab bên trái. Khai báo thành bảng vì 3 nút chỉ khác nhau đúng id/icon/
 * nhãn — thêm tab sau này là thêm một dòng, không phải chép lại cả khối JSX
 * kèm chuỗi class dài (chép tay là lúc chuỗi class bắt đầu lệch nhau).
 */
const TABS = [
  { id: 'general', Icon: Settings, fx: 'gear', labelKey: 'settings.tab.general' },
  { id: 'privacy', Icon: ShieldCheck, fx: 'shield', labelKey: 'settings.tab.privacy' },
  { id: 'shortcuts', Icon: Keyboard, fx: 'jelly', labelKey: 'settings.tab.shortcuts' },
];

/**
 * Nhãn hiển thị cho từng slug trong STARTUP_PAGES.
 * Danh sách <option> render TỪ chính mảng STARTUP_PAGES (không gõ tay lại
 * value), nên thêm/bớt trang khởi động chỉ cần sửa constants/routes.js rồi
 * thêm một dòng ở đây; quên dòng đó thì `t()` trả về tên khoá và nhìn thấy ngay.
 */
const STARTUP_PAGE_LABEL_KEYS = {
  'my-drive': 'settings.startup.myDrive',
  home: 'settings.startup.home',
  recent: 'settings.startup.recent',
};

/** Nhãn cho từng quyền trong SHARE_ROLES — cùng quy ước với bảng ngay trên */
const SHARE_ROLE_LABEL_KEYS = {
  VIEWER: 'settings.privacy.shareRole.viewer',
  EDITOR: 'settings.privacy.shareRole.editor',
};

export default function SettingsModal({ isOpen, onClose }) {
  const [activeTab, setActiveTab] = useState('general');

  // Ngôn ngữ dùng chung toàn app — state nằm ở LanguageContext để mọi component
  // khác cũng đổi text theo, không chỉ riêng modal này
  const { language, changeLanguage, t } = useLanguage();

  // General Settings State
  // Theme dùng chung toàn app — state nằm ở useTheme(). Đây là nơi DUY NHẤT đổi được theme
  // trên giao diện (nút trên thanh đầu trang đã bỏ 23/12/2026).
  const { mode: theme, setMode: handleChangeTheme } = useTheme(); // 'light' | 'dark' | 'system'

  // Trang khởi động — readStartupPage() đã bọc try/catch và tự lọc giá trị lạ
  // về 'my-drive', nên state không bao giờ nhận slug không có trong STARTUP_PAGES
  const [defaultStartupPage, setDefaultStartupPage] = useState(readStartupPage);

  // Phím tắt — areShortcutsEnabled() cũng đã bọc try/catch; chưa từng lưu = bật
  const [shortcutsEnabled, setShortcutsEnabled] = useState(areShortcutsEnabled);

  // Security & Privacy State
  // `discoverableByEmail` được LƯU DB (cột users.is_discoverable_by_email) —
  // localStorage chỉ là cache đọc-trước, xem handleToggleDiscoverable() bên dưới.
  // `defaultShareRole` thì vẫn thuần localStorage: bảng `users` chưa có cột cho nó
  // (xem ghi chú trong constants/privacy.js).
  const [discoverableByEmail, setDiscoverableByEmail] = useState(readDiscoverableByEmail);
  const [defaultShareRole, setDefaultShareRole] = useState(readDefaultShareRole); // 'VIEWER' | 'EDITOR'

  // ── Handler: vừa cập nhật state, vừa ghi localStorage để không mất khi F5 ──
  // (Theme và Ngôn ngữ KHÔNG có handler ở đây: setMode() và changeLanguage() tự
  //  lưu lấy. Tự ghi thêm một lần nữa là tạo lại đúng cảnh hai nguồn sự thật.)
  const handleChangeStartupPage = (page) => {
    setDefaultStartupPage(page);
    writeAccountSetting(STARTUP_PAGE_KEY, page);
  };

  const handleToggleShortcuts = (enabled) => {
    setShortcutsEnabled(enabled);
    // Ghi dạng CHUỖI 'true' / 'false' — areShortcutsEnabled() so sánh với chuỗi
    // 'false', truyền boolean vào sẽ bị ép kiểu ngầm và sai ở nhánh tắt
    writeAccountSetting(SHORTCUTS_ENABLED_KEY, enabled ? 'true' : 'false');
  };

  // Công tắc DUY NHẤT trong modal này có nguồn sự thật ở SERVER (cột
  // users.is_discoverable_by_email). localStorage chỉ còn là cache đọc-trước để
  // modal không nháy giá trị mặc định lúc vừa mở — nên ghi cache TRƯỚC, gọi API
  // sau, rồi hoàn nguyên CẢ HAI nếu API thất bại. Bỏ bước hoàn nguyên là để lại
  // đúng cái bẫy mà tính năng này vừa thoát khỏi: UI hiện "đã ẩn" trong khi máy
  // chủ vẫn cho người khác tìm thấy mình.
  const handleToggleDiscoverable = async (enabled) => {
    const previous = discoverableByEmail;

    setDiscoverableByEmail(enabled);
    // Cùng lý do ép kiểu như handleToggleShortcuts: readDiscoverableByEmail()
    // so sánh với chuỗi 'false'
    safeSetItem(PRIVACY_DISCOVERABLE_KEY, enabled ? 'true' : 'false');

    try {
      await userApi.updateMe({ isDiscoverableByEmail: enabled });
    } catch (err) {
      setDiscoverableByEmail(previous);
      safeSetItem(PRIVACY_DISCOVERABLE_KEY, previous ? 'true' : 'false');
      // Ghép CẢ HAI câu, không chỉ err.message: câu của backend giải thích LÝ DO
      // nhưng không nói rằng công tắc vừa bị trả về trạng thái cũ — mà đó mới là
      // điều người dùng phải biết để không tưởng mình đã tắt xong.
      alertDialog(`${t('settings.privacy.discoverable.saveError')}${err.message ? `\n\n${err.message}` : ''}`);
    }
  };

  const handleChangeShareRole = (role) => {
    setDefaultShareRole(role);
    // Lưu theo tài khoản đang đăng nhập (##79) — xem `bindShareRoleOwner`.
    writeDefaultShareRole(role);
    // TODO(backend): nối PATCH /api/v1/users/me như handler ngay trên.
    //
    // Bên ĐỌC: ShareModal.jsx gọi readDefaultShareRole() để khởi tạo ô quyền của
    // form "Thêm người có quyền truy cập", và đọc lại mỗi lần modal MỞ nên đổi ở
    // đây có hiệu lực ngay ở lần mở kế tiếp, khỏi F5.
    //
    // KHÔNG áp cho link công khai: backend không đọc `role` của link (link luôn chỉ
    // xem/tải), nên trước ##79 lựa chọn "Được chỉnh sửa" cho link là lời hứa suông.
  };

  // Không cần useEffect áp dụng theme lúc mount: src/hooks/useTheme.js áp dụng
  // ngay khi module được import (trước lần render đầu), nên F5 không nháy sáng
  // và cũng không phụ thuộc vào việc modal này có được mount hay không.

  // Bảng phím tắt lấy thẳng từ hook — đã format sẵn theo hệ điều hành đang chạy,
  // nên phần hiển thị không bao giờ lệch với phím thật sự đang được lắng nghe.
  // (item.label vẫn là tiếng Việt cứng trong useGlobalShortcuts.js — đổi ngôn
  //  ngữ không ăn vào cột này; muốn dịch thì phải sửa file hook đó.)
  const shortcutsList = SHORTCUT_HINTS;

  // LazyPanel dựng lại khi mở, các hàm khởi tạo phía trên luôn đọc cài đặt mới nhất.
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose && onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Hộp trồi lên, bánh răng lăn vào chỗ; đổi tab thì các khối của tab mới hiện lần lượt (anime.js).
  const gearRef = useRef(null);
  const contentRef = useRef(null);
  useLayoutEffect(() => {
    if (isOpen) rollIn(gearRef.current);
  }, [isOpen]);
  useLayoutEffect(() => {
    if (isOpen) revealItems([...(contentRef.current?.firstElementChild?.children ?? [])]);
  }, [isOpen, activeTab]);

  if (!isOpen) return null;

  const headingClass = 'text-[13px] font-semibold text-[var(--ink)]';
  const descClass = 'mt-0.5 text-xs leading-relaxed text-[var(--ink-muted)]';
  const trayClass = 'mt-2 flex gap-1 p-1 rounded-full surface-muted';
  const segmentClass = 'flex-auto min-w-0 flex items-center justify-center px-2 sm:px-3 py-2 rounded-full text-xs sm:text-[13px]';

  return (
    <div className="fixed inset-0 modal-overlay flex items-center justify-center z-50 p-3 sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('settings.title')}
        className="popup-surface animate-dialog relative rounded-[28px] w-full max-w-[680px] overflow-hidden flex flex-col max-h-[88dvh] text-left"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pl-5 sm:pl-6 pr-3 sm:pr-4 pt-4 pb-3">
          <div className="flex items-center gap-3">
            <span ref={gearRef} className="inline-flex text-[var(--ink-muted)]">
              <Settings className="w-6 h-6" />
            </span>
            <h2 className="text-xl font-normal text-[var(--ink)]">{t('settings.title')}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label={t('common.close')} title={t('common.close')} className="toolbar-button">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Chiều cao định sẵn (co được khi màn hình thấp): đổi tab không làm cả hộp co giãn theo. */}
        <div className="flex flex-col sm:flex-row min-h-0 h-[60dvh] sm:h-[400px] overflow-hidden">
          <PillGroup
            label={t('settings.title')}
            value={activeTab}
            onChange={(id, button) => {
              playIcon(button.querySelector('svg'), TABS.find((tab) => tab.id === id).fx);
              setActiveTab(id);
            }}
            options={TABS.map(({ id, Icon, labelKey }) => ({ value: id, Icon, label: t(labelKey) }))}
            className="shrink-0 grid grid-cols-3 sm:flex sm:flex-col gap-1 sm:w-48 px-3 pb-3 sm:pl-3 sm:pr-2"
            itemClass="flex items-center justify-center sm:justify-start gap-2 sm:gap-3 min-w-0 px-2 sm:px-4 h-10 rounded-full text-[13px]"
            iconClass="w-[18px] h-[18px] max-[360px]:hidden"
          />

          <div ref={contentRef} className="flex-1 min-w-0 min-h-0 px-5 sm:pl-4 sm:pr-6 pt-1 pb-5 overflow-y-auto">
            {/* CÀI ĐẶT CHUNG */}
            {activeTab === 'general' && (
              <div className="space-y-6">
                <section>
                  <h3 className={headingClass}>{t('settings.theme.heading')}</h3>
                  {/* setMode() của useTheme lo hết: ghi khoá driveR_settings_theme, quy đổi 'system'
                      và bật/tắt class `dark` trên <html>. */}
                  <PillGroup
                    label={t('settings.theme.heading')}
                    value={theme}
                    onChange={(value, button) => {
                      handleChangeTheme(value);
                      const icon = button.querySelector('svg');
                      if (value === 'system') playIcon(icon, 'jelly');
                      else themeIcon(icon, value);
                    }}
                    options={THEME_OPTIONS.map(({ value, Icon, titleKey, labelKey }) => ({
                      value, Icon, title: t(titleKey), label: t(labelKey),
                    }))}
                    className="mt-2 grid grid-cols-3 gap-1 p-1 rounded-3xl surface-muted"
                    itemClass="flex flex-col items-center justify-center gap-1.5 min-w-0 px-1.5 py-3 rounded-[20px] text-[13px]"
                    iconClass="w-6 h-6"
                  />
                </section>

                <section>
                  <h3 className={headingClass} id="language-label">{t('settings.language.label')}</h3>
                  {/* changeLanguage() của LanguageContext tự lưu localStorage và cập nhật <html lang>. */}
                  <PillGroup
                    labelledBy="language-label"
                    value={language}
                    onChange={changeLanguage}
                    options={['vi', 'en'].map((code) => ({ value: code, label: t(`settings.language.${code}`) }))}
                    className={trayClass}
                    itemClass={segmentClass}
                  />
                </section>

                <section>
                  <label htmlFor="startup-page-select" className={`block ${headingClass}`}>
                    {t('settings.startup.label')}
                  </label>
                  <select
                    id="startup-page-select"
                    value={defaultStartupPage}
                    onChange={(e) => handleChangeStartupPage(e.target.value)}
                    className="mt-2 form-select w-full rounded-full px-4 py-2.5 text-[13px] text-[var(--ink)] focus:ring-2 focus:ring-[var(--accent-soft)] outline-none transition-colors cursor-pointer"
                  >
                    {/* Render từ chính STARTUP_PAGES: value luôn khớp danh sách mà
                        readStartupPage() dùng để lọc, không thể gõ sai slug */}
                    {STARTUP_PAGES.map((page) => (
                      <option key={page} value={page}>
                        {t(STARTUP_PAGE_LABEL_KEYS[page] ?? page)}
                      </option>
                    ))}
                  </select>
                </section>
              </div>
            )}

            {/* QUYỀN RIÊNG TƯ & BẢO MẬT */}
            {activeTab === 'privacy' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between gap-4 p-4 surface-muted rounded-2xl">
                  <div className="min-w-0">
                    <h3 className={headingClass}>{t('settings.privacy.discoverable.title')}</h3>
                    <p className={descClass}>{t('settings.privacy.discoverable.desc')}</p>
                  </div>
                  <Switch
                    checked={discoverableByEmail}
                    onChange={handleToggleDiscoverable}
                    label={t('settings.privacy.discoverable.title')}
                  />
                </div>

                {/* Dòng cuối nói thẳng giới hạn còn lại: ô này chỉ nằm trên máy này. Không có nó thì
                    đổi máy thấy giá trị khác sẽ bị hiểu thành lỗi mất cài đặt. Công tắc ở trên KHÔNG
                    thuộc diện đó — nó lưu DB. Gỡ đi khi quyền mặc định cũng được đồng bộ (xem
                    constants/privacy.js). */}
                <section>
                  <h3 className={headingClass} id="share-role-label">{t('settings.privacy.shareRole.label')}</h3>
                  <PillGroup
                    labelledBy="share-role-label"
                    value={defaultShareRole}
                    onChange={handleChangeShareRole}
                    options={SHARE_ROLES.map((role) => ({ value: role, label: t(SHARE_ROLE_LABEL_KEYS[role] ?? role) }))}
                    className={trayClass}
                    itemClass={segmentClass}
                  />
                  <p className={`${descClass} mt-2`}>{t('settings.privacy.shareRole.hint')}</p>
                  <p className={descClass}>{t('settings.privacy.localOnly')}</p>
                </section>
              </div>
            )}

            {/* PHÍM TẮT */}
            {activeTab === 'shortcuts' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-4 p-4 surface-muted rounded-2xl">
                  <div className="min-w-0">
                    <h3 className={headingClass}>{t('settings.shortcuts.enable.title')}</h3>
                    <p className={descClass}>{t('settings.shortcuts.enable.desc')}</p>
                  </div>
                  <Switch
                    checked={shortcutsEnabled}
                    onChange={handleToggleShortcuts}
                    label={t('settings.shortcuts.enable.title')}
                  />
                </div>

                <section>
                  <h3 className={headingClass}>{t('settings.shortcut.title')}</h3>
                  {/* Tắt phím tắt thì bảng mờ đi — nếu vẫn hiện y như cũ, người dùng không có cách
                      nào biết công tắc vừa rồi có tác dụng gì */}
                  <ul className={`mt-1 divide-y divide-[var(--app-border)] transition-opacity ${shortcutsEnabled ? '' : 'opacity-50'}`}>
                    {shortcutsList.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-[13px] text-[var(--ink)]">
                        <span className="min-w-0">{t(item.labelKey)}</span>
                        {/* Mỗi tổ hợp là một chip riêng — dòng dài tự xuống hàng thay vì tràn */}
                        <span className="flex flex-wrap justify-end gap-1 shrink-0 max-w-[55%]">
                          {item.keys.map((combo) => (
                            <kbd key={combo} className="px-2 py-0.5 rounded-md bg-[var(--chip-fill)] font-mono text-[11px] font-semibold whitespace-nowrap">
                              {combo}
                            </kbd>
                          ))}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>

                {/* Vì sao bảng phím trên máy bạn có thể khác máy đồng nghiệp */}
                <p className={descClass}>
                  {t('settings.shortcuts.platform.label')}{' '}
                  <span className="font-semibold text-[var(--ink)]">{PLATFORM_LABEL ?? t(PLATFORM_LABEL_KEY)}</span>.{' '}
                  {t('settings.shortcuts.platform.hint')}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Mọi lựa chọn đã được lưu ngay lúc bấm, nút này chỉ để đóng */}
        <div className="flex justify-end px-5 sm:px-6 py-3 border-t border-divider">
          <button
            type="button"
            onClick={onClose}
            data-ripple=""
            className="relative h-10 px-6 text-sm font-medium btn-accent rounded-full transition-colors cursor-pointer"
          >
            {t('settings.saveAndClose')}
          </button>
        </div>
      </div>
    </div>
  );
}
