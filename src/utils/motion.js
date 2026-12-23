/**
 * Hoạt ảnh nhỏ dùng anime.js v4 — nảy icon, bật số đếm, lắc chuông, hiện dần danh sách, gợn sóng
 * khi bấm (kiểu Material của Google Drive).
 *
 * Nguyên tắc: chỉ transform/opacity, ngắn (≤ 0,5 s), không lặp, không hoạt ảnh nào chặn thao tác.
 * Những cú áp lên NHIỀU phần tử chạy bằng Web Animations API (luồng compositor — luồng chính đang
 * bận dựng lưới tệp vẫn không giật), đường cong lò xo lấy từ anime.js rồi đổi sang `linear(...)`
 * bằng `waapi.convertEase`. Gọi thẳng `el.animate()` với fill `backwards`: xong là biến mất, KHÔNG
 * ghi giá trị cuối vào style nội tuyến — một `transform` còn sót sẽ nhốt menu `position: fixed`,
 * một `opacity: 1` còn sót sẽ đè lớp mờ của thẻ đang "Cắt".
 *
 * Người dùng bật "Giảm chuyển động" trong hệ điều hành thì mọi hàm ở đây không làm gì.
 */
import { animate, spring, stagger, svg, waapi } from 'animejs';

const reducedMotion =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

const canAnimate = (el) => Boolean(el) && !reducedMotion?.matches;

/** Hoạt ảnh theo số lượng (cả lưới tệp trượt, hiện dần cả danh sách, logo nhảy). */
export const bulkMotionAllowed = () => !reducedMotion?.matches;

/** Lò xo nảy dùng chung: dứt khoát, nảy một hai nhịp rồi lặng. */
const BOUNCY = spring({ bounce: 0.55, duration: 460 });

/** @param {ReturnType<typeof spring>} s */
const springTiming = (s) => ({ easing: waapi.convertEase(s.ease), duration: s.settlingDuration });

const GLIDE = springTiming(spring({ bounce: 0.12, duration: 440 }));
const RISE = springTiming(spring({ bounce: 0.2, duration: 460 }));
const ENTER = springTiming(spring({ bounce: 0.25, duration: 420 }));
const TICK = springTiming(spring({ bounce: 0.4, duration: 360 }));

/**
 * @param {Element} el
 * @param {Keyframe[]} keyframes
 * @param {{easing: string, duration: number}} timing
 * @param {number} [delay]
 */
const play = (el, keyframes, timing, delay = 0) => el.animate?.(keyframes, { ...timing, delay, fill: 'backwards' });

/**
 * Icon bị "nhấn": co lại, nghiêng nhẹ rồi bật về bằng lò xo.
 * @param {Element|null} el
 */
export function bounceIcon(el) {
    if (!canAnimate(el)) return;
    animate(el, {
        scale: [
            { to: 0.78, duration: 90, ease: 'out(2)' },
            { to: 1, ease: BOUNCY },
        ],
        rotate: [
            { to: -12, duration: 90, ease: 'out(2)' },
            { to: 0, ease: BOUNCY },
        ],
        onComplete: () => el.style.removeProperty('transform'),
    });
}

/**
 * Viên số đếm vừa tăng: bật ra từ nhỏ với một cú nảy.
 * @param {Element|null} el
 */
export function popBadge(el) {
    if (!canAnimate(el)) return;
    animate(el, {
        scale: [0.35, 1],
        opacity: [0, 1],
        ease: spring({ bounce: 0.6, duration: 520 }),
    });
}

/**
 * Chuông rung khi có thông báo mới: lắc tắt dần quanh móc treo (đặt `transform-origin` ở đỉnh).
 * @param {Element|null} el
 */
export function ringBell(el) {
    if (!canAnimate(el)) return;
    animate(el, {
        rotate: [0, 18, -15, 11, -7, 4, -2, 0],
        duration: 900,
        ease: 'inOut(2)',
    });
}

/**
 * Hiện dần một loạt icon (thanh bên lần đầu mở): bật ra từ nhỏ, lệch nhịp từ trên xuống. Chỉ đụng
 * tới ICON chứ không đụng nút, để nền "đang chọn" của nút đứng yên.
 * @param {Element[]|NodeList} els
 */
export function staggerIn(els) {
    if (!els?.length || reducedMotion?.matches) return;
    animate(els, {
        scale: [0.4, 1],
        opacity: [0, 1],
        delay: stagger(32, { start: 60 }),
        ease: spring({ bounce: 0.5, duration: 520 }),
    });
}

/**
 * Chuyển trang (MainLayout.jsx): nội dung mới trồi lên 10px và rõ dần bằng lò xo êm.
 *
 * Gỡ `transform` ngay khi xong: một phần tử còn giữ transform (kể cả `translateY(0)`) thành khối
 * chứa của mọi con `position: fixed` — menu chuột phải, hộp thoại render trong trang sẽ bị nhốt
 * vào vùng nội dung. Đổi trang liên tục thì anime.js thay tween cũ, lần gỡ cuối vẫn chạy.
 * @param {HTMLElement|null} el
 */
export function pageIn(el) {
    if (!canAnimate(el)) return;
    animate(el, {
        opacity: [0, 1],
        y: [10, 0],
        ease: spring({ bounce: 0.18, duration: 420 }),
        onComplete: () => {
            el.style.removeProperty('transform');
            el.style.removeProperty('opacity');
        },
    });
}

/**
 * Gắn sao: ngôi sao bật to rồi xoay đúng 72° — một cánh sao, nên dừng lại vẫn y hệt hình cũ.
 * Bỏ sao: chỉ thu nhẹ rồi về.
 * @param {Element|null} el
 * @param {boolean} starred trạng thái MỚI
 */
export function popStar(el, starred) {
    if (!canAnimate(el)) return;
    if (starred) {
        animate(el, {
            scale: [
                { to: 1.38, duration: 120, ease: 'out(2)' },
                { to: 1, ease: spring({ bounce: 0.55, duration: 520 }) },
            ],
            rotate: { from: 0, to: 72, ease: spring({ bounce: 0.3, duration: 620 }) },
            onComplete: () => el.style.removeProperty('transform'),
        });
    } else {
        animate(el, {
            scale: [
                { to: 0.78, duration: 90, ease: 'out(2)' },
                { to: 1, ease: spring({ bounce: 0.35, duration: 380 }) },
            ],
            onComplete: () => el.style.removeProperty('transform'),
        });
    }
}

/**
 * Con số vừa đổi (vd. "Đã chọn 3 mục"): nhích lên một chút rồi về.
 * @param {Element|null} el
 */
export function tickNumber(el) {
    if (!canAnimate(el)) return;
    play(el, [{ transform: 'translateY(-3px) scale(1.06)', opacity: 0.6 }, { transform: 'none', opacity: 1 }], TICK);
}

/**
 * Vẽ nét một đường SVG từ đầu tới cuối (dấu ✓ thành công) bằng `svg.createDrawable`.
 * @param {SVGPathElement|null} path
 * @param {number} [delay]
 */
export function drawStroke(path, delay = 60) {
    if (!canAnimate(path)) return;
    animate(svg.createDrawable(path), {
        draw: ['0 0', '0 1'],
        duration: 420,
        delay,
        ease: 'out(3)',
    });
}

/**
 * Một loạt phần tử vừa xuất hiện (mở thư mục, mở bảng thông báo): rõ dần và trồi 6px, lệch nhịp
 * 22 ms. Chỉ nhịp cho ~24 phần tử đầu — phần dưới nằm ngoài màn hình, chờ chúng là chờ vô ích.
 * @param {Element[]} els
 */
export function revealItems(els) {
    if (!els?.length || !bulkMotionAllowed()) return;
    els.slice(0, 24).forEach((el, i) =>
        play(el, [{ opacity: 0, transform: 'translateY(6px) scale(0.985)' }, { opacity: 1, transform: 'none' }], RISE, i * 22),
    );
}

/**
 * FLIP: phần tử đã đổi chỗ (`dx`/`dy` = vị trí CŨ trừ vị trí mới) được đặt ngược về chỗ cũ rồi
 * lướt tới chỗ mới; phần tử mới thêm thì rõ dần từ hơi nhỏ.
 * @param {Array<[Element, number, number]>} moved
 * @param {Element[]} entered
 */
export function glideItems(moved, entered) {
    if (!bulkMotionAllowed()) return;
    for (const [el, dx, dy] of moved) {
        // Thẻ phải nhảy hàng mà bay chéo qua cả lưới thì rối mắt: cho nó trượt ngắn 16px theo
        // hướng đi và rõ dần ngay tại chỗ mới.
        if (dy && Math.abs(dx) > el.offsetWidth * 1.5) {
            const from = dx > 0 ? 16 : -16;
            play(el, [{ opacity: 0, transform: `translateX(${from}px)` }, { opacity: 1, transform: 'none' }], GLIDE);
            continue;
        }
        play(el, [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], GLIDE);
    }
    const start = moved.length ? 90 : 0;
    entered.slice(0, 24).forEach((el, i) =>
        play(el, [{ opacity: 0, transform: 'scale(0.94)' }, { opacity: 1, transform: 'none' }], ENTER, start + i * 30),
    );
}

/**
 * Một mục vừa được nối vào cuối dãy (chặng mới của breadcrumb khi mở thư mục con): trượt vào từ
 * bên trái 8px và rõ dần.
 * @param {Element|null} el
 */
export function slideInEnd(el) {
    if (!canAnimate(el)) return;
    play(el, [{ opacity: 0, transform: 'translateX(-8px)' }, { opacity: 1, transform: 'none' }], RISE);
}

/** Những phần tử nhận gợn sóng khi bấm — các nút "phẳng" theo kiểu Google Drive. */
const RIPPLE_TARGETS = '.nav-item, .toolbar-button, .new-fab, .icon-button, [data-ripple]';

/**
 * Gợn sóng Material khi bấm (ủy quyền sự kiện — gọi MỘT lần lúc khởi động, main.jsx).
 *
 * Vòng tròn nằm trong một lớp `.ripple-host` cắt theo bo góc của nút, nên nút không cần
 * `overflow: hidden` (chấm đỏ trên chuông vẫn được tràn ra ngoài). Lan ra bằng anime.js, nhả tay
 * thì mờ dần rồi tự gỡ khỏi DOM.
 */
export function installRipple() {
    if (typeof document === 'undefined') return;
    document.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || reducedMotion?.matches) return;
        const target = event.target instanceof Element ? event.target.closest(RIPPLE_TARGETS) : null;
        if (!target || target.matches(':disabled')) return;

        const rect = target.getBoundingClientRect();
        const size = Math.hypot(rect.width, rect.height) * 2;
        const host = document.createElement('span');
        host.className = 'ripple-host';
        host.setAttribute('aria-hidden', 'true');
        const ink = document.createElement('span');
        ink.className = 'ripple-ink';
        Object.assign(ink.style, {
            width: `${size}px`,
            height: `${size}px`,
            left: `${event.clientX - rect.left - size / 2}px`,
            top: `${event.clientY - rect.top - size / 2}px`,
        });
        host.append(ink);
        target.append(host);

        animate(ink, { scale: [0, 1], duration: 520, ease: 'out(3)' });
        const release = () => {
            window.removeEventListener('pointerup', release);
            window.removeEventListener('pointercancel', release);
            animate(ink, {
                opacity: 0,
                duration: 360,
                delay: 80,
                ease: 'out(2)',
                onComplete: () => host.remove(),
            });
        };
        window.addEventListener('pointerup', release);
        window.addEventListener('pointercancel', release);
    }, { passive: true });
}

// ── Trợ lý AI · tài khoản · Cài đặt ─────────────────────────────────────────
//
// AI và ảnh đại diện có hoạt ảnh riêng ("điểm nhấn"); lò xo của menu / hộp thoại dùng chung toàn app.

const POP_IN = springTiming(spring({ bounce: 0.32, duration: 420 }));
const SHEET = springTiming(spring({ bounce: 0.16, duration: 460 }));

/**
 * Menu, hộp thoại và ngăn kéo hiện ra bằng CSS (`.animate-fade-in`, `.animate-dialog`,
 * `.animate-slide-left` ở index.css) nhưng dùng ĐÚNG các lò xo ở đây: mọi lớp nổi trong app cùng
 * một nhịp, và component chỉ cần một class thay vì một effect.
 */
if (typeof document !== 'undefined') {
    const springs = { menu: springTiming(spring({ bounce: 0.2, duration: 260 })), sheet: SHEET };
    for (const [name, { easing, duration }] of Object.entries(springs)) {
        document.documentElement.style.setProperty(`--spring-${name}`, `${Math.round(duration)}ms ${easing}`);
    }
}
const CSS_ORIGIN = (x, y) => `${x}px ${y}px`;

const sparkParts = (el) => ({
    star: el.querySelector('[data-spark="star"]'),
    minors: el.querySelectorAll('[data-spark="minor"]'),
});
const clearTransform = (els) => () => els.forEach((el) => el.style.removeProperty('transform'));

/**
 * Rê chuột vào nút AI: sao lớn xoay đúng 90° — một cánh, nên dừng lại vẫn y hệt hình cũ — hai sao
 * nhỏ nháy theo.
 * @param {SVGElement|null} el gốc của `AiSpark`
 */
export function sparkHover(el) {
    if (!canAnimate(el)) return;
    const { star, minors } = sparkParts(el);
    animate(star, {
        rotate: { from: 0, to: 90, ease: spring({ bounce: 0.35, duration: 560 }) },
        onComplete: clearTransform([star]),
    });
    animate(minors, {
        scale: [{ to: 0.3, duration: 120, ease: 'out(2)' }, { to: 1, ease: BOUNCY }],
        delay: stagger(90),
        onComplete: clearTransform(minors),
    });
}

/**
 * Bấm nút AI / câu trả lời vừa về: sao lớn co lại rồi bung ra, hai sao nhỏ bắn ra từ tâm.
 * @param {SVGElement|null} el
 */
export function sparkBurst(el) {
    if (!canAnimate(el)) return;
    const { star, minors } = sparkParts(el);
    animate(star, {
        scale: [{ to: 0.55, duration: 100, ease: 'out(2)' }, { to: 1, ease: BOUNCY }],
        rotate: { from: 0, to: 90, ease: spring({ bounce: 0.3, duration: 620 }) },
        onComplete: clearTransform([star]),
    });
    animate(minors, {
        x: { from: (m) => m.dataset.fromX, to: 0, ease: BOUNCY },
        y: { from: (m) => m.dataset.fromY, to: 0, ease: BOUNCY },
        scale: { from: 0, to: 1, ease: BOUNCY },
        delay: stagger(60, { start: 90 }),
        onComplete: clearTransform(minors),
    });
}

/**
 * AI đang trả lời: sao lớn xoay từng cánh, hai sao nhỏ nháy luân phiên — LẶP tới khi gọi hàm trả về.
 * Chỉ báo "đang chạy" không được biến mất khi giảm chuyển động, nên ở đó nó chỉ mờ / rõ.
 * @param {SVGElement|null} el
 * @returns {() => void}
 */
export function sparkThinking(el) {
    if (!el) return () => {};
    if (reducedMotion?.matches) {
        const fade = animate(el, { opacity: [1, 0.45], duration: 1100, ease: 'inOutSine', alternate: true, loop: true });
        return () => fade.revert();
    }
    const { star, minors } = sparkParts(el);
    const running = [
        animate(star, { rotate: [0, 90], scale: [1, 0.8, 1], duration: 950, ease: 'inOut(3)', loop: true, loopDelay: 120 }),
        animate(minors, {
            scale: [1, 0.25],
            opacity: [1, 0.35],
            duration: 535,
            ease: 'inOutSine',
            alternate: true,
            loop: true,
            delay: stagger(535),
        }),
    ];
    return () => running.forEach((a) => a.revert());
}

/**
 * Vòng bốn màu quanh ảnh đại diện: các cung tự vẽ ra (hiện) hoặc chạy nốt rồi biến mất (ẩn).
 * @param {SVGPathElement[]|NodeList} arcs
 * @param {boolean} shown
 */
export function drawRing(arcs, shown) {
    if (!arcs?.length || reducedMotion?.matches) return;
    animate(svg.createDrawable(arcs), {
        draw: shown ? ['0 0', '0 1'] : ['0 1', '1 1'],
        duration: shown ? 420 : 260,
        delay: stagger(shown ? 55 : 25),
        ease: shown ? 'out(3)' : 'in(2)',
    });
}

/**
 * Phần tử vừa đổi nội dung (ảnh đại diện đổi khung, bong bóng AI hiện ra): bật lên bằng lò xo.
 * @param {Element|null} el
 * @param {number} [from] cỡ lúc đầu
 */
export function popIn(el, from = 0.7) {
    if (!canAnimate(el)) return;
    play(el, [{ opacity: 0, transform: `scale(${from})` }, { opacity: 1, transform: 'none' }], POP_IN);
}

/**
 * Bảng thả từ một nút góc phải (menu tài khoản): nở ra từ góc trên-phải, rồi các hàng hiện lần lượt.
 * @param {Element|null} el
 * @param {Element[]} rows
 */
export function popoverIn(el, rows) {
    if (!canAnimate(el)) return;
    play(el, [
        { opacity: 0, transform: 'scale(0.86)', transformOrigin: 'top right' },
        { opacity: 1, transform: 'none', transformOrigin: 'top right' },
    ], POP_IN);
    revealItems(rows);
}

/**
 * Khung chat AI: mở mới thì trượt vào từ mép phải; mở lại từ bong bóng thì nở ra từ đúng chỗ bong
 * bóng (`from` = tâm bong bóng, toạ độ màn hình).
 * @param {Element|null} el
 * @param {{x: number, y: number}|null} [from]
 */
export function chatPanelIn(el, from = null) {
    if (!canAnimate(el)) return;
    if (!from) {
        play(el, [{ opacity: 0, transform: 'translateX(48px)' }, { opacity: 1, transform: 'none' }], SHEET);
        return;
    }
    const rect = el.getBoundingClientRect();
    const transformOrigin = CSS_ORIGIN(from.x - rect.left, from.y - rect.top);
    play(el, [
        { opacity: 0, transform: 'scale(0.4)', transformOrigin },
        { opacity: 1, transform: 'none', transformOrigin },
    ], SHEET);
}

/**
 * FLIP cho viên nền "đang chọn" của một dãy nút: `from` là khung cũ, trượt tới chỗ hiện tại.
 * @param {Element|null} el
 * @param {{left: number, top: number, width: number, height: number}} from
 * @param {{left: number, top: number, width: number, height: number}} to
 */
export function slidePill(el, from, to) {
    if (!canAnimate(el) || !to.width || !to.height) return;
    const transform = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;
    play(el, [{ transform, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], GLIDE);
}

/**
 * Núm công tắc vừa đổi bên: trượt từ chỗ cũ (`dx` px so với chỗ mới) bằng lò xo.
 * @param {Element|null} el
 * @param {number} dx
 */
export function slideKnob(el, dx) {
    if (!canAnimate(el)) return;
    play(el, [{ transform: `translateX(${dx}px)` }, { transform: 'none' }], TICK);
}

/**
 * Icon giao diện vừa chọn: mặt trời quay, mặt trăng đung đưa, còn lại nảy nhẹ.
 * @param {Element|null} el
 * @param {string} mode 'light' | 'dark' | 'system'
 */
export function themeIcon(el, mode) {
    if (!canAnimate(el)) return;
    if (mode === 'system') {
        bounceIcon(el);
        return;
    }
    animate(el, {
        rotate: mode === 'light' ? [0, 180] : [0, -28, 16, -6, 0],
        duration: mode === 'light' ? 700 : 800,
        ease: mode === 'light' ? 'out(4)' : 'inOut(2)',
        onComplete: clearTransform([el]),
    });
}

/**
 * Bánh răng ở đầu hộp Cài đặt: lăn vào một góc khi hộp mở.
 * @param {Element|null} el
 */
export function rollIn(el) {
    if (!canAnimate(el)) return;
    play(el, [{ transform: 'rotate(-120deg)' }, { transform: 'none' }], ENTER, 60);
}

/**
 * Báo lỗi: lắc ngang tắt dần.
 * @param {Element|null} el
 */
export function shake(el) {
    if (!canAnimate(el)) return;
    const steps = [0, -7, 6, -4, 3, 0];
    play(el, steps.map((x) => ({ transform: x ? `translateX(${x}px)` : 'none' })), { easing: 'ease-in-out', duration: 380 });
}
