import { safeLocalStorage } from './safeStorage.js';

/**
 * Món nợ "đăng xuất chưa tới được máy chủ".
 *
 * Bấm Đăng xuất lúc mất mạng thì trang chỉ xoá được phần của mình; cookie phiên (HttpOnly) vẫn sống, và
 * màn chọn tài khoản ở `/login` mời người ngồi vào máy tiếp theo vào thẳng tài khoản vừa "đăng xuất".
 * Nên: ghi nợ lại, trả xong rồi mới hiện màn chọn tài khoản.
 */
const KEY = 'driver:pendingLogout';

function read() {
  const raw = safeLocalStorage.getItem(KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) || {};
  } catch {
    return {}; // hỏng ⇒ coi là "đăng xuất hết", phía an toàn
  }
}

export const hasPendingLogout = () => read() !== null;
const clearPendingLogout = () => safeLocalStorage.removeItem(KEY);

/**
 * Vừa có phiên MỚI của `newUserId` mà nợ vẫn còn (máy chủ từ chối lượt đăng xuất nhưng nhận lượt đăng nhập).
 * Nợ của ĐÚNG MỘT người khác thì giữ — trả sau vẫn chỉ đụng người đó. Nợ của chính người này, hay nợ "đăng
 * xuất hết", thì bỏ: trả lúc này là đá luôn phiên vừa tạo.
 */
export function dropDebtsOf(newUserId) {
  const debt = read();
  if (debt && (!debt.userId || !newUserId || debt.userId === newUserId)) clearPendingLogout();
}

/** Không kèm `userId` = nợ đăng xuất MỌI tài khoản; món đó không bị một món lẻ sau ghi đè. */
export function markPendingLogout(userId) {
  const current = read();
  const all = !userId || (current && current.userId !== userId);
  safeLocalStorage.setItem(KEY, JSON.stringify(all ? {} : { userId }));
}

let inFlight = null;

/** Trả nợ nếu có. `true` = không còn nợ gì. @param {(arg?: {userId: string}) => Promise<unknown>} logout */
export function completePendingLogout(logout) {
  const debt = read();
  if (!debt) return Promise.resolve(true);
  inFlight ??= Promise.resolve(logout(debt.userId ? { userId: debt.userId } : undefined))
    .then(() => {
      clearPendingLogout();
      return true;
    })
    .catch((err) => {
      console.warn('[Auth] Chưa đăng xuất được khỏi máy chủ, sẽ thử lại:', err?.message);
      return false;
    })
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}
