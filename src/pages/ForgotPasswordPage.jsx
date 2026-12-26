import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowRight, Lock, Envelope as Mail, ShieldCheck } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import AuthBackground from '../components/ui/AuthBackground';
import TurnstileWidget from '../components/security/TurnstileWidget';
import OtpForm from '../components/security/OtpForm';
import {
  AUTH_CARD, AUTH_LABEL, AUTH_INPUT, AUTH_INPUT_ICON, AUTH_PRIMARY_BUTTON, AUTH_MUTED,
  AUTH_LINK, AUTH_STRONG, AUTH_SUCCESS_BADGE, AUTH_SUCCESS_ICON, AUTH_SUCCESS_TEXT,
} from '../components/ui/authStyles';
import AuthError from '../components/ui/AuthError';
import AuthSplit from '../components/ui/AuthSplit';
import useTurnstile from '../hooks/useTurnstile';
import { TURNSTILE_ACTIONS } from '../constants/turnstile';

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * ForgotPasswordPage — đặt lại mật khẩu bằng OTP gửi qua email
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Ba bước, khớp đúng ba endpoint của backend:
 *
 *   'email'    POST /auth/forgot-password   { email, captchaToken }  → gửi mã
 *   'otp'      POST /auth/verify-reset-otp  { email, otp }           → resetToken (15 phút)
 *   'password' POST /auth/reset-password    { resetToken, newPassword }
 *
 * LƯU Ý VỀ BƯỚC 1: backend LUÔN trả câu thành công, kể cả khi email không tồn tại trong hệ
 * thống. Đó là chủ ý chống dò tài khoản, nên trang này cũng phải chuyển sang màn nhập mã
 * trong mọi trường hợp — hiện thông báo "email không tồn tại" ở đây sẽ phá sạch tác dụng
 * của việc backend giấu.
 */
export default function ForgotPasswordPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { forgotPassword, verifyResetOtp, resetPassword, isLoading } = useAuth();

  // 'email' → 'otp' → 'password' → 'done'
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const captcha = useTurnstile({ action: TURNSTILE_ACTIONS.FORGOT_PASSWORD });

  const validateEmail = (val) =>
    /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(val)
      ? ''
      : t('auth.email.invalid');

  // ── BƯỚC 1: xin mã ───────────────────────────────────────────────────────────
  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError('');

    const emailErr = validateEmail(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }

    // Cloudflare chưa kiểm tra xong thì chờ ngay tại đây rồi tự đi tiếp. `null` = kiểm tra hỏng,
    // câu lỗi đã hiện ngay trên nút.
    const captchaPayload = await captcha.obtain();
    if (!captchaPayload) return;

    try {
      await forgotPassword(email, captchaPayload);
      setStep('otp');
    } catch (err) {
      // Chỉ tới đây khi CAPTCHA trượt hoặc hạ tầng hỏng (503) — hai ca đó KHÔNG tiết lộ
      // email có tồn tại hay không, nên hiện lỗi ra là an toàn.
      setError(err.message || t('otp.sendFailed'));
    } finally {
      captcha.reset();
    }
  };

  // ── BƯỚC 2: đổi mã lấy resetToken ────────────────────────────────────────────
  // NÉM tiếp lỗi để OtpForm lắc đỏ; nuốt ở đây thì mã sai trông y như mã đúng.
  const handleVerifyOtp = async (otp) => {
    setError('');
    const res = await verifyResetOtp(email, otp);
    const token = res?.resetToken ?? res?.data?.resetToken;
    if (!token) {
      throw new Error(t('forgot.noResetToken'));
    }
    setResetToken(token);
  };

  const handleResendOtp = async (captchaPayload) => {
    setError('');
    try {
      await forgotPassword(email, captchaPayload);
    } catch (err) {
      setError(err.message || t('forgot.resendFailed'));
    } finally {
      captcha.reset();
    }
  };

  // ── BƯỚC 3: đặt mật khẩu mới ─────────────────────────────────────────────────
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError(t('auth.password.tooShort'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t('auth.password.mismatch'));
      return;
    }

    try {
      await resetPassword(resetToken, newPassword);
      setStep('done');
      // Backend đã thu hồi mọi phiên đang mở, nên bắt buộc phải đăng nhập lại.
      setTimeout(() => navigate('/login'), 1800);
    } catch (err) {
      setError(err.message || t('forgot.resetFailed'));
    }
  };

  return (
    <AuthBackground>
      <div className={AUTH_CARD}>
        {/* ── BƯỚC 1 ── */}
        {step === 'email' && (
          <AuthSplit
            title={t('forgot.title.email')}
            aside={
              <p className={`text-sm font-medium ${AUTH_MUTED} text-center md:text-left`}>
                {t('forgot.emailStepHint')}
              </p>
            }
          >
          <AuthError className="mb-5">{error}</AuthError>
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label className={AUTH_LABEL}>{t('auth.email.label')}</label>
              <div className="relative">
                <Mail className={AUTH_INPUT_ICON} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('auth.email.placeholder')}
                  required
                  autoFocus
                  readOnly={captcha.isWaiting}
                  className={AUTH_INPUT}
                />
              </div>
            </div>

            <div>
              <TurnstileWidget {...captcha.widgetProps} />

              <button
                type="submit"
                disabled={isLoading || captcha.isWaiting}
                className={AUTH_PRIMARY_BUTTON}
              >
                <span>
                  {isLoading
                    ? t('forgot.sending')
                    : t(captcha.isWaiting ? 'turnstile.checking' : 'forgot.sendCode')}
                </span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>

            <div className={`text-center text-sm font-medium ${AUTH_MUTED} pt-2`}>
              {t('forgot.rememberPassword')}{' '}
              <Link to="/login" className={AUTH_LINK}>
                {t('common.login')}
              </Link>
            </div>
          </form>
          </AuthSplit>
        )}

        {/* ── BƯỚC 2 ── */}
        {step === 'otp' && (
          <OtpForm
            title={t('forgot.title.otp')}
            email={email}
            onSubmit={handleVerifyOtp}
            onResend={handleResendOtp}
            captcha={captcha}
            onBack={() => {
              setStep('email');
              setError('');
              captcha.reset();
            }}
            onSuccess={() => setStep('password')}
            isLoading={isLoading}
            error={error}
            submitLabel={t('otp.confirmCode')}
            successMessage={t('otp.success')}
          />
        )}

        {/* ── BƯỚC 3 ── */}
        {step === 'password' && (
          <AuthSplit
            title={t('forgot.title.password')}
            aside={
              <>
                <div className="flex flex-col md:flex-row items-center text-center md:text-left gap-2 md:gap-4">
                  <ShieldCheck className="w-10 h-10 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <p className="min-w-0 text-sm font-medium text-slate-700 dark:text-slate-300">
                    {t('forgot.setNewFor')}
                    <br />
                    <span className={AUTH_STRONG}>{email}</span>
                  </p>
                </div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 text-center md:text-left">
                  {t('forgot.signOutWarning')}
                </p>
              </>
            }
          >
          <AuthError className="mb-5">{error}</AuthError>
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className={AUTH_LABEL}>{t('auth.password.newLabel')}</label>
              <div className="relative">
                <Lock className={AUTH_INPUT_ICON} />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  autoFocus
                  className={AUTH_INPUT}
                />
              </div>
            </div>

            <div>
              <label className={AUTH_LABEL}>
                {t('forgot.confirmLabel')}
              </label>
              <div className="relative">
                <Lock className={AUTH_INPUT_ICON} />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className={AUTH_INPUT}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className={AUTH_PRIMARY_BUTTON}
            >
              <span>{isLoading ? t('forgot.saving') : t('forgot.submit')}</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </form>
          </AuthSplit>
        )}

        {/* ── XONG ── */}
        {step === 'done' && (
          <div className="flex flex-col items-center text-center gap-4 py-4">
            <div className={AUTH_SUCCESS_BADGE}>
              <ShieldCheck className={AUTH_SUCCESS_ICON} weight="bold" />
            </div>
            <p className={AUTH_SUCCESS_TEXT}>{t('forgot.done')}</p>
            <p className={`text-sm font-medium ${AUTH_MUTED}`}>
              {t('forgot.redirecting')}
            </p>
          </div>
        )}
      </div>
    </AuthBackground>
  );
}
