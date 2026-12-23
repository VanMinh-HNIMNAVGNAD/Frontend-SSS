import { useLayoutEffect, useRef } from 'react';
import { tickNumber } from '../../utils/motion';

/** Con số nhích nhẹ mỗi lần đổi (giá theo chu kỳ…). Đứng yên ở lần vẽ đầu. */
export default function Tick({ children, className = '' }) {
    const ref = useRef(null);
    const lastRef = useRef(children);
    useLayoutEffect(() => {
        if (lastRef.current !== children) tickNumber(ref.current);
        lastRef.current = children;
    }, [children]);
    return <span ref={ref} className={`inline-block ${className}`}>{children}</span>;
}
