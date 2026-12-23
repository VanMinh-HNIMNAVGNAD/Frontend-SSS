/**
 * Nút nào hiện trên thanh chọn, theo đúng thứ tự hiển thị. Cùng luật quyền với menu chuột phải
 * (ContextMenu.jsx): một nút chỉ hiện khi MỌI mục đang chọn cho phép.
 */
export function getSelectionActions(items, { activeTab, currentUserId, driveRoleOf }) {
    const roleOf = (item) => (item.sharedDriveId ? driveRoleOf(item.sharedDriveId) : null);

    if (activeTab === 'trash' || activeTab === 'spam') {
        const canDeleteForever = items.every((item) => [null, undefined, 'ADMIN'].includes(roleOf(item)));
        return canDeleteForever ? ['restore', 'deleteForever'] : ['restore'];
    }

    const isForeign = (item) => item.isSharedWithMe || activeTab === 'shared-with-me';
    const isViewer = (item) => roleOf(item) === 'VIEWER';
    const canEdit = items.every((item) => (!isForeign(item) || item.sharedRole === 'EDITOR') && !isViewer(item));
    const canTrash = items.every((item) => !isForeign(item) && !isViewer(item));
    // MEMBER của Bộ nhớ chung chỉ chia sẻ được mục do mình tạo
    const canShare = (item) => !isForeign(item) && !isViewer(item)
        && !(roleOf(item) === 'MEMBER' && currentUserId != null && item.ownerId !== currentUserId);
    const single = items.length === 1;

    return [
        canEdit && 'move',
        'copy',
        canEdit && 'cut',
        'download',
        items.every((item) => !item.isSharedWithMe) && 'star',
        single && canEdit && 'rename',
        single && canShare(items[0]) && 'share',
        single && 'info',
        canTrash && 'delete',
    ].filter(Boolean);
}
