/** Cử chỉ trên thẻ / hàng (chuột và cảm ứng) — chạy: pnpm test */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';

const { window } = new JSDOM('<div id="card"><span id="name">a</span><button><i id="more"></i></button></div>');
const el = (id) => window.document.getElementById(id);

async function setup(t, state = {}) {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { createItemGestures } = await import('../src/utils/itemGestures.js');
    const calls = [];
    const gestures = createItemGestures();
    const item = { selected: false, active: false, ...state };
    gestures.setOptions({
        id: 'f1',
        get isSelected() { return item.selected; },
        isSelectionActive: () => item.active,
        onOpen: () => calls.push('open'),
        onContextMenu: () => calls.push('menu'),
        onSelectOnly: () => calls.push('only'),
        onToggleSelect: () => calls.push('toggle'),
        onSelectRange: () => calls.push('range'),
    });

    const h = gestures.handlers;
    const event = (extra) => ({
        target: el('name'), isPrimary: true, clientX: 0, clientY: 0,
        shiftKey: false, ctrlKey: false, metaKey: false,
        preventDefault() {}, stopPropagation() {}, ...extra,
    });
    const down = (pointerType, extra) => h.onPointerDown(event({ pointerType, ...extra }));
    const fire = (name, extra) => h[name](event(extra));
    const hold = (ms = 500) => t.mock.timers.tick(ms);
    const tap = (pointerType = 'touch') => { down(pointerType); fire('onPointerUp'); fire('onClick'); };
    return { calls, down, fire, hold, tap };
}

test('chạm một lần khi chưa chọn gì: mở', async (t) => {
    const { calls, tap } = await setup(t);
    tap();
    assert.deepEqual(calls, ['open']);
});

test('nhấn giữ: chọn mục, thả tay không mở', async (t) => {
    const { calls, down, fire, hold } = await setup(t);
    down('touch'); hold(); fire('onPointerUp'); fire('onClick');
    assert.deepEqual(calls, ['toggle']);
});

test('đang chọn: chạm để thêm / bỏ từng mục', async (t) => {
    const { calls, tap } = await setup(t, { active: true });
    tap();
    assert.deepEqual(calls, ['toggle']);
});

test('nhấn giữ lên mục đã chọn không bỏ chọn nó', async (t) => {
    const { calls, down, hold } = await setup(t, { selected: true, active: true });
    down('touch'); hold();
    assert.deepEqual(calls, []);
});

test('ngón tay di chuyển (cuộn trang) hoặc trình duyệt huỷ cử chỉ: không chọn', async (t) => {
    const { calls, down, fire, hold } = await setup(t);
    down('touch'); fire('onPointerMove', { clientY: 30 }); hold();
    down('touch'); fire('onPointerCancel'); hold();
    assert.deepEqual(calls, []);
});

test('ngón tay rung nhẹ vẫn tính là nhấn giữ', async (t) => {
    const { calls, down, fire, hold } = await setup(t);
    down('touch'); fire('onPointerMove', { clientX: 4, clientY: 4 }); hold();
    assert.deepEqual(calls, ['toggle']);
});

test('nhấn giữ lên nút ⋮ / sao không chọn mục', async (t) => {
    const { calls, down, hold } = await setup(t);
    down('touch', { target: el('more') }); hold();
    assert.deepEqual(calls, []);
});

test('cảm ứng: menu chuột phải của trình duyệt bị chặn, chạm đúp không mở', async (t) => {
    const { calls, down, fire } = await setup(t);
    down('touch'); fire('onContextMenu'); fire('onDoubleClick');
    assert.deepEqual(calls, ['toggle'], 'menu đến trước hẹn giờ thì vẫn tính là nhấn giữ');
});

test('chuột: bấm để chọn, bấm đúp để mở, chuột phải mở menu, giữ lâu không làm gì', async (t) => {
    const { calls, down, fire, hold, tap } = await setup(t);
    tap('mouse');
    fire('onDoubleClick');
    down('mouse'); hold(); fire('onContextMenu');
    assert.deepEqual(calls, ['only', 'open', 'menu']);
});
