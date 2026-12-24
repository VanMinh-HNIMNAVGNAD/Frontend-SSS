import { useSyncExternalStore } from 'react';

import { accountSettingKey, isGuest, readAccountSetting, writeAccountSetting } from '../utils/accountSettings.js';
import { safeLocalStorage } from '../utils/safeStorage.js';

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * useTheme — NGUỒN SỰ THẬT DUY NHẤT cho giao diện Sáng / Tối / Hệ thống
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Trước đây logic theme bị nhân bản ở 2 nơi: SettingsModal.jsx (3 lựa chọn
 * light/dark/system, khoá `driveR_settings_theme`) và RightSideBar.jsx (toggle
 * 2 trạng thái, khoá `theme`). Hai state React riêng biệt cùng ghi vào
 * <html class="dark"> nên bấm nút ở Sidebar rồi mở Cài đặt là thấy lệch nhau.
 *
 * File này gom cả hai luồng về một store nhỏ ở cấp module:
 *
 *   • MỘT state duy nhất  → `mode` ('light' | 'dark' | 'system')
 *   • MỘT cài đặt duy nhất → THEME_KEY = 'driveR_settings_theme', riêng cho từng tài khoản
 *   • MỘT chỗ áp dụng     → applyTheme() ghi class `dark` lên <html>
 *
 * Mọi component subscribe qua useSyncExternalStore, nên đổi theme ở bất kỳ đâu
 * là TẤT CẢ nơi khác re-render ngay trong cùng một tick — không cần Provider,
 * không cần bọc thêm gì trong App.jsx.
 *
 * Cách dùng:
 *   const { mode, resolved, setMode } = useTheme();
 *
 * Lưu ý: class `dark` chỉ có tác dụng nhờ `@custom-variant dark` đã khai báo
 * trong src/index.css (Tailwind v4 mặc định chỉ theo prefers-color-scheme).
 */

// ── 1. Tên cài đặt ──────────────────────────────────────────────────────────

/** Lưu LỰA CHỌN của người dùng, kể cả 'system' — khoá thật mang id tài khoản. */
export const THEME_KEY = 'driveR_settings_theme';

/**
 * Giao diện hiện gần nhất trong app, chung cho cả trình duyệt. CHỈ để các trang chưa đăng nhập
 * (đăng nhập, đăng ký, quên mật khẩu…) trông liền mạch sau khi đăng xuất; tài khoản khác đăng nhập
 * vào vẫn dùng lựa chọn của riêng nó.
 */
const LAST_THEME_KEY = 'driveR_last_theme';

/** Màu thanh trình duyệt trên điện thoại — trùng `--app-bg` trong index.css. */
const BROWSER_BAR_COLOR = { light: '#f8fafd', dark: '#131314' };

/** Các giá trị hợp lệ — trùng đúng với 3 nút trong SettingsModal.jsx */
export const THEME_MODES = ['light', 'dark', 'system'];

// ── 2. Đọc / quy đổi / áp dụng ──────────────────────────────────────────────

/**
 * Media query của hệ điều hành — tạo MỘT lần ở cấp module.
 * Tạo mới mỗi lần gọi matchMedia() là nguyên nhân kinh điển làm listener
 * "theo hệ thống" không bao giờ chạy (đối tượng bị GC mất).
 */
const systemDarkQuery =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

/** Lựa chọn của tài khoản đang đăng nhập (chưa đăng nhập: giao diện vừa dùng); chưa có thì 'system' */
export function readThemeMode() {
  const last = isGuest() ? safeLocalStorage.getItem(LAST_THEME_KEY) : null;
  const saved = last ?? readAccountSetting(THEME_KEY);
  return THEME_MODES.includes(saved) ? saved : 'system';
}

/** Quy đổi lựa chọn của người dùng ra giao diện THỰC TẾ đang hiển thị */
export function resolveTheme(mode) {
  if (mode === 'system') return systemDarkQuery?.matches ? 'dark' : 'light';
  return mode === 'dark' ? 'dark' : 'light';
}

let themeFrame;

/**
 * Điểm DUY NHẤT được phép chạm vào <html>. Ngoài class `dark` cho Tailwind,
 * còn set `color-scheme` để scrollbar và các control mặc định của trình duyệt
 * (checkbox, select trong SettingsModal) đổi màu theo, không bị trắng lốp.
 *
 * @returns {'light'|'dark'} giao diện vừa được áp dụng
 */
export function applyTheme(mode) {
  const resolved = resolveTheme(mode);
  const root = document.documentElement;

  // Đổi màu chữ và nền cùng một khung hình. Nếu nội suy từng phần,
  // chữ sáng có thể nằm trên nền sáng trong lúc đổi giao diện.
  if (root.style.colorScheme && root.style.colorScheme !== resolved) {
    root.classList.add('changing-theme');
    cancelAnimationFrame(themeFrame);
    themeFrame = requestAnimationFrame(() => {
      themeFrame = requestAnimationFrame(() => root.classList.remove('changing-theme'));
    });
  }

  root.classList.toggle('dark', resolved === 'dark');
  root.style.colorScheme = resolved;
  // Hai thẻ trong index.html chọn theo hệ điều hành; người chọn tay Sáng/Tối cần màu của app.
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    meta.setAttribute('content', BROWSER_BAR_COLOR[resolved]);
  });

  return resolved;
}

function rememberLastTheme(mode) {
  if (!isGuest()) safeLocalStorage.setItem(LAST_THEME_KEY, mode);
}

// ── 3. Store cấp module + đăng ký lắng nghe ─────────────────────────────────

let currentMode = readThemeMode();
let currentResolved = applyTheme(currentMode); // áp dụng ngay khi import, tránh nháy sáng
rememberLastTheme(currentMode);

const listeners = new Set();

function emit() {
  listeners.forEach((fn) => fn());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Lấy lựa chọn của người dùng ('light' | 'dark' | 'system') */
export function getThemeMode() {
  return currentMode;
}

/** Lấy giao diện đang hiển thị thực tế ('light' | 'dark') */
export function getResolvedTheme() {
  return currentResolved;
}

/**
 * Đổi theme. Gọi từ bất cứ đâu (hiện chỉ SettingsModal) —
 * state, localStorage và <html> luôn được cập nhật cùng nhau.
 */
export function setThemeMode(mode) {
  const next = THEME_MODES.includes(mode) ? mode : 'system';
  // Lưu kể cả khi trùng giá trị đang dùng: tài khoản chưa từng chọn thì đây là lần chọn đầu.
  writeAccountSetting(THEME_KEY, next);
  rememberLastTheme(next);
  showThemeMode(next);
}

/** Vừa đăng nhập / rời phiên mà trang không tải lại: áp lựa chọn của đúng tài khoản. */
export function syncThemeMode() {
  const mode = readThemeMode();
  rememberLastTheme(mode);
  showThemeMode(mode);
}

function showThemeMode(next) {
  const nextResolved = applyTheme(next);

  // Không đổi gì thì đừng emit — tránh re-render vô ích
  if (next === currentMode && nextResolved === currentResolved) return;

  currentMode = next;
  currentResolved = nextResolved;
  emit();
}

// OS đổi Sáng/Tối: chỉ ảnh hưởng khi người dùng đang chọn "Hệ thống".
// Listener gắn một lần, sống suốt vòng đời app nên không cần dọn.
if (systemDarkQuery) {
  const onSystemChange = () => {
    if (currentMode !== 'system') return;
    const nextResolved = applyTheme('system');
    if (nextResolved === currentResolved) return;
    currentResolved = nextResolved;
    emit();
  };

  if (typeof systemDarkQuery.addEventListener === 'function') {
    systemDarkQuery.addEventListener('change', onSystemChange);
  } else if (typeof systemDarkQuery.addListener === 'function') {
    systemDarkQuery.addListener(onSystemChange); // Safari < 14
  }
}

// Đổi theme ở tab khác của cùng trình duyệt → tab này đi theo.
// (Sự kiện `storage` chỉ bắn cho tab KHÁC, và ở đây chỉ hiển thị chứ không ghi lại.)
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === accountSettingKey(THEME_KEY) || (e.key === LAST_THEME_KEY && isGuest())) syncThemeMode();
  });
}

// ── 4. Hook cho component ───────────────────────────────────────────────────

/**
 * @returns {{
 *   mode: 'light'|'dark'|'system',
 *   resolved: 'light'|'dark',
 *   isDark: boolean,
 *   setMode: (mode: 'light'|'dark'|'system') => void,
 * }}
 */
export default function useTheme() {
  // Hai snapshot tách riêng và đều là chuỗi nguyên thủy — trả về object mới ở
  // getSnapshot sẽ làm useSyncExternalStore lặp vô hạn.
  const mode = useSyncExternalStore(subscribe, getThemeMode, getThemeMode);
  const resolved = useSyncExternalStore(subscribe, getResolvedTheme, getResolvedTheme);

  return {
    mode,
    resolved,
    isDark: resolved === 'dark',
    setMode: setThemeMode,
  };
}
