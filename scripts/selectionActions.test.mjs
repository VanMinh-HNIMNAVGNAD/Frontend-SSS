/** Nút nào hiện trên thanh chọn — chạy: pnpm test */
import assert from 'node:assert/strict';
import { test } from 'node:test';

const mine = (id, extra) => ({ id, ownerId: 'me', ...extra });

async function actions(items, { activeTab = 'my-drive', driveRole = null } = {}) {
    const { getSelectionActions } = await import('../src/utils/selectionActions.js');
    return getSelectionActions(items, { activeTab, currentUserId: 'me', driveRoleOf: () => driveRole });
}

test('một mục của mình: đủ mọi nút', async () => {
    assert.deepEqual(await actions([mine('a')]),
        ['move', 'copy', 'cut', 'download', 'star', 'rename', 'share', 'info', 'delete']);
});

test('nhiều mục: không có đổi tên, chia sẻ, chi tiết', async () => {
    assert.deepEqual(await actions([mine('a'), mine('b')]),
        ['move', 'copy', 'cut', 'download', 'star', 'delete']);
});

test('được chia sẻ quyền xem: chỉ sao chép, tải, chi tiết', async () => {
    const item = { id: 'a', ownerId: 'x', isSharedWithMe: true, sharedRole: 'VIEWER' };
    assert.deepEqual(await actions([item], { activeTab: 'shared-with-me' }), ['copy', 'download', 'info']);
});

test('được chia sẻ quyền sửa: thêm di chuyển, cắt, đổi tên', async () => {
    const item = { id: 'a', ownerId: 'x', isSharedWithMe: true, sharedRole: 'EDITOR' };
    assert.deepEqual(await actions([item], { activeTab: 'shared-with-me' }),
        ['move', 'copy', 'cut', 'download', 'rename', 'info']);
});

test('Bộ nhớ chung: người xem không sửa được; thành viên chỉ chia sẻ mục của mình', async () => {
    const item = { id: 'a', ownerId: 'x', sharedDriveId: 'd' };
    assert.deepEqual(await actions([item], { driveRole: 'VIEWER' }), ['copy', 'download', 'star', 'info']);
    assert.ok(!(await actions([item], { driveRole: 'MEMBER' })).includes('share'));
    assert.ok((await actions([{ ...item, ownerId: 'me' }], { driveRole: 'MEMBER' })).includes('share'));
});

test('Thùng rác và Nội dung rác: khôi phục, xoá vĩnh viễn (MEMBER của drive không được xoá hẳn)', async () => {
    assert.deepEqual(await actions([mine('a')], { activeTab: 'trash' }), ['restore', 'deleteForever']);
    assert.deepEqual(await actions([mine('a')], { activeTab: 'spam' }), ['restore', 'deleteForever']);
    assert.deepEqual(await actions([mine('a', { sharedDriveId: 'd' })], { activeTab: 'trash', driveRole: 'MEMBER' }), ['restore']);
});
