import { lazy } from 'react';

/**
 * `React.lazy` tải trước được: gọi `preload()` lúc con trỏ vừa chạm tới nút, tới lúc bấm thì vẽ
 * thẳng component.
 *
 * Chỉ `import()` sớm là chưa đủ: `lazy` luôn đợi promise, nên module có sẵn trong bộ nhớ vẫn vẽ màn
 * chờ một nhịp (và React giữ màn chờ đó tới 300ms). Ở đây module đã tải được trao ĐỒNG BỘ.
 *
 * @template T
 * @param {() => Promise<{default: T}>} load
 */
export function preloadable(load) {
    let loaded = null;
    let pending = null;
    const start = () => {
        pending ??= load().then(
            (module) => (loaded = module),
            (error) => {
                pending = null; // hỏng mạng: lần sau thử lại
                throw error;
            },
        );
        return pending;
    };
    return {
        Component: lazy(() => (loaded ? { then: (resolve) => resolve(loaded) } : start())),
        preload: () => {
            start().catch(() => {});
        },
    };
}
