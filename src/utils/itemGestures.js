import { applySelectClick } from './selection.js';

/** Ngắn hơn ngưỡng nhấn giữ của hệ điều hành (~500ms) để mình nhận trước menu của trình duyệt. */
const LONG_PRESS_MS = 450;
/** Ngón tay xê dịch quá chừng này (px) là đang cuộn, không phải nhấn giữ. */
const MOVE_TOLERANCE = 10;
const CONTROLS = 'button, a, input, label';

export const isTouchPointer = (pointerType) => pointerType === 'touch' || pointerType === 'pen';

/**
 * Cử chỉ trên một thẻ / hàng.
 * Chuột: bấm = chọn (Ctrl / Shift xem selection.js), bấm đúp = mở, chuột phải = menu.
 * Cảm ứng: chạm = mở; nhấn giữ = vào chế độ chọn; đang chọn thì chạm = thêm / bỏ.
 */
export function createItemGestures() {
    let options;
    let timer = null;
    let start = null;
    let touch = false;
    let longPressed = false;

    const cancel = () => {
        clearTimeout(timer);
        timer = null;
    };
    const longPress = () => {
        cancel();
        longPressed = true;
        if (!options.isSelected) options.onToggleSelect?.(options.id);
        globalThis.navigator?.vibrate?.(10);
    };

    const handlers = {
        onPointerDown(event) {
            cancel();
            longPressed = false;
            touch = isTouchPointer(event.pointerType);
            if (!touch || !event.isPrimary || event.target.closest?.(CONTROLS)) return;
            start = { x: event.clientX, y: event.clientY };
            timer = setTimeout(longPress, LONG_PRESS_MS);
        },
        onPointerMove(event) {
            if (timer && Math.hypot(event.clientX - start.x, event.clientY - start.y) > MOVE_TOLERANCE) cancel();
        },
        onPointerUp: cancel,
        onPointerCancel: cancel,
        onPointerLeave: cancel,
        onClick(event) {
            if (!touch) {
                applySelectClick(event, options.id, options);
                return;
            }
            // Thả tay sau khi nhấn giữ vẫn sinh ra một cú click: bỏ qua
            if (longPressed || event.target.closest?.(CONTROLS)) return;
            if (options.isSelectionActive?.()) options.onToggleSelect?.(options.id);
            else options.onOpen?.();
        },
        onDoubleClick() {
            if (!touch) options.onOpen?.();
        },
        onContextMenu(event) {
            if (!touch) {
                options.onContextMenu?.(event);
                return;
            }
            // Trên cảm ứng nhấn giữ là để chọn; menu mở bằng nút ⋮
            event.preventDefault();
            event.stopPropagation();
            if (timer) longPress();
        },
    };

    return { handlers, cancel, setOptions: (next) => { options = next; } };
}
