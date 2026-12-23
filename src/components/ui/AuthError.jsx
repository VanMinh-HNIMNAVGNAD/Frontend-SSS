import { useLayoutEffect, useRef } from 'react';
import { shake } from '../../utils/motion';
import { AUTH_ERROR } from './authStyles';

/** Dòng lỗi của biểu mẫu xác thực: lắc nhẹ khi hiện ra và mỗi khi nội dung đổi. Trống thì không vẽ. */
export default function AuthError({ children, className = '' }) {
    const ref = useRef(null);
    useLayoutEffect(() => {
        shake(ref.current);
    }, [children]);
    if (!children) return null;
    return <div ref={ref} role="alert" className={`${AUTH_ERROR} ${className}`}>{children}</div>;
}
