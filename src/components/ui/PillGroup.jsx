import { useLayoutEffect, useRef } from 'react';
import { slidePill } from '../../utils/motion';

const boxOf = (el) => ({ left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight });

/**
 * Dãy nút chọn một (tab, ngôn ngữ, giao diện…) có viên nền trượt từ nút cũ sang nút mới.
 *
 * Viên nền nằm TRONG nút đang chọn và được đo lại đúng lúc đổi lựa chọn, nên không cần nghe đổi cỡ
 * cửa sổ, và không có hoạt ảnh thì nó vẫn nằm đúng chỗ.
 *
 * @param {object} props
 * @param {Array<{value: string, label: React.ReactNode, Icon?: React.ComponentType, title?: string, trailing?: React.ReactNode}>} props.options
 * @param {string} props.value
 * @param {(value: string, button: HTMLButtonElement) => void} props.onChange
 * @param {string} [props.className] khung
 * @param {string} [props.itemClass] từng nút
 * @param {string} [props.iconClass]
 * @param {boolean} [props.iconOnly] chỉ vẽ icon; `label` thành tên cho trình đọc màn hình
 */
export default function PillGroup({ options, value, onChange, label, labelledBy, className = '', itemClass = '', iconClass = 'w-4 h-4', iconOnly = false }) {
    const pillRef = useRef(null);
    const lastRef = useRef(null);

    useLayoutEffect(() => {
        const button = pillRef.current?.parentElement;
        const last = lastRef.current;
        lastRef.current = button ? { value, box: boxOf(button) } : null;
        if (button && last && last.value !== value) slidePill(pillRef.current, last.box, boxOf(button));
    }, [value]);

    return (
        <div role="group" aria-label={label} aria-labelledby={labelledBy} className={`relative ${className}`}>
            {options.map(({ value: id, label: text, Icon, title, trailing }) => {
                const active = id === value;
                return (
                    <button
                        key={id}
                        type="button"
                        onClick={(e) => onChange(id, e.currentTarget)}
                        aria-pressed={active}
                        title={title ?? (iconOnly ? text : undefined)}
                        aria-label={iconOnly ? text : undefined}
                        className={`choice pill-choice isolate transition-colors cursor-pointer ${itemClass} ${
                            active ? 'font-semibold' : 'font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]'
                        }`}
                    >
                        {active && <span ref={pillRef} className="pill-choice-bg" aria-hidden="true" />}
                        {Icon && <Icon className={`shrink-0 ${iconClass}`} />}
                        {!iconOnly && <span className="truncate">{text}</span>}
                        {trailing}
                    </button>
                );
            })}
        </div>
    );
}
