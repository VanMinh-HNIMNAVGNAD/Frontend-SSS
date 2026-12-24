import { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Lock, Envelope as Mail, ArrowRight, ArrowLeft, CircleNotch as Loader2, X } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import AuthBackground from '../components/ui/AuthBackground';
import TurnstileWidget from '../components/security/TurnstileWidget';
import useTurnstile from '../hooks/useTurnstile';
import { TURNSTILE_ACTIONS } from '../constants/turnstile';
import { API_BASE_URL } from '../constants/api';
import OtpForm from '../components/security/OtpForm';
import { LegalNotice } from '../components/security/LegalConsent';
import { isPersistentStorageBlocked } from '../utils/safeStorage';
import { buildOAuthUrl } from '../utils/oauthState';
import { ACCOUNT_NOT_SIGNED_IN_CODE } from '../services/api';
import { AccountAvatar } from '../components/layout/AccountSwitcher';
import {
  AUTH_CARD, AUTH_LABEL, AUTH_INPUT, AUTH_INPUT_ICON, AUTH_DIVIDER_LINE, AUTH_DIVIDER_TEXT,
  AUTH_PRIMARY_BUTTON, AUTH_MUTED, AUTH_LINK,
} from '../components/ui/authStyles';
import AuthError from '../components/ui/AuthError';
import AuthSplit from '../components/ui/AuthSplit';
import SocialAuthButtons from '../components/security/SocialAuthButtons';

export default function LoginPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const {
    login, verifyLoginOtp, isLoading, error: authError, user,
    signedInAccounts, refreshSignedInAccounts, switchAccount, signOutAccount,
    logoutPending, settlePendingLogout,
  } = useAuth();
  const location = useLocation();

  // `?mode=add` (##89): đang dùng một tài khoản và muốn đăng nhập THÊM một tài khoản nữa — tài
  // khoản hiện tại vẫn giữ đăng nhập trên trình duyệt này. `?email=` điền sẵn khi mời đăng nhập
  // lại đúng một tài khoản có phiên vừa hết hạn.
  const isAddMode = new URLSearchParams(location.search).get('mode') === 'add';
  const [email, setEmail] = useState(() => new URLSearchParams(location.search).get('email') || '');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState('');

  // Màn CHỌN TÀI KHOẢN: phiên đang dùng đã hết (hoặc vừa đăng xuất một tài khoản) nhưng trình
  // duyệt còn tài khoản khác đang đăng nhập — vào thẳng được, không cần mật khẩu + OTP.
  // Còn nợ đăng xuất (xem utils/pendingLogout.js) thì KHÔNG hiện: tài khoản vừa rời vẫn vào được.
  const showChooser = !isAddMode && !user && !logoutPending;
  useEffect(() => {
    if (showChooser) refreshSignedInAccounts();
  }, [showChooser, refreshSignedInAccounts]);
  const chooserAccounts = showChooser && Array.isArray(signedInAccounts) ? signedInAccounts : [];
  const [chooserBusyId, setChooserBusyId] = useState(null);

  const handleChooseAccount = async (account) => {
    setLocalError('');
    setChooserBusyId(account.id);
    try {
      await switchAccount(account.id); // thành công là trang tải lại vào /app
    } catch (err) {
      setChooserBusyId(null);
      if (err?.errorCode === ACCOUNT_NOT_SIGNED_IN_CODE) {
        // Phiên đó cũng đã hết: mời đăng nhập lại ĐÚNG tài khoản ấy bằng form bên dưới.
        setEmail(account.email);
        setLocalError(t('account.switch.expired', { email: account.email }));
        refreshSignedInAccounts();
      } else {
        setLocalError(t('account.switch.failed', { reason: err?.message || t('common.genericError') }));
      }
    }
  };

  const handleRemoveAccount = async (account) => {
    setLocalError('');
    setChooserBusyId(account.id);
    try {
      await signOutAccount(account.id);
    } catch (err) {
      setLocalError(t('account.switch.failed', { reason: err?.message || t('common.genericError') }));
    } finally {
      setChooserBusyId(null);
    }
  };

  // Token CAPTCHA của form này. `action` phải đúng TURNSTILE_ACTIONS.LOGIN ('login'):
  // backend sẽ đối chiếu nhãn này khi bật `expectedAction`, lệch một chữ là mọi lần
  // đăng nhập trượt với `action-mismatch`. Xem constants/turnstile.js.
  const captcha = useTurnstile({ action: TURNSTILE_ACTIONS.LOGIN });

  // Bước đang đứng: 'credentials' (email+mật khẩu+CAPTCHA) → 'otp' (mã 6 số).
  // Backend chỉ phát phiên ở bước 'otp', nên state này thuần tuý là chuyện hiển thị.
  const [step, setStep] = useState('credentials');

  // Đọc query param ?error= khi bị đưa về đây kèm một lý do:
  //   • oauth_cancelled        — người dùng tự bấm "Huỷ" ở hộp thoại của nhà cung cấp.
  //     KHÔNG phải sự cố, nên câu chữ không được nói "thất bại";
  //   • oauth_no_email         — nhà cung cấp không trả về email (GitHub cho phép giấu
  //     email trong cài đặt riêng tư). Thử lại bao nhiêu lần cũng vậy, nên câu chữ
  //     phải chỉ sang cách đăng nhập khác;
  //   • oauth_email_unverified — có email nhưng nhà cung cấp chưa xác minh cái nào. Backend
  //     không gộp tài khoản theo email chưa xác minh (đó là đường chiếm tài khoản người
  //     khác), nên câu chữ chỉ cách tự gỡ: xác minh email bên GitHub/Google rồi thử lại;
  //   • oauth_failed           — nhà cung cấp OAuth từ chối (bước 1);
  //   • oauth_exchange_failed  — mã đổi phiên hết hạn hoặc đã dùng (bước 2). Xảy ra khi
  //     người dùng bấm F5 ở trang vừa quay về, hoặc để tab đó quá 60 giây;
  //   • oauth_unavailable      — backend không phát được mã vì Redis đang chết. Đây là lỗi
  //     hạ tầng, không phải lỗi của người dùng, nên câu chữ phải nói "thử lại sau";
  //   • account_locked         — tài khoản bị khoá (`isActive = false`). Bắt buộc phải hiện:
  //     trước đây người bị khoá đăng nhập OAuth thì vào được /app một nhịp rồi bị đá ra
  //     không lời nào, nên họ thử đi thử lại mãi mà không biết chuyện gì đang xảy ra;
  //   • device_banned          — thiết bị hoặc IP bị cấm vĩnh viễn vì vi phạm lần 2 chính
  //     sách nội dung bạo lực của AI. Mọi request đều 403, nên nói luôn là thử lại vô ích.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const reason = params.get('error');
    if (reason === 'oauth_cancelled') {
      setLocalError(t('login.oauthCancelled'));
    } else if (reason === 'oauth_no_email') {
      setLocalError(t('login.oauthNoEmail'));
    } else if (reason === 'oauth_email_unverified') {
      setLocalError(t('login.oauthEmailUnverified'));
    } else if (reason === 'oauth_failed') {
      setLocalError(t('login.oauthFailed'));
    } else if (reason === 'oauth_exchange_failed') {
      setLocalError(t('login.oauthExpired'));
    } else if (reason === 'oauth_unavailable') {
      setLocalError(t('login.oauthUnavailable'));
    } else if (reason === 'account_locked') {
      setLocalError(t('login.accountLocked'));
    } else if (reason === 'device_banned') {
      setLocalError(t('login.deviceBanned'));
    }
    // Xoá tài khoản xong thì trang được TẢI LẠI về đây (xem `AuthContext.endSession`), nên
    // toast của modal xoá không sống được — báo lại ở đây. `id` cố định: StrictMode chạy
    // effect hai lần thì vẫn chỉ một toast.
    if (params.get('notice') === 'account_deleted') {
      toast.success(t('profile.delete.done'), { id: 'account-deleted' });
    }
  }, [location.search, t]);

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

    // Chặn sớm cho đỡ tốn một vòng gọi API chắc chắn 400. Đây CHỈ là tiện ích
    // giao diện — lớp chặn thật nằm ở backend, nơi token được đem hỏi Cloudflare.
    //
    // Hai câu khác nhau vì hai tình huống khác nhau: ô xác minh CHƯA HIỆN RA thì
    // bảo người dùng "hãy tích vào ô" là chỉ vào một chỗ trống.
    if (!captcha.isVerified) {
      setLocalError(t(captcha.isReady ? 'auth.captcha.required' : 'auth.captcha.loading'));
      return;
    }

    try {
      // `payload()` trả `{ captchaToken }`, hoặc object rỗng khi CAPTCHA bị tắt vì
      // thiếu VITE_TURNSTILE_SITE_KEY (khi đó backend sẽ từ chối — fail-closed).
      const result = await login(email, password, captcha.payload());

      // Mật khẩu đúng mới là yếu tố thứ nhất: backend đã gửi mã và chưa phát phiên nào.
      if (result?.requiresOtp) {
        setStep('otp');
        return;
      }

      // Backend bản cũ chưa bật OTP thì đăng nhập xong ngay tại đây.
      navigate('/app');
    } catch (err) {
      console.error('Đăng nhập thất bại:', err);
    } finally {
      // BẮT BUỘC, kể cả khi đăng nhập hỏng: token Turnstile dùng MỘT LẦN. Không
      // reset thì lần bấm thứ hai gửi lại token đã chết và người dùng nhận lỗi
      // 'timeout-or-duplicate' chẳng liên quan gì tới việc họ vừa làm.
      captcha.reset();
    }
  };

  /**
   * NÉM tiếp lỗi ra ngoài thay vì nuốt: `OtpForm` cần biết để lắc đỏ và xoá ô nhập. Câu lỗi
   * thật (mã sai / hết hạn / còn mấy lượt) đã nằm ở `authError` do AuthContext đặt.
   */
  const handleVerifyOtp = async (otp) => {
    setLocalError('');
    await verifyLoginOtp(email, otp);
  };

  /**
   * Gửi lại mã = chạy lại BƯỚC 1, vì mã đăng nhập chỉ được phát sau khi mật khẩu đúng.
   * Cần một token CAPTCHA mới: token cũ đã bị Cloudflare ghi nhận là đã dùng.
   */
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
      await login(email, password, captcha.payload());
    } catch (err) {
      console.error('Gửi lại mã thất bại:', err);
    } finally {
      captcha.reset();
    }
  };

  const handleBackToCredentials = () => {
    setStep('credentials');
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

  const startOAuth = (provider) =>
    buildOAuthUrl(API_BASE_URL, provider)
      .then((url) => { window.location.href = url; })
      .catch(() => setLocalError(t('login.oauthFailed')));

  const handleSocialLogin = (providerName) => {
    // CÙNG MỘT CÁNH CỔNG với form mật khẩu. Không có nhánh này thì hai nút
    // Google/GitHub là đường vòng bỏ qua toàn bộ CAPTCHA: một cú bấm là
    // rời trang sang nhà cung cấp trong lúc ô xác minh còn đang quay, và cả quãng
    // "chưa tải xong / chưa tích" mà form mật khẩu chặn rất kỹ trở thành vô nghĩa.
    //
    // Nút đã có `disabled` ở JSX rồi vẫn phải chặn lại ở đây: `disabled` chỉ là
    // một thuộc tính DOM — sửa bằng devtools, hay gọi thẳng handler qua React
    // DevTools, là qua được. Chỗ chặn phải nằm ngay trước lệnh điều hướng.
    if (captchaBlockReason) {
      setLocalError(captchaBlockReason);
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

  return (
    <AuthBackground>
      {/* Auth Card */}
      <div className={AUTH_CARD}>
        {step === 'otp' ? (
          <OtpForm
            title={t('login.otpTitle')}
            email={email}
            onSubmit={handleVerifyOtp}
            onResend={handleResendOtp}
            captcha={captcha}
            onBack={handleBackToCredentials}
            onSuccess={() => navigate('/app')}
            isLoading={isLoading}
            error={displayError}
            submitLabel={t('login.submit')}
            successMessage={t('login.success')}
          />
        ) : (
        <AuthSplit
          title={isAddMode ? t('login.add.title') : t('login.title')}
          divider={t('login.orEmail')}
          aside={
        <>
        {isAddMode && user && (
          <p className={`-mt-2 text-center md:text-left text-sm ${AUTH_MUTED}`}>
            {t('login.add.subtitle', { email: user.email })}
          </p>
        )}

        {/* Tài khoản còn đăng nhập trên trình duyệt này (##89) */}
        {chooserAccounts.length > 0 && (
          <div>
            <p className={`mb-2 text-[13px] font-medium ${AUTH_MUTED}`}>
              {t('login.chooser.title')}
            </p>
            <ul className="space-y-2">
              {chooserAccounts.map((account) => (
                <li
                  key={account.id}
                  className="flex items-center rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.04] hover:border-slate-400 dark:hover:border-white/30 transition"
                >
                  <button
                    type="button"
                    onClick={() => handleChooseAccount(account)}
                    disabled={Boolean(chooserBusyId)}
                    aria-label={t('login.chooser.continueAs', { email: account.email })}
                    className="flex-1 min-w-0 flex items-center gap-3 px-3 py-2.5 text-left cursor-pointer disabled:cursor-wait"
                  >
                    <AccountAvatar account={account} className="w-9 h-9 text-sm" />
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {account.fullName || account.email}
                      </span>
                      <span className={`block text-xs truncate ${AUTH_MUTED}`}>{account.email}</span>
                    </span>
                    {chooserBusyId === account.id && <Loader2 className="w-4 h-4 animate-spin text-blue-500 shrink-0" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveAccount(account)}
                    disabled={Boolean(chooserBusyId)}
                    title={t('login.chooser.remove', { email: account.email })}
                    aria-label={t('login.chooser.remove', { email: account.email })}
                    className="p-2 mr-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition cursor-pointer disabled:cursor-wait"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="relative mt-6">
              <div className="absolute inset-0 flex items-center">
                <div className={AUTH_DIVIDER_LINE} />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className={AUTH_DIVIDER_TEXT}>{t('login.chooser.other')}</span>
              </div>
            </div>
          </div>
        )}

        <SocialAuthButtons
          onSelect={handleSocialLogin}
          blockReason={captchaBlockReason}
          labels={{ Google: t('login.oauth.google'), GitHub: t('login.oauth.github') }}
        />

        {/*
          Điều khoản + Quyền riêng tư phải TIẾP CẬN ĐƯỢC TỪ LUỒNG ĐĂNG NHẬP —
          mọi nhà cung cấp OAuth đều đòi vậy khi xét duyệt, và đó cũng là chỗ hợp
          lý nhất để người dùng tìm chúng: họ đến trang này thường xuyên hơn trang
          đăng ký nhiều.

          KHÔNG có ô tích ở đây, chỉ một câu ghi chú. Người đăng nhập đã đồng ý
          từ lần đăng ký; bắt tích lại mỗi lần vào là làm phiền mà không thêm
          được gì. Nhưng ba nút OAuth trên trang này TẠO ĐƯỢC tài khoản mới cho
          người chưa có (AuthService.validateOAuthUser), nên câu "tiếp tục nghĩa
          là bạn đồng ý" ở đây không phải câu trang trí — nó là hình thức đồng ý
          cho đúng nhóm người đó. Xem components/security/LegalConsent.jsx.
        */}
        <LegalNotice />
        </>
          }
        >
        <AuthError className="mb-5">{displayError}</AuthError>

        {logoutPending && (
          <div role="alert" className="mb-5 flex items-center gap-3 rounded-xl bg-[var(--tone-warn-soft)] px-4 py-3 text-xs font-medium text-[var(--tone-warn)]">
            <span className="flex-1">{t('login.logoutPending')}</span>
            <button type="button" onClick={settlePendingLogout} className="shrink-0 font-semibold underline cursor-pointer">
              {t('common.retry')}
            </button>
          </div>
        )}

        {/* Trình duyệt chặn dữ liệu trang: đăng nhập vẫn được, nhưng F5 là mất phiên. Nói
            trước để người dùng không tưởng app tự đăng xuất họ. */}
        {isPersistentStorageBlocked() && (
          <div className="mb-5 rounded-xl bg-[var(--tone-warn-soft)] px-4 py-3 text-xs font-medium text-[var(--tone-warn)]">
            {t('crash.storageBlocked')}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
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
            disabled={isLoading || !captcha.isVerified}
            className={AUTH_PRIMARY_BUTTON}
          >
            {/* Nút bị khoá cho tới khi ô xác minh render xong VÀ giải xong (xem
                useTurnstile.isVerified). Nhãn đổi theo để lý do bị khoá đọc được
                ngay trên nút, thay vì chỉ là một khối xám không giải thích gì. */}
            <span>
              {isLoading
                ? t('login.submitting')
                : captcha.isReady
                  ? t('login.submit')
                  : t('turnstile.loading')}
            </span>
            <ArrowRight className="w-5 h-5" />
          </button>

          <div className={`flex flex-wrap items-center justify-center md:justify-between gap-x-4 gap-y-2 text-sm font-medium ${AUTH_MUTED}`}>
            {isAddMode && user && (
              <div className="w-full text-center md:text-left">
                <Link
                  to="/app"
                  className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:underline"
                >
                  <ArrowLeft className="w-4 h-4" />
                  {t('login.add.back', { email: user.email })}
                </Link>
              </div>
            )}
            <div>
              <Link to="/forgot-password" className="text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:underline">
                {t('login.forgotPassword')}
              </Link>
            </div>
            <div>
              {t('login.noAccount')}{' '}
              <Link to="/register" className={AUTH_LINK}>
                {t('login.registerNow')}
              </Link>
            </div>
          </div>
        </form>
        </AuthSplit>
        )}
      </div>
    </AuthBackground>
  );
}
