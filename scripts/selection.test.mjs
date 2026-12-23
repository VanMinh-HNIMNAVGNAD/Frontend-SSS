/** Chọn mục bằng chuột và Ctrl+A — chạy: pnpm test */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';

const { window } = new JSDOM('<div id="card"><span id="name">a</span><button><i id="more"></i></button></div>');
const el = (id) => window.document.getElementById(id);

/** Bấm vào `target` với các phím giữ kèm, trả về danh sách hành động đã gọi. */
async function click(target, modifiers = {}) {
  const { applySelectClick } = await import('../src/utils/selection.js');
  const calls = [];
  applySelectClick({ target, shiftKey: false, ctrlKey: false, metaKey: false, ...modifiers }, 'f1', {
    onSelectOnly: (id) => calls.push(['only', id]),
    onToggleSelect: (id) => calls.push(['toggle', id]),
    onSelectRange: (id) => calls.push(['range', id]),
  });
  return calls;
}

test('bấm thường: chỉ chọn mục đó', async () => {
  assert.deepEqual(await click(el('name')), [['only', 'f1']]);
});

test('Ctrl hoặc ⌘ + bấm: thêm / bớt từng mục', async () => {
  assert.deepEqual(await click(el('name'), { ctrlKey: true }), [['toggle', 'f1']]);
  assert.deepEqual(await click(el('name'), { metaKey: true }), [['toggle', 'f1']]);
});

test('Shift + bấm: chọn cả dải', async () => {
  assert.deepEqual(await click(el('name'), { shiftKey: true }), [['range', 'f1']]);
});

test('bấm vào nút nằm trong thẻ (⋮, sao) không đổi lựa chọn', async () => {
  assert.deepEqual(await click(el('more')), []);
});

test('Ctrl+A / ⌘+A là "chọn tất cả"', async () => {
  const { resolveShortcut } = await import('../src/hooks/useGlobalShortcuts.js');
  const key = (extra) => ({ key: 'a', code: 'KeyA', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...extra });
  assert.equal(resolveShortcut(key({ ctrlKey: true })), 'onSelectAll');
  assert.equal(resolveShortcut(key({ metaKey: true })), 'onSelectAll');
  assert.equal(resolveShortcut(key({})), null);
  assert.equal(resolveShortcut(key({ ctrlKey: true, shiftKey: true })), null);
});
