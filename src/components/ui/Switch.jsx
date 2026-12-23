import { useLayoutEffect, useRef } from 'react';
import { slideKnob } from '../../utils/motion';

/**
 * Công tắc bật / tắt. `<button role="switch">` chứ không phải checkbox: bàn phím và trình đọc màn
 * hình vẫn hiểu đúng. Núm trượt bằng lò xo mỗi khi `checked` đổi — kể cả khi bị trả về vì lưu lỗi.
 */
export default function Switch({ checked, onChange, label, disabled = false, className = '' }) {
    const thumbRef = useRef(null);
    const lastRef = useRef(checked);

    useLayoutEffect(() => {
        if (lastRef.current === checked) return;
        lastRef.current = checked;
        const thumb = thumbRef.current;
        const travel = thumb.parentElement.clientWidth - thumb.offsetWidth - 4;
        slideKnob(thumb, checked ? -travel : travel);
    }, [checked]);

    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            onClick={() => onChange(!checked)}
            className={`switch-track [--knob:20px] shrink-0 w-11 h-6 rounded-full transition-colors duration-200 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-wait ${
                checked ? 'bg-[var(--primary)]' : 'bg-[var(--switch-off)]'
            } ${className}`}
        >
            <span ref={thumbRef} className="switch-thumb" />
        </button>
    );
}
