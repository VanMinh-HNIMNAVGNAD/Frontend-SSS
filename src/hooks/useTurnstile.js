import { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  CAPTCHA_TOKEN_FIELD,
  IS_TURNSTILE_ENABLED,
  TURNSTILE_LOAD_TIMEOUT_MS,
  describeTurnstileError,
} from '../constants/turnstile';
import { createCaptchaGate } from '../utils/captchaGate';

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * useTurnstile — giữ token CAPTCHA cho MỘT form
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Ghép cặp với <TurnstileWidget /> (components/security/TurnstileWidget.jsx): hook giữ
 * state + ref, widget chỉ lo phần hiển thị.
 *
 * CÁCH DÙNG:
 *
 *   const captcha = useTurnstile({ action: TURNSTILE_ACTIONS.REGISTER });
 *
 *   <TurnstileWidget {...captcha.widgetProps} />
 *   <button disabled={isLoading || captcha.isWaiting}>Tạo tài khoản</button>
 *
 *   const proof = await captcha.obtain();   // chờ nếu Cloudflare chưa kiểm tra xong
 *   if (!proof) return;                     // lỗi đã hiện ở ô xác minh
 *   try {
 *     await authApi.register({ email, password, fullName, ...proof });
 *   } finally {
 *     captcha.reset();   // BẮT BUỘC — lấy sẵn token mới cho lần bấm sau
 *   }
 *
 * ── KHÔNG KHOÁ NÚT VÌ CAPTCHA ───────────────────────────────────────────────
 *
 * Bản trước khoá nút gửi cho tới khi có token. Người vào web lần đầu chỉ thấy nút xám mà
 * không biết phải làm gì. Giờ ô xác minh ẩn (xem TURNSTILE_APPEARANCE), nút luôn bấm được, và
 * phần chờ nằm trong `obtain()`. Backend vẫn đòi token ở mọi request như cũ.
 *
 * reset() đặt trong `finally` chứ không chỉ ở nhánh thành công: request hỏng (email trùng,
 * mạng đứt) thì người dùng sẽ bấm gửi lại, mà token cũ đã bị Cloudflare ghi nhận là đã dùng.
 *
 * @param {{ action?: string }} [options] `action` chỉ là nhãn thống kê — xem
 *   TURNSTILE_ACTIONS trong constants/turnstile.js
 */
export default function useTurnstile({ action } = {}) {
  const { t } = useLanguage();

  /** Tay cầm tới widget để gọi .reset() — do <TurnstileWidget /> gắn vào */
  const widgetRef = useRef(null);
  const [error, setError] = useState('');

  /** Người dùng đã bấm gửi và đang chờ Cloudflare kiểm tra xong. */
  const [isWaiting, setIsWaiting] = useState(false);

  /** Cloudflare đòi người dùng tự bấm vào ô — lúc này ô mới hiện ra. */
  const [needsInteraction, setNeedsInteraction] = useState(false);

  /**
   * Widget đang gắn trên trang nhưng script Cloudflare chưa render xong. `false` khi không có
   * widget nào: <OtpForm /> chỉ gắn nó lúc đồng hồ "Gửi lại mã" về 0.
   */
  const [isMounting, setIsMounting] = useState(false);
  const isRenderedRef = useRef(false);

  const [gate] = useState(() => createCaptchaGate({ onWaitingChange: setIsWaiting }));

  /**
   * Dựng câu lỗi từ mô tả `{ key, params }` mà `describeTurnstileError` trả về.
   * `params.suffix` lại là một mô tả lồng (khoá + mã) nên phải dịch trước rồi
   * mới nhúng vào câu ngoài.
   */
  const messageOf = useCallback(
    ({ key, params }) => {
      const suffix = params?.suffix ? t(params.suffix.key, { code: params.suffix.code }) : '';
      return t(key, { suffix });
    },
    [t],
  );

  // ── Vòng đời widget ───────────────────────────────────────────────────────

  const handleMount = useCallback(() => {
    // Effect của component con (<Turnstile />) chạy TRƯỚC effect của component cha
    // (<TurnstileWidget />), nên khi script Cloudflare đã nằm sẵn trong trang — chuyển từ
    // /login sang /register — onWidgetLoad về đích trước cả handleMount này.
    if (!isRenderedRef.current) setIsMounting(true);
  }, []);

  const handleWidgetLoad = useCallback(() => {
    isRenderedRef.current = true;
    gate.ready();
    setIsMounting(false);
    // Xoá câu "không tải được" nếu đồng hồ chờ đã kịp bắn trước khi widget về đích.
    setError('');
  }, [gate]);

  const handleUnmount = useCallback(() => {
    isRenderedRef.current = false;
    gate.clear();
    setIsMounting(false);
    setNeedsInteraction(false);
    setError('');
  }, [gate]);

  // Script Cloudflare không tải được (adblock, tường lửa công ty, mạng chặn
  // challenges.cloudflare.com) thì KHÔNG có callback nào bắn cả — không lỗi, không timeout.
  // Đồng hồ này là đường duy nhất để trạng thái đó nói được thành lời.
  useEffect(() => {
    if (!isMounting) return undefined;
    const id = setTimeout(() => {
      gate.fail({ blocked: true });
      setError(t('turnstile.loadFailed'));
    }, TURNSTILE_LOAD_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, [gate, isMounting, t]);

  // ── Kết quả giải challenge ────────────────────────────────────────────────

  const handleSuccess = useCallback((token) => {
    setNeedsInteraction(false);
    setError('');
    gate.accept(token);
  }, [gate]);

  // Hết hạn KHÔNG phải lỗi của người dùng và widget tự lấy token mới (`refresh-expired: auto`),
  // nên không nói gì: ô xác minh đang ẩn, một câu báo ở đây chỉ làm người ta hoang mang.
  const handleExpire = useCallback(() => gate.expire(), [gate]);

  const handleBeforeInteractive = useCallback(() => {
    setNeedsInteraction(true);
  }, []);

  const handleError = useCallback(
    (code) => {
      gate.fail();
      setError(messageOf(describeTurnstileError(code)));
    },
    [gate, messageOf],
  );

  // `timeout-callback`: ô đã hiện mà người dùng không bấm kịp. Widget tự hiện lại ô mới.
  const handleTimeout = useCallback(() => {
    gate.fail();
    setError(t('turnstile.timeout', { suffix: '' }));
  }, [gate, t]);

  // `unsupported-callback`: trình duyệt quá cũ, Turnstile từ chối chạy. Đây là
  // ngõ cụt — không thử lại được — nên phải nói thẳng.
  const handleUnsupported = useCallback(() => {
    gate.fail({ blocked: true });
    setError(t('turnstile.unsupported'));
  }, [gate, t]);

  /**
   * Bỏ token hiện tại, huỷ lượt đang chờ và yêu cầu widget lấy token mới.
   *
   * `widgetRef.current?.reset()` tự no-op khi script chưa tải xong hoặc khi CAPTCHA đang tắt.
   */
  const reset = useCallback(() => {
    gate.clear();
    setNeedsInteraction(false);
    setError('');
    widgetRef.current?.reset();
  }, [gate]);

  /**
   * Phần thân request cần ghép vào body: `{ captchaToken: '...' }`, chờ nếu chưa có.
   *
   * `null` nghĩa là ĐỪNG gửi: kiểm tra hỏng, đang có lượt chờ khác, hoặc người dùng đã rời màn.
   * CAPTCHA tắt (thiếu khoá) thì trả object rỗng để form vẫn gửi được trên máy lập trình viên;
   * backend mới là nơi từ chối.
   */
  const obtain = useCallback(async () => {
    if (!IS_TURNSTILE_ENABLED) return {};
    const token = await gate.obtain(() => {
      setError('');
      widgetRef.current?.reset();
    });
    return token ? { [CAPTCHA_TOKEN_FIELD]: token } : null;
  }, [gate]);

  return {
    /** Dùng để đổi nhãn nút và chặn bấm lặp trong lúc chờ. */
    isWaiting,
    obtain,
    reset,

    /** Spread thẳng vào <TurnstileWidget {...captcha.widgetProps} /> */
    widgetProps: {
      widgetRef,
      action,
      error,
      needsInteraction,
      onMount: handleMount,
      onUnmount: handleUnmount,
      onWidgetLoad: handleWidgetLoad,
      onSuccess: handleSuccess,
      onExpire: handleExpire,
      onBeforeInteractive: handleBeforeInteractive,
      onError: handleError,
      onTimeout: handleTimeout,
      onUnsupported: handleUnsupported,
    },
  };
}
