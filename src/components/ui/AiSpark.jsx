import { useEffect, useRef } from 'react';
import { sparkThinking } from '../../utils/motion';

/** Sao bốn cánh quanh gốc toạ độ — đối xứng 90°, nên xoay một cánh là về đúng hình cũ. */
const star = (r) => {
    const c = r * 0.2;
    return `M0 ${-r}Q${c} ${-c} ${r} 0Q${c} ${c} 0 ${r}Q${-c} ${c} ${-r} 0Q${-c} ${-c} 0 ${-r}Z`;
};
const MAIN = { x: 10, y: 13.2 };
const MINORS = [
    { x: 18.8, y: 5.4, r: 3.4 },
    { x: 19.2, y: 18.6, r: 2.2 },
];

/**
 * Biểu tượng của trợ lý AI: một sao lớn, hai sao nhỏ, một màu (`currentColor`).
 *
 * Icon Phosphor là một hình liền nên các cánh không tự chuyển động được — đây là ba phần rời để
 * `sparkHover` / `sparkBurst` / `sparkThinking` (utils/motion.js) điều khiển. Đứng yên trừ khi được gọi.
 *
 * @param {object} props
 * @param {boolean} [props.busy] AI đang trả lời: lặp cho tới khi tắt
 */
export default function AiSpark({ busy = false, className = '' }) {
    const ownRef = useRef(null);

    useEffect(() => (busy ? sparkThinking(ownRef.current) : undefined), [busy]);

    return (
        <svg
            ref={ownRef}
            data-ai-spark=""
            viewBox="0 0 24 24"
            fill="currentColor"
            className={`ai-spark ${className}`}
            aria-hidden="true"
            focusable="false"
        >
            <g transform={`translate(${MAIN.x} ${MAIN.y})`}>
                <path data-spark="star" d={star(8.6)} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" />
            </g>
            {MINORS.map(({ x, y, r }) => (
                <g key={x} transform={`translate(${x} ${y})`}>
                    <path data-spark="minor" data-from-x={`${MAIN.x - x}px`} data-from-y={`${MAIN.y - y}px`} d={star(r)} />
                </g>
            ))}
        </svg>
    );
}
