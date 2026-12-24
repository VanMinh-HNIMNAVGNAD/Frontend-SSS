/** Sáng/tối phải liền mạch giữa trong app và các trang chưa đăng nhập — chạy: pnpm test */
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { JSDOM } from 'jsdom';

const page = '<meta name="theme-color" content="#f8fafd" media="(prefers-color-scheme: light)">'
  + '<meta name="theme-color" content="#131314" media="(prefers-color-scheme: dark)">';
globalThis.window = new JSDOM(page, { url: 'https://app.test/' }).window;
globalThis.document = window.document;
globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 0);
globalThis.cancelAnimationFrame = clearTimeout;
const { localStorage } = window;
const { getThemeMode, setThemeMode, syncThemeMode } = await import('../src/hooks/useTheme.js');

const signIn = (sub) => {
  localStorage.setItem('accessToken', `h.${Buffer.from(JSON.stringify({ sub })).toString('base64url')}.s`);
  syncThemeMode();
};
const signOut = () => {
  localStorage.removeItem('accessToken');
  syncThemeMode();
};
const isDark = () => document.documentElement.classList.contains('dark');

beforeEach(() => {
  localStorage.clear();
  syncThemeMode();
});

test('đăng xuất: trang đăng nhập giữ giao diện vừa dùng trong app', () => {
  signIn('A');
  setThemeMode('dark');
  signOut();
  assert.equal(getThemeMode(), 'dark');
  assert.ok(isDark());
});

test('tài khoản đã chọn từ bản cũ cũng được giữ khi đăng xuất', () => {
  localStorage.setItem('driveR_settings_theme:A', 'dark');
  signIn('A');
  signOut();
  assert.ok(isDark());
});

test('giao diện của A không thành lựa chọn của B', () => {
  signIn('A');
  setThemeMode('dark');
  signOut();
  signIn('B');
  assert.equal(getThemeMode(), 'system');
  signOut();
  signIn('A');
  assert.equal(getThemeMode(), 'dark');
});

test('màu thanh trình duyệt theo giao diện đang hiện, không theo hệ điều hành', () => {
  const colors = () => [...document.querySelectorAll('meta[name="theme-color"]')].map((m) => m.content);
  signIn('A');
  setThemeMode('dark');
  assert.deepEqual(colors(), ['#131314', '#131314']);
  setThemeMode('light');
  assert.deepEqual(colors(), ['#f8fafd', '#f8fafd']);
});
