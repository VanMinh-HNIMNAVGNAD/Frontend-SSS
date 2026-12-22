import { CaretRight as ChevronRight, HardDrives as HardDrive } from '@phosphor-icons/react';

import { useLayoutEffect, useRef } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { slideInEnd } from '../../utils/motion';

/**
 * Đường dẫn thư mục, đồng thời là TIÊU ĐỀ của trang (26/10/2026): chặng đang đứng to và đậm như
 * tiêu đề các trang khác ("Gần đây", "Thùng rác"…), các chặng phía trước nhỏ hơn, màu mực nhạt. Bản
 * cũ là một dòng chữ 14px với icon ngôi nhà, nên "Tệp của tôi" trông như một dòng phụ trong khi
 * trang nào khác cũng có tiêu đề 20px.
 *
 * @param {Array<{id: string, name?: string, nameKey?: string}>} path Các chặng SAU gốc
 * @param {(id: string|null) => void} onNavigate null = về gốc
 * @param {string} [rootLabel] Tên gốc — mặc định "Tệp của tôi"
 * @param {React.ComponentType} [rootIcon] Icon gốc — mặc định ổ đĩa như ở thanh bên
 * @param {boolean} [allowDrop] Cho phép thả mục vào gốc hoặc thư mục trên đường dẫn
 */
export default function Breadcrumb({ path = [], onNavigate, rootLabel, rootIcon: RootIcon = HardDrive, allowDrop = false }) {
    const { t } = useLanguage();
    const atRoot = path.length === 0;

    // Trên màn hình hẹp, giữ tên thư mục đang mở trong khung nhìn. Đi sâu thêm một cấp (dãy cũ là
    // phần đầu của dãy mới): chặng mới trượt vào. Đi lên hay nhảy sang nhánh khác thì không.
    const navRef = useRef(null);
    const idsKey = path.map((p) => p.id).join('/');
    const lastIdsRef = useRef(idsKey);
    useLayoutEffect(() => {
        const nav = navRef.current;
        if (nav) nav.scrollLeft = nav.scrollWidth;
        const ids = idsKey ? idsKey.split('/') : [];
        const prev = lastIdsRef.current ? lastIdsRef.current.split('/') : [];
        lastIdsRef.current = idsKey;
        const deeper = ids.length === prev.length + 1 && prev.every((id, i) => ids[i] === id);
        if (deeper) slideInEnd(nav?.lastElementChild);
    }, [idsKey]);

    return (
        <nav ref={navRef} className="flex items-center gap-1 min-w-0 overflow-x-auto py-0.5">
            <button
                onClick={() => onNavigate && onNavigate(null)}
                data-file-drop={allowDrop ? 'root' : undefined}
                aria-current={atRoot ? 'page' : undefined}
                className={`flex items-center gap-2.5 shrink-0 transition-colors cursor-pointer ${
                    atRoot ? 'text-[var(--ink)]' : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
            >
                <RootIcon className="w-[22px] h-[22px] shrink-0 text-[var(--ink-muted)]" />
                <span className={atRoot ? 'text-[22px] leading-7 font-normal' : 'text-[15px] font-medium'}>
                    {rootLabel ?? t('breadcrumb.myDriveRoot')}
                </span>
            </button>

            {path.map((item, index) => {
                const isLast = index === path.length - 1;
                return (
                    <div key={item.id || index} className="flex items-center gap-1 min-w-0 shrink-0">
                        <ChevronRight className="w-4 h-4 shrink-0 text-[var(--ink-subtle)]" />
                        <button
                            onClick={() => onNavigate && onNavigate(item.id)}
                            data-file-drop={allowDrop ? 'crumb' : undefined}
                            data-folder-id={allowDrop ? item.id : undefined}
                            aria-current={isLast ? 'page' : undefined}
                            title={item.nameKey ? t(item.nameKey) : item.name}
                            className={`truncate max-w-[16rem] transition-colors cursor-pointer ${
                                isLast
                                    ? 'text-[22px] leading-7 font-normal text-[var(--ink)]'
                                    : 'text-[15px] font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]'
                            }`}
                        >
                            {item.nameKey ? t(item.nameKey) : item.name}
                        </button>
                    </div>
                );
            })}
        </nav>
    );
}
