/**
 * Giữ token CAPTCHA và cho phép BẤM TRƯỚC, CHỜ SAU: người dùng bấm "Đăng nhập" lúc Cloudflare
 * chưa kiểm tra xong thì `obtain()` chờ token rồi trả về, thay vì khoá nút.
 *
 * Tách khỏi hook `useTurnstile` để test được không cần React (scripts/captchaGate.test.mjs).
 *
 * Quy tắc quan trọng nhất: mọi lượt chờ đều phải KẾT THÚC — có token, hoặc `null` khi lỗi / rời màn
 * hình. Sót một nhánh là nút đứng ở "Đang kiểm tra…" mãi mãi.
 *
 * @param {object}   options
 * @param {(waiting: boolean) => void} options.onWaitingChange
 */
export function createCaptchaGate({ onWaitingChange }) {
  let token = null;
  let waiter = null;
  let failed = false;
  let blocked = false;

  const settle = (value) => {
    if (!waiter) return;
    const resolve = waiter;
    waiter = null;
    onWaitingChange(false);
    resolve(value);
  };

  return {
    /**
     * Lấy token để gửi đi. `null` = đừng gửi gì; lý do đã hiện ở ô xác minh.
     *
     * @param {() => void} retry Chạy lại challenge; chỉ gọi khi lần trước bị lỗi
     */
    obtain(retry) {
      if (token) {
        // Lấy ra là xoá: token dùng một lần, nên bấm đúp không gửi được hai request cùng token.
        const taken = token;
        token = null;
        return Promise.resolve(taken);
      }
      if (waiter || blocked) return Promise.resolve(null);
      if (failed) {
        failed = false;
        retry();
      }
      return new Promise((resolve) => {
        waiter = resolve;
        onWaitingChange(true);
      });
    },

    accept(newToken) {
      failed = false;
      if (waiter) settle(newToken);
      else token = newToken;
    },

    /** @param {{ blocked?: boolean }} [options] `blocked`: thử lại cũng vô ích (script bị chặn, trình duyệt quá cũ) */
    fail({ blocked: isBlocked = false } = {}) {
      token = null;
      failed = true;
      blocked = isBlocked;
      settle(null);
    },

    /** Widget đã render xong, kể cả khi script về muộn sau lúc đã báo lỗi. */
    ready() {
      failed = false;
      blocked = false;
    },

    /** Token hết hạn. Lượt đang chờ (nếu có) vẫn chờ: widget tự lấy token mới. */
    expire() {
      token = null;
    },

    /** Bỏ token và huỷ lượt chờ: sau mỗi lần gửi, hoặc khi widget rời màn hình. */
    clear() {
      token = null;
      failed = false;
      settle(null);
    },
  };
}
