import { useLayoutEffect, useRef } from 'react';
import { revealItems } from '../../utils/motion';

/**
 * Khung có các con TRỰC TIẾP hiện lần lượt một lần, lúc khung vừa vào trang (thẻ gói cước, thẻ Bộ
 * nhớ chung). Danh sách có thêm / bớt / sắp xếp thì dùng `useListMotion`.
 */
export default function Reveal({ children, ...props }) {
    const ref = useRef(null);
    useLayoutEffect(() => {
        revealItems([...ref.current.children]);
    }, []);
    return <div ref={ref} {...props}>{children}</div>;
}
