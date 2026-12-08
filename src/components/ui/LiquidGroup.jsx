import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { DROPLET, LiquidBody, SLIDE } from '../../utils/liquidMotion';
import { createRefraction, REST_STRENGTH } from '../../utils/liquidRefraction';

const ITEM_SELECTOR = '[data-liquid-key]';
/**
 * Mục thấp hơn chừng này (px) thì viên kính chỉ TRƯỢT ÊM (SLIDE), không nhảy kiểu giọt nước: trên
 * một nút 28px, cú vươn/dẹt không đủ chỗ để đọc ra hình dạng — chỉ thấy một cục rung rinh. Thanh
 * bên (37px), chu kỳ thanh toán (41px) nhảy; nút List/Grid (28px), tab ngăn Thông tin (30px), tab
 * Cài đặt (32px) trượt.
 */
const DROPLET_MIN_SIZE = 34;

function findItem(group, key) {
    for (const item of group.querySelectorAll(ITEM_SELECTOR)) {
        if (item.dataset.liquidKey === key && item.closest('[data-liquid-group]') === group) return item;
    }
    return null;
}

/**
 * Khung của `item` trong hệ toạ độ mà viên kính (`absolute` trong nhóm) dùng: tính từ khung đệm
 * của nhóm, cộng phần đã cuộn — viên kính nằm trong nội dung cuộn nên cuộn theo nội dung. Chia
 * cho tỉ lệ co giãn hiện tại của nhóm (hộp thoại đang chạy hiệu ứng `animate-glass-in` 0.96 → 1).
 */
/**
 * Bán kính bo góc của mục — đọc `getComputedStyle` (bắt trình duyệt tính lại style) nên nhớ theo
 * phần tử: bo góc của một nút không đổi trong đời nó. WeakMap để mục bị gỡ khỏi DOM tự được dọn.
 */
const radiusCache = new WeakMap();

function itemRadius(item) {
    let radius = radiusCache.get(item);
    if (radius === undefined) {
        radius = parseFloat(getComputedStyle(item).borderTopLeftRadius) || 0;
        radiusCache.set(item, radius);
    }
    return radius;
}

function measure(group, item) {
    const g = group.getBoundingClientRect();
    const r = item.getBoundingClientRect();
    const sx = group.offsetWidth ? g.width / group.offsetWidth : 1;
    const sy = group.offsetHeight ? g.height / group.offsetHeight : 1;
    const l = (r.left - g.left) / sx - group.clientLeft + group.scrollLeft;
    const t = (r.top - g.top) / sy - group.clientTop + group.scrollTop;
    const w = r.width / sx;
    const h = r.height / sy;
    const radius = Math.min(itemRadius(item), w / 2, h / 2);
    return { l, t, r: l + w, b: t + h, radius };
}

/**
 * Vùng giọt được phép chiếm: nếu nhóm là khung cuộn (thanh bên `overflow-y-auto`, chu kỳ thanh
 * toán `overflow-x-auto`) thì mọi thứ thò ra ngoài khung đệm bị cắt — kể cả góc bo của giọt đang
 * phình. Toạ độ cùng hệ với `measure` (gốc ở khung đệm, tính cả phần nội dung đã cuộn).
 */
const overflowCache = new WeakMap();

function measureBounds(group, { fresh = false } = {}) {
    // `overflow` của nhóm gần như không bao giờ đổi — đọc lại chỉ khi đổi cỡ (ResizeObserver).
    let clip = fresh ? undefined : overflowCache.get(group);
    if (!clip) {
        const cs = getComputedStyle(group);
        clip = { x: cs.overflowX !== 'visible', y: cs.overflowY !== 'visible' };
        overflowCache.set(group, clip);
    }
    const clipX = clip.x;
    const clipY = clip.y;
    if (!clipX && !clipY) return null;
    return {
        l: clipX ? group.scrollLeft : -Infinity,
        r: clipX ? group.scrollLeft + group.clientWidth : Infinity,
        t: clipY ? 0 : -Infinity,
        b: clipY ? group.scrollHeight : Infinity,
    };
}

/**
 * Nhóm lựa chọn kiểu Liquid Glass (iOS 26): thanh bên, tab, nút phân đoạn.
 *
 * Mỗi mục là một phần tử con (sâu bao nhiêu cũng được) mang `data-liquid-key="…"`. Mục đang chọn
 * (`activeKey`) có một GIỌT KÍNH nằm dưới chữ — mục không tự tô nền "đang chọn" nữa, chỉ đổi màu
 * chữ/icon như cũ (và nên có `aria-current` / `aria-pressed` cho trình đọc màn hình).
 *
 * Khi đổi lựa chọn, giọt kính NHẢY sang mục mới như một giọt nước: vươn dài ra (mép sau còn dính),
 * bứt đi, đáp xuống dẹt lại rồi nảy về — trong lúc bay nó được nhấc lên (to hơn chút, bóng đổ
 * xa hơn) và một lớp kính trong hiện trên chữ. Nhóm NHỎ (mục thấp hơn `DROPLET_MIN_SIZE`) thì
 * viên kính chỉ trượt êm. Toàn bộ chuyển động ở utils/liquidMotion.js.
 *
 * Lớp kính trong KHÚC XẠ chữ nó bay qua (20/11/2026, chỉ Chromium — utils/liquidRefraction.js): thân
 * giọt phóng nhẹ, vành giọt uốn cong chữ, viền chữ có ánh tán sắc. Trình duyệt khác giữ lớp kính
 * trong không bẻ cong như cũ.
 *
 * VỆT KHÚC XẠ (08/12/2026): giọt nhảy xong để lại phía sau một dải màu quang phổ đậm → nhạt rồi co
 * lại (`.liquid-wake`, chuyển động ở utils/liquidMotion.js, màu ở styles/liquid-glass.css). Chỉ nhóm
 * giọt nước (mục cao từ `DROPLET_MIN_SIZE`) có; chạy cả ở chế độ kính Tiết kiệm vì chỉ dời một lớp GPU.
 *
 * MÀU GIỌT: mục mang `data-liquid-tint="<màu CSS>"` (vd. `var(--hue-blue)`) thì giọt đang chọn ánh
 * màu đó (thanh bên: mỗi mục một màu icon, giọt nhuộm theo mục đang chọn, đổi màu dần khi nhảy).
 *
 * Phần tử nhóm tự có `position: relative` + `isolation: isolate` (lớp `components`, nên
 * `fixed`/`absolute` truyền qua `className` vẫn thắng). Mọi prop khác (onClick, style, role, ref…)
 * được chuyển nguyên cho phần tử nhóm.
 *
 * @param {object} props
 * @param {string} [props.as='div'] Thẻ HTML của nhóm (`nav`, `div`…)
 * @param {string|null} [props.activeKey] Khoá của mục đang chọn
 * @param {boolean} [props.glassy=false] Giữ lớp thấu kính khúc xạ cả lúc giọt đứng yên (thanh bên) —
 *   xem `.is-glassy` trong styles/liquid-glass.css. Chỉ có tác dụng ở Chromium.
 */
export default function LiquidGroup({ as: Tag = 'div', activeKey = null, glassy = false, className = '', ref, children, ...rest }) {
    const groupRef = useRef(null);
    const pillRef = useRef(null);
    const lensRef = useRef(null);
    const wakeRef = useRef(null);
    const bodyRef = useRef(null);
    const refractionRef = useRef(null);
    const lastActiveKeyRef = useRef(undefined);

    const setGroupRef = useCallback(
        (el) => {
            groupRef.current = el;
            if (typeof ref === 'function') return ref(el);
            if (ref) ref.current = el;
            return undefined;
        },
        [ref],
    );

    /** Giọt kính + lớp kính trong đi chung một hình dạng; tạo lần đầu cần tới (chỉ trong effect). */
    const getBody = useCallback(() => {
        if (!bodyRef.current) {
            refractionRef.current = createRefraction(lensRef.current, { rest: glassy ? REST_STRENGTH : 0 });
            const refraction = refractionRef.current;
            bodyRef.current = new LiquidBody(
                [pillRef.current, lensRef.current],
                refraction
                    ? {
                          wake: wakeRef.current,
                          onBase: (w, h, radius) => refraction.resize(w, h, radius),
                          onRender: (lift) => refraction.setStrength(lift),
                      }
                    : { wake: wakeRef.current },
            );
        }
        return bodyRef.current;
        // `glassy` đổi sau lần tạo đầu thì không áp lại — nhóm đặt cố định một giá trị suốt đời.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    /** Đo lại vị trí mục đang chọn ở khung hình kế (gộp nhiều lần gọi trong một khung thành một). */
    const resyncFrameRef = useRef(0);
    const freshBoundsRef = useRef(false);
    const resync = useCallback(() => {
        resyncFrameRef.current = 0;
        const group = groupRef.current;
        if (!group) return;
        const body = getBody();
        const key = lastActiveKeyRef.current;
        const item = key == null ? null : findItem(group, key);
        if (!body.placed) return;
        if (!item) {
            // Mục đang chọn vừa rời DOM: giấu giọt; khi mục quay lại, render kế sẽ đặt lại (đồng bộ).
            if (body.visible) body.setVisible(false);
            body.placed = false;
            return;
        }
        const box = measure(group, item);
        body.setBounds(measureBounds(group, { fresh: freshBoundsRef.current }));
        freshBoundsRef.current = false;
        if (body.isMoving) body.retarget(box);
        else if (!body.isAt(box)) body.snap(box);
    }, [getBody]);
    const scheduleResync = useCallback(() => {
        if (!resyncFrameRef.current) resyncFrameRef.current = requestAnimationFrame(resync);
    }, [resync]);

    // Không có mảng phụ thuộc: chạy sau MỌI lần render, vì mục có thể dời chỗ mà `activeKey` không
    // đổi (danh sách nhãn nạp xong chèn thêm hàng phía trên "Thùng rác"…).
    //
    // Hiệu năng (06/11/2026): chỉ ĐO NGAY (đồng bộ, trong lúc React commit) khi phải phản ứng tức thì —
    // lần hiện đầu, hoặc `activeKey` vừa đổi (cú nhảy phải bắt đầu ở đúng khung hình của cú bấm). Các
    // lần render khác (thanh bên render lại theo tiến trình tải lên, đếm thông báo…) chỉ hẹn đo ở
    // khung hình kế: không còn ép trình duyệt tính bố cục giữa lúc React đang ghi DOM, và nhiều lần
    // render trong một khung chỉ đo một lần.
    useLayoutEffect(() => {
        const group = groupRef.current;
        const body = getBody();
        const keyChanged = lastActiveKeyRef.current !== activeKey;
        lastActiveKeyRef.current = activeKey;

        if (!keyChanged && body.placed) {
            scheduleResync();
            return;
        }

        const item = activeKey == null ? null : findItem(group, activeKey);
        if (!item) {
            if (body.visible) body.setVisible(false);
            body.placed = false;
            return;
        }

        // Màu của mục đang chọn (nếu có) nhuộm giọt — CSS chuyển màu dần trong lúc nhảy.
        pillRef.current.style.setProperty('--tint', item.dataset.liquidTint || 'transparent');

        const box = measure(group, item);
        body.setBounds(measureBounds(group));
        body.setParams(box.b - box.t >= DROPLET_MIN_SIZE ? DROPLET : SLIDE);
        if (keyChanged && body.visible) body.jump(box);
        else if (body.isMoving) body.retarget(box);
        else if (!body.isAt(box)) body.snap(box);

        if (!body.visible) body.setVisible(true, { instant: true });
    });

    // Mục đang chọn có thể chưa có trong DOM ở lần render đầu (danh sách nạp sau): `placed` vẫn
    // false nên lần render kế sẽ đo đồng bộ như cũ — xem nhánh `!body.placed` ở trên.

    // Bám theo bố cục: thu/mở thanh bên, đổi cỡ cửa sổ, phông chữ nạp xong.
    useEffect(() => {
        const group = groupRef.current;
        const onResize = () => {
            freshBoundsRef.current = true;
            scheduleResync();
        };
        const observer = new ResizeObserver(onResize);
        observer.observe(group);
        document.fonts?.ready.then(scheduleResync);
        return () => {
            observer.disconnect();
            cancelAnimationFrame(resyncFrameRef.current);
            resyncFrameRef.current = 0;
        };
    }, [scheduleResync]);

    // Gỡ bộ lọc khúc xạ (nằm trong một <svg> chung ở <body>) khi nhóm rời trang.
    useEffect(
        () => () => {
            refractionRef.current?.destroy();
            refractionRef.current = null;
            bodyRef.current = null;
        },
        [],
    );

    return (
        <Tag ref={setGroupRef} data-liquid-group="" className={`liquid-group ${glassy ? 'is-glassy' : ''} ${className}`} {...rest}>
            <span ref={pillRef} aria-hidden="true" className="liquid-pill" />
            <span ref={lensRef} aria-hidden="true" className="liquid-lens" />
            <span ref={wakeRef} aria-hidden="true" className="liquid-wake" />
            {children}
        </Tag>
    );
}
