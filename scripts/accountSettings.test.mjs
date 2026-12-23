/** Cài đặt giao diện lưu theo từng tài khoản — chạy: pnpm test */
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { JSDOM } from 'jsdom';

globalThis.window = new JSDOM('', { url: 'https://app.test/' }).window;
const { localStorage } = window;
const { accountSettingKey, readAccountSetting, writeAccountSetting } = await import('../src/utils/accountSettings.js');

const LANG = 'driveR_settings_language';

/** Token giả: chỉ phần payload được đọc (utils/jwt.js). */
const signIn = (sub) =>
  localStorage.setItem('accessToken', `h.${Buffer.from(JSON.stringify({ sub })).toString('base64url')}.s`);
const signOut = () => localStorage.removeItem('accessToken');

beforeEach(() => localStorage.clear());

test('A đổi sang tiếng Anh thì B vẫn giữ nguyên, và ngược lại', () => {
  signIn('A');
  writeAccountSetting(LANG, 'en');
  signIn('B');
  assert.equal(readAccountSetting(LANG), null, 'B chưa chọn gì thì về mặc định');
  writeAccountSetting(LANG, 'vi');
  signIn('A');
  assert.equal(readAccountSetting(LANG), 'en');
});

test('lựa chọn của tài khoản không lộ ra màn đăng nhập', () => {
  signIn('A');
  writeAccountSetting(LANG, 'en');
  signOut();
  assert.equal(readAccountSetting(LANG), null);
});

test('khoá chung của bản cũ thuộc về tài khoản đang dùng, tài khoản khác không nhận', () => {
  localStorage.setItem(LANG, 'en');
  signIn('A');
  assert.equal(readAccountSetting(LANG), 'en');
  assert.equal(localStorage.getItem(LANG), null);
  signIn('B');
  assert.equal(readAccountSetting(LANG), null);
  signIn('A');
  assert.equal(readAccountSetting(LANG), 'en');
});

test('chọn lúc chưa đăng nhập: tài khoản chưa từng chọn được mang theo, đã chọn rồi thì không bị đè', () => {
  signIn('A');
  writeAccountSetting(LANG, 'vi');
  signOut();
  writeAccountSetting(LANG, 'en');
  signIn('B');
  assert.equal(readAccountSetting(LANG), 'en');
  signIn('A');
  assert.equal(readAccountSetting(LANG), 'vi');

  // Đã mang theo rồi thì là của B: khách đổi lại sau đó không kéo B theo.
  signOut();
  writeAccountSetting(LANG, 'vi');
  signIn('B');
  assert.equal(readAccountSetting(LANG), 'en');
});

test('khoá mang id tài khoản đang đăng nhập', () => {
  signIn('A');
  assert.equal(accountSettingKey(LANG), `${LANG}:A`);
  signOut();
  assert.equal(accountSettingKey(LANG), `${LANG}:guest`);
});
