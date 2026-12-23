import { safeSessionStorage } from './safeStorage.js';

/**
 * Buộc lượt đăng nhập Google/GitHub vào ĐÚNG tab đã bấm nút.
 *
 * Không có nó thì kẻ xấu đăng nhập bằng tài khoản của hắn, giữ lại link `/app?oauth_code=…` rồi gửi
 * cho nạn nhân: nạn nhân mở ra là vào tài khoản của hắn mà không biết, và tải tệp riêng của mình lên đó.
 *
 * Cách làm: tab giữ một số bí mật (`nonce`) trong sessionStorage, chỉ gửi đi BĂM của nó (`state`). Lúc
 * đổi mã phải nộp đúng số bí mật — link của người khác thì không có gì để nộp.
 */
const NONCE_KEY = 'driver:oauthNonce';

const base64Url = (bytes) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** Cất số bí mật mới và trả URL để đưa trình duyệt sang nhà cung cấp (`google` | `github`). */
export async function buildOAuthUrl(apiBaseUrl, provider) {
  const nonce = base64Url(crypto.getRandomValues(new Uint8Array(32)));
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce));
  safeSessionStorage.setItem(NONCE_KEY, nonce);
  return `${apiBaseUrl}/auth/${provider}?state=${base64Url(new Uint8Array(digest))}`;
}

/** Body cho `POST /auth/oauth/exchange` từ URL quay về. Số bí mật dùng một lần, đọc là xoá. */
export function takeOAuthExchangeBody(params) {
  const code = params.get('oauth_code');
  const nonce = safeSessionStorage.getItem(NONCE_KEY) || '';
  safeSessionStorage.removeItem(NONCE_KEY);
  // `oauth_state` vắng = backend bản cũ (chưa biết `nonce`, và từ chối trường lạ). Backend mới luôn
  // đòi `nonce`, nên một link giả bỏ `oauth_state` đi cũng không đổi được mã.
  return params.has('oauth_state') ? { code, nonce } : { code };
}
