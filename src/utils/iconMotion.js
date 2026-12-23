/**
 * Hoạt ảnh khi bấm icon: mỗi icon diễn đúng việc nó làm — thùng rác bật nắp, ổ cứng đẩy khay ra, đồng
 * hồ quay ngược, mũi tên tải rơi vào khay…
 *
 * Icon Phosphor là một hình liền, không có phần rời để chuyển động. Lúc bấm, module này phủ lên icon
 * vài bản sao, mỗi bản cắt lấy một phần (`clip-path`), cho từng phần chạy bằng timeline anime.js rồi
 * gỡ lớp phủ và trả icon thật về. Đứng yên thì DOM không có gì thêm, nên icon luôn nét nguyên bản.
 *
 * Toạ độ cắt theo khung 256×256 của Phosphor, chọn ở khe trống chung của cả nét mảnh (`regular`) lẫn
 * tô đặc (`fill`) — mục thanh bên đổi từ nét mảnh sang tô đặc đúng lúc bấm.
 *
 * Bật "Giảm chuyển động" trong hệ điều hành thì không chạy gì.
 */
import { createTimeline, spring, stagger } from 'animejs';
import { bulkMotionAllowed } from './motion';

/**
 * Lò xo cắt phần đuôi: anime.js chờ tới khi đứng yên tuyệt đối, nên nửa sau chỉ còn lệch dưới 1% —
 * mắt không thấy mà icon thật phải đợi thêm ~0,7 s mới được trả về.
 */
const snappy = (params, duration) => {
    const { ease, settlingDuration } = spring(params);
    return { duration, ease: (t) => (t >= 1 ? 1 : ease((t * duration) / settlingDuration)) };
};
const BOUNCY = snappy({ bounce: 0.55, duration: 480 }, 700);
const SOFT = snappy({ bounce: 0.3, duration: 520 }, 560);
const OUT = 'out(3)';

// ── Vùng cắt ────────────────────────────────────────────────────────────────

const at = ([x, y]) => `${((x / 256) * 100).toFixed(2)}% ${((y / 256) * 100).toFixed(2)}%`;
const poly = (points) => `polygon(${points.map(at).join(',')})`;
const corners = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
const box = (...rect) => poly(corners(...rect));
/** Cả khung trừ một ô chữ nhật. */
const except = (...rect) => {
    const outer = corners(0, 0, 256, 256);
    const hole = corners(...rect);
    return `polygon(evenodd,${[...outer, outer[0], ...hole, hole[0], outer[0]].map(at).join(',')})`;
};
/** Cung tròn quanh đầu người ở giữa (UsersThree), từ góc `from` tới `to` (độ). */
const headArc = (from, to) =>
    Array.from({ length: 9 }, (_, i) => {
        const a = ((from + ((to - from) * i) / 8) * Math.PI) / 180;
        return [128 + 56 * Math.cos(a), 144 + 56 * Math.sin(a)];
    });

// ── Lớp phủ ─────────────────────────────────────────────────────────────────

/** icon đang chạy → hàm dọn, để bấm dồn thì lượt sau thay lượt trước. */
const running = new WeakMap();

function openStage(icon) {
    const root = document.createElement('span');
    root.className = 'icon-fx';
    root.setAttribute('aria-hidden', 'true');
    icon.parentElement.append(root);

    // Đo so với chính lớp phủ: đúng dù phần tử `relative` gần nhất là nút, thẻ hay hàng bảng.
    const target = icon.getBoundingClientRect();
    const origin = root.getBoundingClientRect();
    Object.assign(root.style, {
        left: `${target.left - origin.left}px`,
        top: `${target.top - origin.top}px`,
        width: `${target.width}px`,
        height: `${target.height}px`,
    });

    const copies = [];
    const add = (className, styles) => {
        const el = document.createElement('span');
        el.className = className;
        Object.assign(el.style, styles);
        root.append(el);
        return el;
    };

    // Trang mới nạp xong giữa chừng thì icon đổi nét (regular → fill): các bản sao đổi theo.
    const observer = new MutationObserver(() => copies.forEach((copy) => { copy.innerHTML = icon.innerHTML; }));
    observer.observe(icon, { childList: true, subtree: true, attributeFilter: ['d'] });

    return {
        root,
        /** Một phần của icon. `origin` là tâm xoay / co giãn, toạ độ 256. */
        part(clip, origin = [128, 128]) {
            const el = add('icon-fx-part', { transformOrigin: at(origin) });
            const copy = icon.cloneNode(true);
            copy.removeAttribute('data-fx');
            copy.style.clipPath = clip ?? '';
            copies.push(copy);
            el.append(copy);
            return el;
        },
        /** Chi tiết vẽ thêm (giấy, tia sáng, vòng sóng). Khung theo toạ độ 256. */
        extra(className, x, y, w, h = w) {
            const pct = (n) => `${(n / 256) * 100}%`;
            return add(`icon-fx-extra ${className}`, { left: pct(x), top: pct(y), width: pct(w), height: pct(h) });
        },
        close() {
            observer.disconnect();
            root.remove();
        },
    };
}

/** Vòng sóng lan ra từ tâm icon. */
function wave(fx, tl, position, count = 1) {
    for (let i = 0; i < count; i += 1) {
        const ring = fx.extra('icon-fx-ring', 16, 16, 224);
        tl.add(ring, { scale: [0.5, 1.75], opacity: [0.7, 0], duration: 520, ease: OUT }, position + i * 150);
    }
}

/** Tia sáng bắn ra quanh icon. */
function burst(fx, tl, position, count = 7) {
    const dots = Array.from({ length: count }, () => fx.extra('icon-fx-dot', 112, 112, 32));
    const angle = (i) => (i / count) * Math.PI * 2 - Math.PI / 2;
    tl.add(dots, {
        x: (_, i) => [0, `${Math.cos(angle(i)) * 620}%`],
        y: (_, i) => [0, `${Math.sin(angle(i)) * 620}%`],
        scale: [{ from: 0, to: 1, duration: 140 }, { to: 0, duration: 380 }],
        duration: 520,
        ease: OUT,
    }, position);
}

// ── Từng hiệu ứng ───────────────────────────────────────────────────────────

const EFFECTS = {
    /** Mái nhà bật lên, thân nhà nhún xuống rồi mái đáp lại. */
    home(fx, tl) {
        const walls = fx.part(box(0, 118, 256, 256), [128, 224]);
        const roof = fx.part(box(0, 0, 256, 118), [128, 118]);
        tl.add(walls, { scaleY: [{ to: 0.76, duration: 110, ease: OUT }, { to: 1, ...BOUNCY }] }, 0)
            .add(roof, { y: [{ to: '14%', duration: 110, ease: OUT }, { to: '-26%', duration: 170, ease: OUT }, { to: 0, ...BOUNCY }] }, 0);
    },

    /** Hai khay ổ cứng trượt ra hai phía rồi khớp lại, đèn báo chớp xanh. */
    drives(fx, tl) {
        const bays = [fx.part(box(0, 0, 256, 128)), fx.part(box(0, 128, 256, 256))];
        const leds = [fx.extra('icon-fx-led', 166, 66, 28), fx.extra('icon-fx-led', 166, 162, 28)];
        tl.add(bays, { x: [{ to: (_, i) => (i ? '-24%' : '24%'), duration: 150, ease: OUT }, { to: 0, ...BOUNCY }], delay: stagger(80) }, 0)
            .add(leds, { opacity: [0, 1, 0.2, 1, 0], scale: [0.6, 1.25, 1], duration: 460, ease: 'linear', delay: stagger(110) }, 260);
    },

    /** Người thò lên từ sau thư mục. */
    folderUser(fx, tl) {
        const folder = fx.part(poly([[0, 0], [256, 0], [256, 138], [144, 138], [144, 256], [0, 256]]), [128, 216]);
        const person = fx.part(box(144, 138, 256, 256), [192, 232]);
        tl.add(folder, { scaleY: [{ to: 0.84, duration: 120, ease: OUT }, { to: 1, ...BOUNCY }] }, 0)
            .add(person, { scale: [{ to: 0, duration: 110, ease: 'in(2)' }, { to: 1, ...BOUNCY }], y: [{ to: '24%', duration: 110 }, { to: 0, ...BOUNCY }] }, 0);
    },

    /** Ba người nhảy lên lần lượt như làn sóng. */
    people(fx, tl) {
        const people = [
            fx.part(poly([[0, 0], [128, 0], ...headArc(-90, -180), [72, 160], [0, 160]])),
            fx.part(poly([...headArc(-180, 0), [256, 170], [256, 256], [0, 256], [0, 170]])),
            fx.part(poly([[128, 0], [256, 0], [256, 160], [184, 160], ...headArc(0, -90)])),
        ];
        tl.add(people, { y: [{ to: '-22%', duration: 150, ease: OUT }, { to: 0, ...BOUNCY }], delay: stagger(85) }, 0);
    },

    /** Thời gian quay ngược: vành mũi tên quay một vòng, kim quay hai vòng. */
    rewind(fx, tl) {
        const hands = [112, 70, 181, 163];
        tl.add(fx.part(except(...hands)), { rotate: [0, -360], ...SOFT }, 0)
            .add(fx.part(box(...hands)), { rotate: [0, -720], duration: 720, ease: 'inOut(3)' }, 0);
    },

    /** Mũi tên hoàn tác quay một vòng ngược chiều. */
    undo(fx, tl) {
        tl.add(fx.part(null), { rotate: [0, -360], scale: [{ to: 0.8, duration: 120 }, { to: 1, ...BOUNCY }], ...SOFT }, 0);
    },

    /** Sao co lại, xoay bung ra cùng tia sáng. */
    star(fx, tl) {
        tl.add(fx.part(null, [128, 136]), {
            scale: [{ to: 0.35, duration: 130, ease: OUT }, { to: 1, ...BOUNCY }],
            rotate: { from: 0, to: 144, ...SOFT },
        }, 0);
        burst(fx, tl, 130);
    },

    /** Nắp hộp lưu trữ nhấc lên, tờ giấy rơi vào trong. */
    archive(fx, tl) {
        const body = fx.part(box(28, 106, 228, 256), [128, 208]);
        const paper = fx.extra('icon-fx-paper', 88, 104, 80, 48);
        const lid = fx.part(box(0, 0, 256, 104), [16, 104]);
        tl.add(lid, { rotate: [{ to: -26, duration: 170, ease: OUT }, { to: -26, duration: 170 }, { to: 0, ...BOUNCY }], y: [{ to: '-14%', duration: 170, ease: OUT }, { to: '-14%', duration: 170 }, { to: 0, ...BOUNCY }] }, 0)
            .add(paper, { y: ['-240%', '60%'], opacity: [0, 1, 1, 0], duration: 330, ease: 'in(2)' }, 60)
            .add(body, { scaleY: [{ to: 0.86, duration: 90, ease: OUT }, { to: 1, ...BOUNCY }] }, 360);
    },

    /** Khiên phồng lên chặn hai đợt sóng. */
    shield(fx, tl) {
        wave(fx, tl, 60, 2);
        tl.add(fx.part(null, [128, 140]), { scale: [{ to: 0.8, duration: 100, ease: OUT }, { to: 1.16, duration: 140, ease: OUT }, { to: 1, ...BOUNCY }] }, 0);
    },

    /** Nắp thùng rác bật mở, giấy vụn rơi vào, nắp đậy lại. */
    trash(fx, tl) {
        const scrap = fx.extra('icon-fx-paper', 106, 60, 44);
        const can = fx.part(box(44, 66, 212, 256), [128, 224]);
        const lid = fx.part(box(0, 0, 256, 64), [36, 60]);
        tl.add(lid, { rotate: [{ to: -42, duration: 160, ease: OUT }, { to: -42, duration: 190 }, { to: 0, ...BOUNCY }], y: [{ to: '-10%', duration: 160, ease: OUT }, { to: '-10%', duration: 190 }, { to: 0, ...BOUNCY }] }, 0)
            .add(scrap, { y: ['-230%', '120%'], x: ['60%', 0], rotate: [0, 200], opacity: [0, 1, 1, 0], duration: 340, ease: 'in(2)' }, 60)
            .add(can, { scaleY: [{ to: 0.86, duration: 90, ease: OUT }, { to: 1, ...BOUNCY }], scaleX: [{ to: 1.08, duration: 90, ease: OUT }, { to: 1, ...BOUNCY }] }, 360);
    },

    /** Thẻ lật một vòng trong không gian. */
    flip(fx, tl) {
        tl.add(fx.part(null), {
            rotateY: { from: 0, to: 360, duration: 760, ease: 'inOut(3)' },
            y: [{ to: '-16%', duration: 340, ease: OUT }, { to: 0, ...BOUNCY }],
        }, 0);
    },

    /** Vách ngăn thanh bên trượt sát mép rồi bật về. */
    panel(fx, tl) {
        const divider = [77, 57, 99, 199];
        fx.part(except(...divider));
        tl.add(fx.part(box(...divider)), { x: [{ to: '-18%', duration: 130, ease: OUT }, { to: '32%', duration: 200, ease: 'inOut(2)' }, { to: 0, ...BOUNCY }] }, 0);
    },

    /** Ba vạch menu rút lại rồi vươn ra lần lượt. */
    lines(fx, tl) {
        const rows = [[0, 96], [96, 160], [160, 256]].map(([y1, y2]) => fx.part(box(0, y1, 256, y2), [32, 128]));
        tl.add(rows, { scaleX: [{ to: 0.25, duration: 130, ease: OUT }, { to: 1, ...BOUNCY }], delay: stagger(60) }, 0);
    },

    /** Hai núm chỉnh trượt ngược chiều nhau. */
    sliders(fx, tl) {
        const rows = [fx.part(box(0, 0, 256, 128)), fx.part(box(0, 128, 256, 256))];
        tl.add(rows, { x: [{ to: (_, i) => (i ? '-22%' : '22%'), duration: 180, ease: OUT }, { to: (_, i) => (i ? '12%' : '-12%'), duration: 180, ease: 'inOut(2)' }, { to: 0, ...BOUNCY }] }, 0);
    },

    /** Ba chấm nảy lần lượt. */
    dots(fx, tl) {
        const dots = [[0, 94, 60], [94, 162, 128], [162, 256, 196]].map(([y1, y2, y]) => fx.part(box(0, y1, 256, y2), [128, y]));
        tl.add(dots, { scale: [{ to: 1.9, duration: 130, ease: OUT }, { to: 1, ...BOUNCY }], delay: stagger(70) }, 0);
    },

    /** Bánh răng lăn nửa vòng (6 cặp răng ⇒ dừng lại vẫn y hệt hình cũ). */
    gear(fx, tl) {
        tl.add(fx.part(null), { rotate: [0, 180], ...SOFT }, 0);
    },

    /** Dấu ✕ xoay nửa vòng và bật lại. */
    close(fx, tl) {
        tl.add(fx.part(null), { rotate: [0, 180], scale: [{ to: 0.5, duration: 120, ease: OUT }, { to: 1, ...BOUNCY }], ...SOFT }, 0);
    },

    /** Mũi tên vọt ra khỏi khung rồi bay vào từ phía bên kia. */
    dash(fx, tl) {
        tl.add(fx.part(null), {
            x: [{ to: '-14%', duration: 90, ease: OUT }, { to: '90%', duration: 170, ease: 'in(2)' }, { from: '-90%', to: 0, ...SOFT }],
            opacity: [{ to: 1, duration: 90 }, { to: 0, duration: 170 }, { from: 0, to: 1, duration: 160 }],
        }, 0);
    },

    /** Hai tờ chập làm một rồi tách ra. */
    copy(fx, tl) {
        const back = fx.part(poly([[72, 0], [256, 0], [256, 184], [176, 184], [176, 80], [72, 80]]));
        const front = fx.part(box(0, 80, 176, 256));
        tl.add(back, { x: [{ to: '-10%', duration: 130, ease: OUT }, { to: 0, ...BOUNCY }], y: [{ to: '10%', duration: 130, ease: OUT }, { to: 0, ...BOUNCY }] }, 0)
            .add(front, { x: [{ to: '10%', duration: 130, ease: OUT }, { to: 0, ...BOUNCY }], y: [{ to: '-10%', duration: 130, ease: OUT }, { to: 0, ...BOUNCY }] }, 0);
    },

    /** Kéo cắt hai nhát. */
    snip(fx, tl) {
        const pivot = [136, 128];
        const blades = [
            fx.part(poly([[0, 128], pivot, [136, 0], [256, 0], [256, 128], pivot, [136, 256], [0, 256]]), pivot),
            fx.part(poly([[0, 0], [136, 0], pivot, [256, 128], [256, 256], [136, 256], pivot, [0, 128]]), pivot),
        ];
        const open = (_, i) => (i ? 20 : -20);
        const shut = (_, i) => (i ? -22 : 22);
        tl.add(blades, {
            rotate: [{ to: open, duration: 120 }, { to: shut, duration: 90 }, { to: open, duration: 120 }, { to: shut, duration: 90 }, { to: 0, ...BOUNCY }],
            ease: 'inOut(2)',
        }, 0);
    },

    /** Mũi tên tải rơi xuyên qua khay, mũi tên mới rơi vào chỗ và khay nhún xuống. */
    download(fx, tl) {
        const arrow = [74, 0, 182, 160];
        tl.add(fx.part(box(...arrow)), {
            y: [{ to: '50%', duration: 170, ease: 'in(2)' }, { from: '-70%', to: 0, ...BOUNCY }],
            opacity: [{ to: 0, duration: 170 }, { from: 0, to: 1, duration: 120 }],
        }, 0)
            .add(fx.part(except(...arrow)), { y: [{ to: '12%', duration: 90, ease: OUT }, { to: 0, ...BOUNCY }] }, 150);
    },

    /** Bút viết một dòng. */
    write(fx, tl) {
        const ink = fx.extra('icon-fx-ink', 40, 226, 184, 16);
        tl.add(ink, { scaleX: [0, 1], duration: 360, ease: 'inOut(2)' }, 60)
            .add(ink, { opacity: [1, 0], duration: 220 }, 460)
            .add(fx.part(null, [40, 216]), {
                x: [{ to: '-8%', duration: 60 }, { to: '34%', duration: 360, ease: 'inOut(2)' }, { to: 0, ...SOFT }],
                y: [0, '-8%', 0, '-8%', 0, '-8%', 0].map((to) => ({ to, duration: 62 })),
            }, 0);
    },

    /** Dấu + xoay bật ra, người bên cạnh nhún theo. */
    invite(fx, tl) {
        const plus = [198, 100, 256, 172];
        tl.add(fx.part(except(...plus), [108, 208]), { scaleY: [{ to: 0.86, duration: 110, ease: OUT }, { to: 1, ...BOUNCY }] }, 0)
            .add(fx.part(box(...plus), [224, 136]), { scale: [{ to: 0, duration: 110, ease: 'in(2)' }, { to: 1, ...BOUNCY }], rotate: { from: -180, to: 0, ...SOFT } }, 0);
    },

    /** Cảnh báo: rung ngang tắt dần, sóng đỏ lan ra. */
    alarm(fx, tl) {
        wave(fx, tl, 0, 2);
        tl.add(fx.part(null), { x: ['0%', '-14%', '12%', '-9%', '6%', '-3%', '0%'], duration: 460, ease: 'inOut(2)' }, 0);
    },

    /** Hai dấu ✓ được vẽ lại lần lượt từ trái sang phải. */
    checks(fx, tl) {
        const ticks = [fx.part(poly([[0, 0], [160, 0], [160, 80], [96, 180], [0, 180]])), fx.part(poly([[160, 0], [256, 0], [256, 256], [96, 256], [96, 180], [160, 80]]))];
        ticks.forEach((el, i) => {
            el.style.clipPath = 'inset(-10% 100% -10% 0%)';
            tl.add(el, { clipPath: ['inset(-10% 100% -10% 0%)', 'inset(-10% 0% -10% 0%)'], duration: 300, ease: OUT }, i * 150);
        });
    },

    /** Chuông lắc, quả lắc văng ngược chiều. */
    bell(fx, tl) {
        const swing = { rotate: [0, 20, -17, 12, -7, 3, 0], duration: 760, ease: 'inOut(2)' };
        tl.add(fx.part(box(0, 0, 256, 200), [128, 24]), swing, 0)
            .add(fx.part(box(84, 202, 172, 256), [128, 24]), { ...swing, rotate: [0, -16, 24, -18, 10, -4, 0] }, 40);
    },

    /** Mặc định — thạch: bẹp xuống, vươn cao rồi rung về dáng cũ. */
    jelly(fx, tl) {
        tl.add(fx.part(null, [128, 224]), JELLY, 0);
    },
};

const JELLY = {
    scaleX: [{ to: 1.2, duration: 90, ease: OUT }, { to: 0.86, duration: 120, ease: OUT }, { to: 1, ...BOUNCY }],
    scaleY: [{ to: 0.74, duration: 90, ease: OUT }, { to: 1.2, duration: 120, ease: OUT }, { to: 1, ...BOUNCY }],
};

/**
 * Chạy hiệu ứng của một icon. Chờ một khung hình để bản sao mang đúng trạng thái SAU cú bấm.
 *
 * @param {SVGElement|HTMLElement|null} icon
 * @param {string} [name] tên trong `EFFECTS`; mặc định đọc `data-fx` của icon, không có thì `jelly`
 */
export function playIcon(icon, name = icon?.dataset?.fx) {
    if (!icon || !bulkMotionAllowed()) return;
    requestAnimationFrame(() => {
        // Cú bấm vừa gỡ icon khỏi trang (nút xoá từ khoá, menu đóng lại): không còn gì để diễn.
        if (!icon.isConnected || !icon.getClientRects().length) return;
        running.get(icon)?.();

        const fx = openStage(icon);
        const stop = () => {
            tl.cancel();
            fx.close();
            icon.style.removeProperty('visibility');
            running.delete(icon);
        };
        const tl = createTimeline({ onComplete: stop });
        running.set(icon, stop);
        (EFFECTS[name] ?? EFFECTS.jelly)(fx, tl);
        icon.style.visibility = 'hidden';
    });
}

/** `onClickCapture` cho cả một thanh công cụ: icon nằm trực tiếp trong nút vừa bấm chạy hiệu ứng của nó. */
export function playPressedIcon(event) {
    const icons = event.target?.closest?.('button')?.querySelectorAll(':scope > svg') ?? [];
    // Một nút có thể mang hai icon cho hai cỡ màn hình — chỉ cái đang hiện mới chạy.
    playIcon([...icons].find((icon) => icon.getClientRects().length));
}
