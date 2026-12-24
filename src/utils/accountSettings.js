/**
 * Cài đặt giao diện (ngôn ngữ, sáng/tối, trang khởi động, phím tắt) lưu THEO TỪNG TÀI KHOẢN.
 *
 * Trước đây mỗi cài đặt là một khoá chung cho cả trình duyệt: A đổi sang English là B — đăng nhập
 * trên cùng máy — cũng thành English. Nay khoá mang id tài khoản, đọc từ token đang giữ tại thời
 * điểm GỌI, nên mã ngoài React (services/api.js) và mã chạy trước khi hồ sơ về cũng đọc đúng người.
 *
 * Chưa đăng nhập thì dùng ngăn `guest`. Tài khoản chưa từng chọn nhận lựa chọn của ngăn đó một lần
 * (đăng ký bằng giao diện English thì vào app vẫn là English), sau đó là của riêng nó.
 *
 * Giá trị luôn là chuỗi; `null` = chưa chọn. Nơi gọi tự lọc giá trị lạ.
 */
import { subjectOf } from './jwt.js';
import { safeLocalStorage } from './safeStorage.js';

const GUEST = 'guest';
const owner = () => subjectOf(safeLocalStorage.getItem('accessToken')) ?? GUEST;

/** Trình duyệt này đang không giữ phiên của tài khoản nào. */
export const isGuest = () => owner() === GUEST;

/** @param {string} key tên cài đặt, vd. `driveR_settings_language` */
export const accountSettingKey = (key) => `${key}:${owner()}`;

/**
 * @param {string} key
 * @returns {string|null}
 */
export function readAccountSetting(key) {
  const ownKey = accountSettingKey(key);
  const own = safeLocalStorage.getItem(ownKey);
  if (own !== null) return own;

  // Khoá chung của bản cũ: giao cho người đang dùng máy rồi xoá, để không ai khác nhận nhầm.
  const legacy = safeLocalStorage.getItem(key);
  const inherited = legacy ?? safeLocalStorage.getItem(`${key}:${GUEST}`);
  if (inherited !== null) safeLocalStorage.setItem(ownKey, inherited);
  if (legacy !== null) safeLocalStorage.removeItem(key);
  return inherited;
}

/**
 * @param {string} key
 * @param {string} value
 */
export function writeAccountSetting(key, value) {
  safeLocalStorage.setItem(accountSettingKey(key), value);
}
