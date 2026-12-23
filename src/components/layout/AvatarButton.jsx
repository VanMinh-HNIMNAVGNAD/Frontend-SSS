import { useLayoutEffect, useRef, useState } from 'react';
import FramedAvatar from '../ui/FramedAvatar';
import { drawRing } from '../../utils/motion';
import { playIcon } from '../../utils/iconMotion';

/** Bốn cung tròn bán kính 22 trong khung 48, hở nhau một chút, bắt đầu từ đỉnh. */
const ARCS = ['var(--g-blue)', 'var(--g-red)', 'var(--g-yellow)', 'var(--g-green)'].map((color, i) => {
    const point = (deg) => {
        const a = ((deg - 90) * Math.PI) / 180;
        return `${(24 + 22 * Math.cos(a)).toFixed(2)} ${(24 + 22 * Math.sin(a)).toFixed(2)}`;
    };
    return { color, d: `M${point(i * 90 + 7)}A22 22 0 0 1 ${point(i * 90 + 83)}` };
});

/**
 * Nút ảnh đại diện trên thanh đầu trang: rê chuột hoặc mở menu thì vòng bốn màu tự vẽ quanh ảnh.
 * Ai đã chọn khung ảnh riêng thì giữ nguyên khung đó, không vẽ thêm vòng.
 *
 * State rê chuột nằm ở đây để Header không vẽ lại theo con trỏ.
 */
export default function AvatarButton({ ref, user, isOpen, onClick, onIntent, label }) {
    const [hovered, setHovered] = useState(false);
    const ringRef = useRef(null);
    const avatarRef = useRef(null);
    const hasRing = !user?.avatarFrame;
    const shown = hasRing && (hovered || isOpen);

    const wasShownRef = useRef(false);
    useLayoutEffect(() => {
        if (wasShownRef.current === shown) return;
        wasShownRef.current = shown;
        if (ringRef.current) drawRing(ringRef.current.querySelectorAll('path'), shown);
    }, [shown]);

    return (
        <button
            ref={ref}
            type="button"
            onClick={() => {
                playIcon(avatarRef.current?.firstElementChild, 'jelly');
                onClick();
            }}
            onPointerEnter={(e) => {
                onIntent?.();
                if (e.pointerType === 'mouse') setHovered(true);
            }}
            onFocus={onIntent}
            onPointerLeave={() => setHovered(false)}
            title={label}
            aria-label={label}
            aria-expanded={isOpen}
            className="relative inline-flex w-10 h-10 sm:w-12 sm:h-12 items-center justify-center rounded-full ml-1 mr-0.5 cursor-pointer"
        >
            <span ref={avatarRef} className="inline-flex">
                {/* Ảnh không có khung dùng đường viền cùng màu với các nút trên thanh công cụ. */}
                <FramedAvatar
                    src={user?.avatarUrl}
                    name={user?.fullName || user?.email}
                    frame={user?.avatarFrame}
                    size={36}
                    sizeClass="text-[34px] sm:text-[38px]"
                    className={hasRing ? 'ring-1 ring-[var(--control-border)]' : ''}
                />
            </span>
            {hasRing && (
                <span className="absolute inset-0 pointer-events-none" aria-hidden="true">
                    <svg ref={ringRef} viewBox="0 0 48 48" fill="none" strokeWidth={2.4} strokeLinecap="round" className={`avatar-ring w-full h-full ${shown ? 'is-shown' : ''}`}>
                        {ARCS.map(({ color, d }) => <path key={color} d={d} stroke={color} />)}
                    </svg>
                </span>
            )}
        </button>
    );
}
