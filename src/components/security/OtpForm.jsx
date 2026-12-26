import { useEffect, useState } from 'react';
import { ArrowRight, Check, EnvelopeOpen as MailCheck, ArrowClockwise as RotateCw } from '@phosphor-icons/react';
import { useLanguage } from '../../context/LanguageContext';
import OtpInput from './OtpInput';
import TurnstileWidget from './TurnstileWidget';
import {
  AUTH_LINK, AUTH_MUTED, AUTH_PRIMARY_BUTTON, AUTH_STRONG, AUTH_SUCCESS_BADGE, AUTH_SUCCESS_ICON, AUTH_SUCCESS_TEXT,
} from '../ui/authStyles';
import AuthError from '../ui/AuthError';
import AuthSplit from '../ui/AuthSplit';

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * OtpForm — màn nhập mã, dùng chung cho đăng ký / đăng nhập / quên mật khẩu
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Gom vào một chỗ vì các luồng cần y hệt nhau: 6 ô nhập, đồng hồ đếm ngược cho nút "Gửi
 * lại mã", lắc đỏ khi sai, xanh lá + dấu tích khi đúng. Chép tay thành nhiều bản là kiểu
 * chỗ mà sau vài lần sửa sẽ lệch nhau đúng một hành vi.
 *
 * KHÔNG tự gọi API: cha quyết định mã này để đăng ký hay đăng nhập. Component chỉ lo phần
 * hiển thị, thu mã, và diễn hoạt trạng thái.
 *
 * @param {object}   props
 * @param {string}   props.title       Tiêu đề của màn nhập mã
 * @param {string}   props.email       Địa chỉ đã nhận mã (hiện ra để người dùng đối chiếu)
 * @param {Function} props.onSubmit    (otp) => Promise — ném lỗi nếu mã sai
 * @param {Function} props.onResend    (captchaPayload) => Promise — `captchaPayload` ghép vào body request
 * @param {Function} [props.onBack]
 * @param {Function} [props.onSuccess] Gọi SAU khi diễn hoạt thành công xong (mặc định 1.5s)
 * @param {boolean}  [props.isLoading]
 * @param {string}   [props.error]     Câu lỗi từ backend
 * @param {number}   [props.resendCooldown] Giây phải chờ trước khi được gửi lại
 * @param {object}   [props.captcha]   Nguyên giá trị trả về của useTurnstile() ở trang cha.
 *   BẮT BUỘC với mọi luồng mà endpoint "gửi lại mã" có kiểm CAPTCHA (đăng ký, đăng nhập,
 *   quên mật khẩu) — xem khối giải thích ngay trên phần render widget bên dưới.
 * @param {string}   [props.submitLabel]
 * @param {string}   [props.successMessage]
 */
export default function OtpForm({
  title,
  email,
  onSubmit,
  onResend,
  onBack,
  onSuccess,
  isLoading = false,
  error = '',
  resendCooldown = 60,
  captcha = null,
  // Không đặt mặc định là chuỗi tiếng Việt ngay trong tham số: giá trị mặc định
  // được tính lúc gọi component, mà `t` chỉ có bên trong thân hàm. Để undefined
  // rồi ngã về `t(...)` ở dưới thì nhãn mới đổi theo ngôn ngữ.
  submitLabel,
  successMessage,
}) {
  const { t } = useLanguage();
  const [otp, setOtp] = useState('');
  const [status, setStatus] = useState('idle'); // 'idle' | 'error' | 'success'
  const [secondsLeft, setSecondsLeft] = useState(resendCooldown);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Đồng hồ đếm ngược cho nút "Gửi lại mã". Backend cũng chặn phía nó
  // (OTP_RESEND_COOLDOWN_SECONDS) và ĐÓ mới là ràng buộc thật — đồng hồ này chỉ để người
  // dùng biết còn bao lâu thay vì bấm rồi ăn lỗi 429.
  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const id = setInterval(() => setSecondsLeft((n) => (n <= 1 ? 0 : n - 1)), 1000);
    return () => clearInterval(id);
  }, [secondsLeft]);

  const handleSubmit = async (code) => {
    if (code.length !== 6 || isSubmitting || status === 'success') return;

    setIsSubmitting(true);
    setStatus('idle');
    try {
      await onSubmit(code);

      // Giữ màn hình xanh lá 1.5 giây trước khi chuyển trang: đủ để người dùng thấy việc
      // mình vừa làm đã thành công, thay vì trang nhảy đi trong lúc họ còn đang nhìn ô nhập.
      setStatus('success');
      setTimeout(() => onSuccess?.(), 1500);
    } catch {
      // Câu lỗi thật do cha truyền xuống qua prop `error`; ở đây chỉ lo phần diễn hoạt.
      setStatus('error');
      setOtp('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (next) => {
    setOtp(next);
    // Gõ tiếp sau khi sai thì bỏ viền đỏ — giữ nguyên sẽ khiến người dùng tưởng mã mới
    // cũng đã sai.
    if (status === 'error') setStatus('idle');
  };

  const handleResend = async () => {
    if (secondsLeft > 0 || isLoading || status === 'success') return;
    // Kiểm tra hỏng thì dừng ở đây, TRƯỚC khi đếm lại 60 giây: chưa có mã nào được gửi, và đếm
    // lại sẽ gỡ luôn ô xác minh đang hiện câu lỗi.
    const captchaPayload = captcha ? await captcha.obtain() : {};
    if (!captchaPayload) return;
    setOtp('');
    setStatus('idle');
    await onResend(captchaPayload);
    setSecondsLeft(resendCooldown);
  };

  const busy = isLoading || isSubmitting;
  // Đang chờ CAPTCHA để gửi mã MỚI thì khoá ô nhập mã cũ. Nút quay lại vẫn bấm được.
  const isWaitingCaptcha = Boolean(captcha?.isWaiting);
  const isComplete = otp.length === 6;

  // ── Màn thành công ────────────────────────────────────────────────────────────
  if (status === 'success') {
    return (
      <AuthSplit
        title={title}
        aside={
          <div className="flex flex-col md:flex-row items-center gap-4">
            <div className={AUTH_SUCCESS_BADGE}>
              <Check className={AUTH_SUCCESS_ICON} weight="bold" />
            </div>
            <p className={AUTH_SUCCESS_TEXT}>{successMessage ?? t('otp.success')}</p>
          </div>
        }
      >
        <OtpInput value={otp} onChange={() => {}} status="success" disabled />
      </AuthSplit>
    );
  }

  return (
    <AuthSplit
      title={title}
      aside={
        <div className="flex flex-col md:flex-row items-center text-center md:text-left gap-2 md:gap-4">
          <MailCheck className="w-10 h-10 shrink-0 text-[var(--accent)]" />
          <p className={`min-w-0 text-sm ${AUTH_MUTED}`}>
            {t('otp.sentTo')}
            <br />
            <span className={AUTH_STRONG}>{email}</span>
          </p>
        </div>
      }
    >
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void handleSubmit(otp);
      }}
      className="space-y-5"
    >
      <AuthError>{error}</AuthError>

      <OtpInput
        value={otp}
        onChange={handleChange}
        onComplete={handleSubmit}
        status={status}
        disabled={busy || isWaitingCaptcha}
      />

      <button
        type="submit"
        disabled={busy || isWaitingCaptcha || !isComplete}
        className={AUTH_PRIMARY_BUTTON}
      >
        <span>{busy ? t('otp.verifying') : (submitLabel ?? t('otp.confirm'))}</span>
        <ArrowRight className="w-5 h-5" />
      </button>

      {/*
        Ô CAPTCHA cho riêng nút "Gửi lại mã".
        ────────────────────────────────────────────────────────────────────────
        "Gửi lại mã" gọi LẠI CHÍNH endpoint đã gửi mã lần đầu, nên nó cũng cần một
        `captchaToken` — mà token thì DÙNG MỘT LẦN: cái dùng cho lần gửi đầu đã bị
        Cloudflare ghi nhận và trang cha đã gọi captcha.reset() sau khi submit. Thiếu
        widget ở màn này thì không bao giờ có token mới để gửi lại mã.

        Chỉ mount khi đồng hồ đã về 0, vì hai lý do: màn nhập mã không bị chèn thêm một ô
        CAPTCHA trong lúc người dùng đang gõ, và token được lấy ngay trước lúc dùng thay vì
        nằm chờ hết cả phút cooldown.
      */}
      {captcha && secondsLeft === 0 && status !== 'success' && (
        <TurnstileWidget {...captcha.widgetProps} />
      )}

      <div className="flex items-center justify-between text-sm font-medium">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            disabled={busy}
            className={`${AUTH_MUTED} hover:text-[var(--ink)] transition disabled:opacity-50 cursor-pointer`}
          >
            {t('otp.back')}
          </button>
        ) : (
          <span />
        )}

        <button
          type="button"
          onClick={handleResend}
          disabled={secondsLeft > 0 || busy || isWaitingCaptcha}
          className={`flex items-center gap-1.5 ${AUTH_LINK} disabled:text-[var(--ink-subtle)] disabled:no-underline disabled:cursor-not-allowed cursor-pointer`}
        >
          <RotateCw className="w-4 h-4" />
          {secondsLeft > 0
            ? t('otp.resendIn', { seconds: secondsLeft })
            : t(isWaitingCaptcha ? 'turnstile.checking' : 'otp.resend')}
        </button>
      </div>
    </form>
    </AuthSplit>
  );
}
