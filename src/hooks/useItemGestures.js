import { useEffect, useLayoutEffect, useState } from 'react';
import { createItemGestures } from '../utils/itemGestures';

/** Trả về các handler chuột / cảm ứng để trải lên thẻ hoặc hàng. Xem utils/itemGestures.js. */
export default function useItemGestures(options) {
    const [gestures] = useState(createItemGestures);
    useLayoutEffect(() => { gestures.setOptions(options); });
    useEffect(() => gestures.cancel, [gestures]);
    return gestures.handlers;
}
