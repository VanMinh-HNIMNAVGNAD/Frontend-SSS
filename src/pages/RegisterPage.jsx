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
  const consentPayload = () => ({
    ...captcha.payload(),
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

    // Hai điều kiện của cổng đăng ký nằm chung trong `signupBlockReason` (xem chỗ
    // khai báo): chưa tích đồng ý, hoặc CAPTCHA chưa xong.
    if (signupBlockReason) {
      setLocalError(signupBlockReason);
      return;
    }

    // BƯỚC 1: gửi cả thông tin tài khoản để backend băm mật khẩu và cất tạm vào Redis.
    // Chưa có tài khoản nào được tạo ở đây.
    try {
      await sendRegisterOtp(email, password, fullName, consentPayload());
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

  /** Gửi lại mã = chạy lại bước 1, cần một token CAPTCHA mới. */
  const handleResendOtp = async () => {
    setLocalError('');
    // Token CAPTCHA dùng MỘT LẦN: cái đã dùng cho lần gửi đầu bị captcha.reset() xoá ngay
    // sau khi submit. Không có token mới thì payload() trả object rỗng và backend trả 400
    // ("Vui lòng hoàn tất xác minh CAPTCHA") — chặn tại đây để người dùng đọc được câu
    // đúng việc họ cần làm. <OtpForm captcha={captcha}> là nơi hiện ô CAPTCHA để lấy token.
    if (!captcha.isVerified) {
      setLocalError(t(captcha.isReady ? 'auth.captcha.requiredResend' : 'auth.captcha.loading'));
      return;
    }
    try {
      // `consentPayload()` chứ không phải `captcha.payload()`: DTO của backend
      // đòi `acceptedTerms` ở MỌI lần gọi endpoint này, kể cả lần gửi lại mã.
      // Thiếu nó là 400 ngay, mà lúc đó người dùng đang ở màn nhập OTP và câu lỗi
      // sẽ chẳng liên quan gì tới việc họ vừa làm.
      await sendRegisterOtp(email, password, fullName, consentPayload());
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
   * Vì sao các nút OAuth đang bị khoá — chuỗi rỗng nghĩa là không khoá.
   *
   * Tính một lần rồi dùng cho cả `title` của ba nút lẫn câu lỗi khi người dùng
   * cố bấm, để tooltip và thông báo không bao giờ nói hai điều khác nhau.
   *
   * Hai câu khác nhau cho hai tình huống khác nhau: ô xác minh CHƯA HIỆN RA thì
   * bảo người dùng "hãy tích vào ô" là chỉ vào một chỗ trống.
   */
  const captchaBlockReason = captcha.isVerified
    ? ''
    : t(captcha.isReady ? 'auth.captcha.required' : 'auth.captcha.loading');

  /**
   * Toàn bộ lý do trang này chưa cho tạo tài khoản — chuỗi rỗng nghĩa là mở cổng.
   *
   * MỘT BIẾN CHO CẢ HAI ĐIỀU KIỆN, dùng ở cả `title` của ba nút OAuth, cả câu lỗi
   * khi người dùng cố bấm, cả `disabled` của nút submit: tooltip, thông báo và
   * trạng thái nút không bao giờ nói ba điều khác nhau.
   *
   * ĐIỀU KHOẢN XÉT TRƯỚC CAPTCHA. Đây là thứ tự người dùng đọc trên màn hình (ô
   * tích nằm trên ô xác minh), và nó cũng là thứ tự đúng về mặt ý nghĩa: chưa
   * đồng ý thì việc có phải người thật hay không còn chưa cần hỏi tới.
   */
  const signupBlockReason = !acceptedTerms ? t('legal.consent.required') : captchaBlockReason;

  const startOAuth = (provider) =>
    buildOAuthUrl(API_BASE_URL, provider)
      .then((url) => { window.location.href = url; })
      .catch(() => setLocalError(t('login.oauthFailed')));

  const handleSocialRegister = (providerName) => {
    // CÙNG MỘT CÁNH CỔNG với form mật khẩu. Không có nhánh này thì hai nút
    // Google/GitHub là đường vòng bỏ qua toàn bộ CAPTCHA: một cú bấm là
    // rời trang sang nhà cung cấp trong lúc ô xác minh còn đang quay, và cả quãng
    // "chưa tải xong / chưa tích" mà form mật khẩu chặn rất kỹ trở thành vô nghĩa.
    //
    // Nút đã có `disabled` ở JSX rồi vẫn phải chặn lại ở đây: `disabled` chỉ là
    // một thuộc tính DOM — sửa bằng devtools, hay gọi thẳng handler qua React
    // DevTools, là qua được. Chỗ chặn phải nằm ngay trước lệnh điều hướng.
    //
    // Ô ĐỒNG Ý ĐIỀU KHOẢN CŨNG NẰM SAU CỔNG NÀY, và đây là chỗ DUY NHẤT chặn được
    // nó cho luồng OAuth: một cú bấm là rời trang sang nhà cung cấp, không có request
    // nào của mình đi kèm để backend kiểm `acceptedTerms` như ở luồng mật khẩu.
    // Đổi lại, câu ghi chú "tiếp tục nghĩa là bạn đồng ý" ở trang đăng nhập là
    // lớp thứ hai cho những ai tạo tài khoản mới bằng OAuth từ bên đó.
    if (signupBlockReason) {
      setLocalError(signupBlockReason);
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
        {/* Ô đồng ý điều khoản — nửa còn lại của cổng đăng ký, cùng hạng với ô CAPTCHA. Đặt TRÊN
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
          blockReason={signupBlockReason}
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
                className={AUTH_INPUT}
              />
            </div>
          </div>

          {/* Ô CAPTCHA. Tự ẩn khi thiếu VITE_TURNSTILE_SITE_KEY, lúc đó
              captcha.isVerified luôn true nên form vẫn submit được. */}
          <div className="pt-1">
            <TurnstileWidget {...captcha.widgetProps} />
          </div>

          {/* CTA — điểm nhấn DUY NHẤT trong toàn bộ card */}
          <button
            type="submit"
            disabled={isLoading || Boolean(signupBlockReason)}
            title={signupBlockReason || undefined}
            className={AUTH_PRIMARY_BUTTON}
          >
            {/* Nút bị khoá cho tới khi ĐÃ TÍCH ĐỒNG Ý và ô xác minh render xong VÀ
                giải xong (xem `signupBlockReason` + useTurnstile.isVerified). Nhãn
                đổi theo để lý do bị khoá đọc được ngay trên nút, thay vì chỉ là
                một khối xám không giải thích gì; lý do đầy đủ nằm ở `title` và ở
                câu lỗi khi người dùng cố submit. */}
            <span>
              {isLoading
                ? t('register.submitting')
                : !acceptedTerms
                  ? t('legal.consent.cta')
                  : captcha.isReady
                    ? t('register.submit')
                    : t('turnstile.loading')}
            </span>
            <ArrowRight className="w-5 h-5" />
          </button>

        </form>
        <p className={`md:hidden mt-4 text-center text-sm font-medium ${AUTH_MUTED}`}>{loginLink}</p>
        </AuthSplit>
        )}
      </div>
    </AuthBackground>
  );
}
