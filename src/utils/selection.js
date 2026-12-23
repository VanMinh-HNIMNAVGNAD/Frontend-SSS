/**
 * Bấm chuột lên một thẻ / hàng: bấm thường = chỉ chọn mục đó, Ctrl (⌘) = thêm/bớt
 * từng mục, Shift = chọn cả dải. Bấm vào nút / liên kết bên trong thì để nút tự xử lý.
 */
export function applySelectClick(event, id, { onSelectOnly, onToggleSelect, onSelectRange }) {
    if (event.target.closest?.('button, a, input, label')) return;
    if (event.shiftKey) onSelectRange?.(id);
    else if (event.ctrlKey || event.metaKey) onToggleSelect?.(id);
    else onSelectOnly?.(id);
}
