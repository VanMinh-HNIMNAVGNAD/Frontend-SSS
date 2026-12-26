import { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Lock, Envelope as Mail, User, ArrowRight } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import AuthBackground from '../components/ui/AuthBackground';
import TurnstileWidget from '../components/security/TurnstileWidget';
import useTurnstile from '../hooks/useTurnstile';
import { TURNSTILE_ACTIONS } from '../constants/turnstile';
import { API_BASE_URL } from '../constants/api';
import { buildOAuthUrl } from '../utils/oauthState';
import OtpForm from '../components/security/OtpForm';
import { LegalConsentCheckbox } from '../components/security/LegalConsent';
import {
  AUTH_CARD, AUTH_LABEL, AUTH_INPUT, AUTH_INPUT_ICON, AUTH_PRIMARY_BUTTON, AUTH_MUTED, AUTH_LINK,
} from '../components/ui/authStyles';
import AuthError from '../components/ui/AuthError';
import AuthSplit from '../components/ui/AuthSplit';
import SocialAuthButtons from '../components/security/SocialAuthButtons';
import { LEGAL_VERSION } from '../constants/legal';

export default function RegisterPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { sendRegisterOtp, verifyRegisterOtp, isLoading, error: authError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [localError, setLocalError] = useState('');
  const location = useLocation();

  const captcha = useTurnstile({ action: TURNSTILE_ACTIONS.REGISTER });

  /**
   * Người dùng đã tích ô đồng ý điều khoản chưa.
   *
   * BẮT ĐẦU TỪ `false` VÀ KHÔNG BAO GIỜ TỰ BẬT. Một ô tích sẵn không phải là sự
   * đồng ý — nó chỉ là một thứ người dùng chưa kịp bỏ tích.
   *
   * State này KHÔNG được reset khi quay lại từ bước OTP (handleBackToForm): người
   * dùng đã đồng ý một lần rồi, bắt tích lại vì họ bấm "quay lại" là làm phiền vô
   * cớ. Khác hẳn token CAPTCHA — thứ đó buộc phải lấy mới vì Cloudflare chỉ nhận
   * một lần.
   */
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // 'form' (điền thông tin + CAPTCHA) → 'otp' (nhập mã). Tài khoản chỉ được tạo ở bước 'otp'.
  const [step, setStep] = useState('form');

  // Đọc query param ?error=oauth_failed khi OAuth redirect về với lỗi
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('error') === 'oauth_failed') {
      setLocalError(t('register.oauthFailed'));
    }
  }, [location.search, t]);

  /**
   * Phần thân request cho bước 1 của đăng ký: token CAPTCHA + bằng chứng đồng ý.
   *
   * Gộp vào một hàm vì có HAI nơi gọi (`handleSubmit` và `handleResendOtp`) mà
   * `SendRegisterOtpDto` ở backend bật `forbidNonWhitelisted`: chỉ cần một nơi
   * quên `acceptedTerms` là nơi đó nhận 400 trong khi nơi kia vẫn chạy tốt — đúng
   * loại lệch mà không test nào ở frontend bắt được.
   *
   * `termsVersion` gửi kèm để về sau còn trả lời được câu "người này đã đồng ý với
   * bản điều khoản nào" — xem LEGAL_VERSION trong constants/legal.js.
   */
  const consentPayload = (captchaPayload) => ({
    ...captchaPayload,
    acceptedTerms: true,
    termsVersion: LEGAL_VERSION,
  });

  const validateEmail = (val) => {
    const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!regex.test(val)) {
      return t('auth.email.invalid');
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');

    const emailErr = validateEmail(email);
    if (emailErr) {
      setLocalError(emailErr);
      return;
    }

    if (password.length < 6) {
      setLocalError(t('auth.password.tooShort'));
      return;
    }

    if (termsBlockReason) {
      setLocalError(termsBlockReason);
      return;
    }

    // Cloudflare chưa kiểm tra xong thì chờ ngay tại đây rồi tự đi tiếp. `null` = kiểm tra hỏng,
    // câu lỗi đã hiện ngay trên nút.
    const captchaPayload = await captcha.obtain();
    if (!captchaPayload) return;

    // BƯỚC 1: gửi cả thông tin tài khoản để backend băm mật khẩu và cất tạm vào Redis.
    // Chưa có tài khoản nào được tạo ở đây.
    try {
      await sendRegisterOtp(email, password, fullName, consentPayload(captchaPayload));
      setStep('otp');
    } catch (err) {
      console.error('Không gửi được mã xác minh:', err);
    } finally {
      // Token Turnstile dùng một lần, phải làm mới kể cả khi bước 1 hỏng.
      captcha.reset();
    }
  };

  /**
   * BƯỚC 2: đổi mã lấy tài khoản thật.
   *
   * NÉM tiếp lỗi ra ngoài thay vì nuốt: `OtpForm` cần biết để lắc đỏ. Nuốt ở đây thì mã sai
   * trông y như mã đúng.
   */
  const handleVerifyOtp = async (otp) => {
    setLocalError('');
    await verifyRegisterOtp(email, otp);
  };

  /** Gửi lại mã = chạy lại bước 1, với token CAPTCHA mới do <OtpForm> đưa vào. */
  const handleResendOtp = async (captchaPayload) => {
    setLocalError('');
    try {
      // `consentPayload()` chứ không phải mỗi `captchaPayload`: DTO của backend
      // đòi `acceptedTerms` ở MỌI lần gọi endpoint này, kể cả lần gửi lại mã.
      // Thiếu nó là 400 ngay, mà lúc đó người dùng đang ở màn nhập OTP và câu lỗi
      // sẽ chẳng liên quan gì tới việc họ vừa làm.
      await sendRegisterOtp(email, password, fullName, consentPayload(captchaPayload));
    } catch (err) {
      console.error('Gửi lại mã thất bại:', err);
    } finally {
      captcha.reset();
    }
  };

  const handleBackToForm = () => {
    setStep('form');
    setLocalError('');
    captcha.reset();
  };

  /**
   * Chưa tích đồng ý điều khoản thì chưa tạo tài khoản được — chuỗi rỗng nghĩa là mở cổng.
   *
   * Một biến dùng chung cho tooltip hai nút OAuth, câu lỗi và `disabled` của nút submit, để ba
   * chỗ không bao giờ nói ba điều khác nhau. CAPTCHA không nằm ở đây: nó tự chờ lúc gửi form.
   */
  const termsBlockReason = acceptedTerms ? '' : t('legal.consent.required');

  const startOAuth = (provider) =>
    buildOAuthUrl(API_BASE_URL, provider)
      .then((url) => { window.location.href = url; })
      .catch(() => setLocalError(t('login.oauthFailed')));

  const handleSocialRegister = (providerName) => {
    // Đây là chỗ DUY NHẤT chặn được ô đồng ý điều khoản cho luồng OAuth (`disabled` của nút
    // chỉ là thuộc tính DOM): một cú bấm là rời trang sang nhà cung cấp, không có request
    // nào của mình đi kèm để backend kiểm `acceptedTerms` như ở luồng mật khẩu.
    // Đổi lại, câu ghi chú "tiếp tục nghĩa là bạn đồng ý" ở trang đăng nhập là
    // lớp thứ hai cho những ai tạo tài khoản mới bằng OAuth từ bên đó.
    if (termsBlockReason) {
      setLocalError(termsBlockReason);
      return;
    }

    if (providerName === 'Google') {
      startOAuth('google');
    } else if (providerName === 'GitHub') {
      startOAuth('github');
    } else {
      setLocalError(t('login.oauth.comingSoon', { provider: providerName }));
    }
  };

  const displayError = localError || authError;

  // Màn rộng nằm ở cột trái, điện thoại nằm cuối biểu mẫu.
  const loginLink = (
    <>
      {t('register.hasAccount')}{' '}
      <Link to="/login" className={AUTH_LINK}>
        {t('register.loginNow')}
      </Link>
    </>
  );

  return (
    <AuthBackground>
      {/* Auth Card */}
      <div className={AUTH_CARD}>
        {step === 'otp' ? (
          <OtpForm
            title={t('register.otpTitle')}
            email={email}
            onSubmit={handleVerifyOtp}
            onResend={handleResendOtp}
            captcha={captcha}
            onBack={handleBackToForm}
            onSuccess={() => navigate('/login')}
            isLoading={isLoading}
            error={displayError}
            submitLabel={t('register.submit')}
            successMessage={t('register.success')}
          />
        ) : (
        <AuthSplit
          title={t('register.title')}
          divider={t('login.orEmail')}
          aside={
        <>
        {/* Ô đồng ý điều khoản. Đặt TRÊN
            hai nút Google/GitHub vì nó khoá cả hai nút đó lẫn biểu mẫu; `form` nối nó với biểu mẫu
            bên kia. Hai liên kết trong câu mở ra tab mới để không xoá mất những gì vừa gõ — xem
            components/security/LegalConsent.jsx. */}
        <LegalConsentCheckbox
          form="register-form"
          checked={acceptedTerms}
          onChange={setAcceptedTerms}
          disabled={isLoading}
        />

        <SocialAuthButtons
          onSelect={handleSocialRegister}
          blockReason={termsBlockReason}
          labels={{ Google: t('register.oauth.google'), GitHub: t('register.oauth.github') }}
        />

        <p className={`hidden md:block text-sm font-medium ${AUTH_MUTED}`}>{loginLink}</p>
        </>
          }
        >
        <AuthError className="mb-5">{displayError}</AuthError>

        <form id="register-form" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={AUTH_LABEL}>{t('auth.nickname.label')}</label>
            <div className="relative">
              <User className={AUTH_INPUT_ICON} />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t('auth.nickname.placeholder')}
                required
                readOnly={captcha.isWaiting}
                className={AUTH_INPUT}
              />
            </div>
          </div>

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
                readOnly={captcha.isWaiting}
                className={AUTH_INPUT}
              />
            </div>
          </div>

          <div>
            <label className={AUTH_LABEL}>{t('auth.password.label')}</label>
            <div className="relative">
              <Lock className={AUTH_INPUT_ICON} />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                readOnly={captcha.isWaiting}
                className={AUTH_INPUT}
              />
            </div>
          </div>

          <div>
            <TurnstileWidget {...captcha.widgetProps} />

            {/* CTA — điểm nhấn DUY NHẤT trong toàn bộ card. Chỉ khoá khi CHƯA TÍCH ĐỒNG Ý, và
                nhãn nói luôn việc cần làm; lý do đầy đủ nằm ở `title`. */}
            <button
              type="submit"
              disabled={isLoading || captcha.isWaiting || Boolean(termsBlockReason)}
              title={termsBlockReason || undefined}
              className={AUTH_PRIMARY_BUTTON}
            >
              <span>
                {isLoading
                  ? t('register.submitting')
                  : !acceptedTerms
                    ? t('legal.consent.cta')
                    : t(captcha.isWaiting ? 'turnstile.checking' : 'register.submit')}
              </span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </form>
        <p className={`md:hidden mt-4 text-center text-sm font-medium ${AUTH_MUTED}`}>{loginLink}</p>
        </AuthSplit>
        )}
      </div>
    </AuthBackground>
  );
}
