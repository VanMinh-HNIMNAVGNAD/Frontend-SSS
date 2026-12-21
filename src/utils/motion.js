// Chỉ phản hồi trên biểu tượng vừa thay đổi, không đo hay di chuyển cả danh sách.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function play(element, transform, duration) {
    if (reducedMotion.matches) return;
    element?.animate?.({ transform }, { duration, easing: 'ease-out' });
}

export function popStar(element, starred) {
    play(element, ['none', starred ? 'scale(1.25)' : 'scale(0.8)', 'none'], 160);
}

export function popBadge(element) {
    play(element, ['scale(0.8)', 'none'], 140);
}

export function ringBell(element) {
    play(element, ['none', 'rotate(12deg)', 'rotate(-9deg)', 'none'], 240);
}
