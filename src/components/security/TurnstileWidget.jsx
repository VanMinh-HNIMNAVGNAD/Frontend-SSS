import { useEffect } from 'react';
import { Turnstile } from '@marsidev/react-turnstile';
import { ShieldWarning as ShieldAlert } from '@phosphor-icons/react';
import useTheme from '../../hooks/useTheme';
import { useLanguage } from '../../context/LanguageContext';
import {
  IS_TURNSTILE_ENABLED,
  TURNSTILE_APPEARANCE,
  TURNSTILE_SITE_KEY,
  TURNSTILE_SIZE,
} from '../../constants/turnstile';

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * TurnstileWidget — ô CAPTCHA của Cloudflare, đã nối sẵn theme + ngôn ngữ app
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Phần hiển thị của cặp <TurnstileWidget /> + useTurnstile(); toàn bộ state nằm ở hook, xem
 * hooks/useTurnstile.js. Đừng dùng thẳng <Turnstile /> của thư viện ở các form.
 *
 * BÌNH THƯỜNG KHÔNG HIỆN GÌ và không chiếm chỗ. Chỉ hiện khi Cloudflare cần người dùng tự bấm
 * vào ô, hoặc khi có lỗi. Đặt nó NGAY TRÊN nút gửi, trong cùng một khối với nút: khối này tự
 * thêm khoảng cách dưới khi có nội dung.
 *
 *   const captcha = useTurnstile({ action: TURNSTILE_ACTIONS.REGISTER });
 *   <TurnstileWidget {...captcha.widgetProps} />
 *
 * @param {object}   props
 * @param {import('react').RefObject<any>} props.widgetRef Tay cầm tới widget
 *   (dùng cho .reset()) — useTurnstile truyền vào qua widgetProps
 * @param {string}  [props.action]    Nhãn thống kê, xem TURNSTILE_ACTIONS
 * @param {string}  [props.error]     Câu lỗi đã dịch sẵn do hook dựng
 * @param {boolean} [props.needsInteraction] Ô đang hiện và chờ người dùng bấm vào
 * @param {Function}[props.onMount]      Widget vừa gắn vào cây React
 * @param {Function}[props.onUnmount]    Widget vừa bị gỡ khỏi cây React
 * @param {Function}[props.onWidgetLoad] Cloudflare đã render xong ô xác minh
 * @param {Function}[props.onSuccess]    Nhận token khi giải xong
 * @param {Function}[props.onExpire]     Token hết hạn
 * @param {Function}[props.onBeforeInteractive] Ô sắp hiện ra để người dùng bấm
 * @param {Function}[props.onError]      Nhận mã lỗi của Turnstile
 * @param {Function}[props.onTimeout]    Challenge chạy quá lâu, widget bỏ cuộc
 * @param {Function}[props.onUnsupported] Trình duyệt không chạy được Turnstile
 */
export default function TurnstileWidget({
  widgetRef,
  action,
  error = '',
  needsInteraction = false,
  onMount,
  onUnmount,
  onWidgetLoad,
  onSuccess,
  onExpire,
  onBeforeInteractive,
  onError,
  onTimeout,
  onUnsupported,
}) {
  // useTheme là store cấp module (không cần Provider) nên widget dùng được ở cả
  // trang đăng nhập lẫn trong modal.
  const { resolved } = useTheme();
  const { language, t } = useLanguage();

  // Báo vòng đời về cho useTurnstile. Phải nằm TRƯỚC nhánh `return null` bên
  // dưới — hook không được gọi có điều kiện.
  //
  // Nhờ cặp mount/unmount này, hook phân biệt được "script đang tải" với "không có widget nào":
  // ở <OtpForm />, ô CAPTCHA chỉ được gắn khi đồng hồ gửi lại về 0.
  useEffect(() => {
    if (!IS_TURNSTILE_ENABLED) return undefined;
    onMount?.();
    return () => onUnmount?.();
  }, [onMount, onUnmount]);

  // Chưa cấu hình khoá → không render gì; cảnh báo build production thiếu khoá nằm ở
  // constants/turnstile.js.
  if (!IS_TURNSTILE_ENABLED) return null;

  return (
    <div className={`w-full ${needsInteraction || error ? 'mb-4' : ''}`}>
      {/* Vùng live luôn có mặt trong DOM: trình đọc màn hình chỉ đọc nội dung ĐỔI bên trong nó. */}
      <div aria-live="polite">
        {error ? (
          <p className="mb-2 flex items-center justify-center gap-1.5 text-sm font-medium text-red-600 dark:text-red-400 text-center">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </p>
        ) : needsInteraction && (
          <p className="mb-2 text-sm font-medium text-center text-slate-700 dark:text-slate-200">
            {t('turnstile.interact')}
          </p>
        )}
      </div>

      <Turnstile
        ref={widgetRef}
        siteKey={TURNSTILE_SITE_KEY}
        onWidgetLoad={onWidgetLoad}
        onSuccess={onSuccess}
        onExpire={onExpire}
        onBeforeInteractive={onBeforeInteractive}
        onError={onError}
        onTimeout={onTimeout}
        onUnsupported={onUnsupported}
        options={{
          action,
          appearance: TURNSTILE_APPEARANCE,
          // Bám theo giao diện THỰC TẾ đang hiển thị (`resolved`) chứ không dùng
          // 'auto' của Turnstile: 'auto' đọc prefers-color-scheme của hệ điều
          // hành, nên người chọn tay Sáng/Tối trong Cài đặt sẽ thấy ô CAPTCHA
          // ngược tông với cả trang.
          theme: resolved,
          // 'vi' và 'en' đều nằm trong danh sách ngôn ngữ Turnstile hỗ trợ, khớp
          // đúng SUPPORTED của LanguageContext.
          language,
          size: TURNSTILE_SIZE,
        }}
        // Object `options` tạo mới mỗi lần render là AN TOÀN: thư viện tách từng
        // field ra làm dependency (action, theme, language, size...) chứ không so
        // sánh cả object, nên widget không bị dựng lại sau mỗi lần gõ phím trong
        // form.
      />
    </div>
  );
}
