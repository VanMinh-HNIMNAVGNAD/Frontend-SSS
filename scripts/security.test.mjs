/**
 * Kiểm các chốt bảo mật của frontend — chạy: pnpm test
 *
 * Mỗi bài ở đây ứng với một đường tấn công có thật (tệp do người khác gửi, link do người khác gửi, máy
 * dùng chung). Sửa giao diện mà làm đỏ bài nào thì đừng nới bài đó: đọc docblock của module tương ứng.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://app.test/', pretendToBeVisual: true });
for (const key of ['window', 'document', 'DOMParser', 'Node', 'Element', 'HTMLElement', 'XMLSerializer', 'NodeFilter', 'DocumentFragment'])
  globalThis[key] = key === 'window' ? dom.window : dom.window[key];
// `docx-preview` đo khung hình VML ở khung vẽ kế tiếp; jsdom không vẽ gì nên bỏ qua.
globalThis.requestAnimationFrame = () => 0;

const read = (path) => readFileSync(new URL(path, import.meta.url));

test('DOCX: HTML nhúng trong tệp (altChunk) không được dựng thành khung chạy script', async () => {
  const { renderDocxSafely } = await import('../src/utils/safeDocx.js');
  const host = document.createElement('div');
  document.body.append(host);
  await renderDocxSafely(read('./fixtures/altchunk.docx'), host);

  const { shadowRoot } = host.firstElementChild;
  assert.match(shadowRoot.textContent, /hello/, 'phần chữ của tài liệu vẫn phải hiện');
  assert.equal(shadowRoot.querySelectorAll('iframe, object, embed, script, frame').length, 0);
});

test('DOCX: CSS soạn trong tệp bị nhốt trong shadow root, không phủ được giao diện app', async () => {
  const { renderDocxSafely } = await import('../src/utils/safeDocx.js');
  const host = document.createElement('div');
  document.body.append(host);
  await renderDocxSafely(read('./fixtures/css-breakout.docx'), host);

  assert.match(host.firstElementChild.shadowRoot.innerHTML, /GIA_MAO/, 'tệp mẫu phải thật sự mang CSS tấn công');
  assert.doesNotMatch(document.documentElement.outerHTML, /GIA_MAO/, 'CSS của tệp không được nằm trong trang');
  assert.equal(host.style.contain, 'layout paint', 'position: fixed trong tệp phải bị nhốt trong khung');

  await renderDocxSafely(read('./fixtures/altchunk.docx'), host);
  assert.equal(host.childElementCount, 1, 'mở tệp khác thì thay, không nối đuôi');
});

test('DOCX: phần tử chạy được lọt vào bằng đường khác cũng bị gỡ', async () => {
  const { stripActiveContent } = await import('../src/utils/safeDocx.js');
  const host = document.createElement('div');
  host.innerHTML = '<p onclick="x()">a</p><iframe srcdoc="x"></iframe><object></object><embed><base href="//evil"><a href="javascript:x()">b</a>';
  stripActiveContent(host);
  assert.equal(host.innerHTML, '<p>a</p><a>b</a>');
});

test('Markdown: tệp của người khác không mượn được class/id của app để giả giao diện', async () => {
  const { renderMarkdownSafe } = await import('../src/utils/safeMarkdown.js');
  const html = renderMarkdownSafe('<div class="fixed inset-0 z-50" id="root" style="top:0">x</div>\n\n<img src=x onerror=alert(1)>');
  assert.doesNotMatch(html, /class=|id=|style=|onerror/);
  assert.match(html, /x<\/div>/);
});

test('OAuth: state là băm của một số bí mật chỉ tab này giữ, dùng một lần', async () => {
  const { buildOAuthUrl, takeOAuthExchangeBody } = await import('../src/utils/oauthState.js');
  const url = new URL(await buildOAuthUrl('https://api.test/api/v1', 'google'));
  assert.equal(url.pathname, '/api/v1/auth/google');
  const state = url.searchParams.get('state');

  const back = new URLSearchParams({ oauth_code: 'c1', oauth_state: state });
  const body = takeOAuthExchangeBody(back);
  assert.equal(body.code, 'c1');
  assert.match(body.nonce, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(createHash('sha256').update(body.nonce).digest('base64url'), state);

  // Link `?oauth_code=` do kẻ khác gửi: tab này không có số bí mật nào để nộp.
  assert.equal(takeOAuthExchangeBody(back).nonce, '');
  // Backend bản cũ không trả `oauth_state` và từ chối trường lạ.
  assert.deepEqual(takeOAuthExchangeBody(new URLSearchParams({ oauth_code: 'c2' })), { code: 'c2' });
});

test('Đăng xuất hỏng giữa chừng được nhớ lại và làm tiếp tới khi xong', async () => {
  const p = await import('../src/utils/pendingLogout.js');
  const calls = [];
  const failing = async (arg) => { calls.push(arg); throw new Error('mất mạng'); };
  const working = async (arg) => { calls.push(arg); };

  assert.equal(await p.completePendingLogout(failing), true, 'không nợ gì thì không gọi');
  assert.equal(calls.length, 0);

  p.markPendingLogout('u1');
  assert.equal(await p.completePendingLogout(failing), false);
  assert.equal(p.hasPendingLogout(), true);

  // Hai chỗ cùng gọi (trang + context) chỉ ra MỘT lượt.
  calls.length = 0;
  assert.deepEqual(await Promise.all([p.completePendingLogout(working), p.completePendingLogout(working)]), [true, true]);
  assert.deepEqual(calls, [{ userId: 'u1' }]);
  assert.equal(p.hasPendingLogout(), false);

  // Nợ "đăng xuất hết" không bị một lượt đăng xuất lẻ sau đó thu hẹp lại.
  p.markPendingLogout();
  p.markPendingLogout('u1');
  calls.length = 0;
  await p.completePendingLogout(working);
  assert.deepEqual(calls, [undefined]);

  // Người mới đăng nhập mà nợ vẫn chưa trả được: nợ của NGƯỜI KHÁC còn nguyên, nợ đụng tới phiên mới thì bỏ.
  p.markPendingLogout('u1');
  p.dropDebtsOf('u2');
  assert.equal(p.hasPendingLogout(), true);
  p.dropDebtsOf('u1');
  assert.equal(p.hasPendingLogout(), false);
  p.markPendingLogout();
  p.dropDebtsOf('u2');
  assert.equal(p.hasPendingLogout(), false);
});

test('Mất mạng lúc mở app không đăng xuất người dùng; phiên chết thật thì có', async () => {
  const { isTransientSessionError } = await import('../src/utils/sessionError.js');
  for (const status of [undefined, 401, 408, 429, 500, 503]) assert.equal(isTransientSessionError({ status }, true), true, String(status));
  // Interceptor đã xoá token ⇒ nó đã kết luận phiên chết.
  assert.equal(isTransientSessionError({ status: 401 }, false), false);
  assert.equal(isTransientSessionError({ status: 403 }, true), false);
  assert.equal(isTransientSessionError({ status: 404 }, true), false);
  assert.equal(isTransientSessionError({ sessionMismatch: true }, true), false);
});

test('Đăng xuất xoá phiên tải lên dở (URL tải lên là một chìa khoá) — đúng người rời đi', async () => {
  const { CHUNK_STATE_PREFIX, clearChunkRecords } = await import('../src/utils/chunkRecords.js');
  const { localStorage } = window;
  const seed = () => ['u1_a', 'u1_b', 'u2_c'].forEach((k) => localStorage.setItem(CHUNK_STATE_PREFIX + k, '{}'));
  localStorage.setItem('khac', '1');
  const left = () => Object.keys(localStorage).filter((k) => k.startsWith(CHUNK_STATE_PREFIX)).sort();

  seed();
  clearChunkRecords('u1');
  assert.deepEqual(left(), [`${CHUNK_STATE_PREFIX}u2_c`]);
  seed();
  clearChunkRecords();
  assert.deepEqual(left(), []);
  assert.equal(localStorage.getItem('khac'), '1');
});

test('CSP: chỉ script của app và Turnstile được chạy; nginx cùng chính sách với Vercel', () => {
  const headers = JSON.parse(read('../vercel.json')).headers.find((h) => h.source === '/(.*)').headers;
  const csp = headers.find((h) => h.key === 'Content-Security-Policy').value;
  const directives = Object.fromEntries(csp.split(';').map((d) => d.trim().split(/\s+/)).map(([k, ...v]) => [k, v]));

  assert.deepEqual(directives['script-src'], ["'self'", "'wasm-unsafe-eval'", 'https://challenges.cloudflare.com']);
  assert.deepEqual(directives['default-src'], ["'self'"]);
  assert.deepEqual(directives['object-src'], ["'none'"]);
  assert.deepEqual(directives['base-uri'], ["'none'"]);
  assert.deepEqual(directives['frame-ancestors'], ["'none'"]);
  assert.deepEqual(directives['frame-src'], ['https://challenges.cloudflare.com']);
  assert.ok(!directives['connect-src'].some((v) => v === '*' || v === 'https:'), 'connect-src phải là danh sách hẹp');

  assert.ok(read('../nginx.conf').toString().includes(csp), 'nginx.conf lệch với vercel.json');
});
