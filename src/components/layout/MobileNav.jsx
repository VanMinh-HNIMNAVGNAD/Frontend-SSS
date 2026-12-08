import { House, HardDrives, UsersThree, Star, List } from '@phosphor-icons/react';
import { useFiles } from '../../context/FileContext';
import { useLanguage } from '../../context/LanguageContext';
import NewButton from './NewButton';

/**
 * Điều hướng cho ĐIỆN THOẠI / tablet dọc (< 1024px, cùng ngưỡng với ngăn kéo thanh bên).
 *
 * Vì sao có: trước đây trên điện thoại chỉ có một nút ☰ ở góc trên — muốn sang "Chia sẻ" hay tạo
 * thư mục đều phải mở ngăn kéo, và người dùng không có dấu hiệu nào cho biết mình đang đứng ở đâu.
 * Thanh tab dưới đáy (vùng ngón cái với tới) cho thấy bốn đích hay dùng nhất và đích đang chọn;
 * mọi mục còn lại (Nhãn, Thùng rác, Billing…) vẫn ở ngăn kéo qua nút "Menu". Nút "+" nổi ở góc
 * phải là hành động chính — cùng menu với nút "Mới" của thanh bên.
 *
 * Thanh nằm TRONG luồng của cột nội dung (MainLayout), dưới `<main>`, không phải `fixed`: nội dung
 * tự co lại nhường chỗ nên không cần chừa padding đáy và không có hàng nào bị che.
 */

/** Tab nào thì nút "+" mới có nghĩa: nơi người dùng đang nhìn danh sách tệp của chính mình. */
const FAB_TABS = new Set(['home', 'my-drive', 'shared-drives']);

function TabButton({ icon: Icon, label, isActive, onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-current={isActive ? 'page' : undefined}
            className="flex-1 min-w-0 flex flex-col items-center gap-0.5 pt-1 pb-0.5 cursor-pointer select-none"
        >
            {/* Viên thuốc sau icon = trạng thái "đang ở đây" — đọc được ngay cả khi không phân biệt màu. */}
            <span
                className={`flex items-center justify-center h-8 w-14 rounded-full transition-colors duration-150 ${
                    isActive ? 'bg-[var(--row-selected)]' : ''
                }`}
            >
                <Icon size={22} weight={isActive ? 'fill' : 'regular'} className="text-[var(--ink)]" />
            </span>
            <span
                className={`max-w-full truncate px-0.5 text-[11px] leading-tight ${
                    isActive ? 'font-semibold text-[var(--ink)]' : 'font-medium text-[var(--ink-muted)]'
                }`}
            >
                {label}
            </span>
        </button>
    );
}

export default function MobileNav() {
    const { t } = useLanguage();
    const { activeTab, setActiveTab, toggleSidebar } = useFiles();

    return (
        <>
            {FAB_TABS.has(activeTab) && (
                <div className="lg:hidden fixed right-4 bottom-[calc(env(safe-area-inset-bottom,0px)+5.5rem)] z-30">
                    <NewButton variant="fab" />
                </div>
            )}

            <nav
                aria-label={t('mobileNav.aria')}
                className="lg:hidden shrink-0 flex items-stretch rounded-[22px] bg-[var(--shell-main)] px-1 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom,0px))] shadow-[var(--shell-raised-shadow)]"
            >
                <TabButton icon={House} label={t('nav.home')} isActive={activeTab === 'home'} onClick={() => setActiveTab('home')} />
                <TabButton
                    icon={HardDrives}
                    label={t('mobileNav.myDrive')}
                    isActive={activeTab === 'my-drive'}
                    onClick={() => setActiveTab('my-drive')}
                />
                <TabButton
                    icon={UsersThree}
                    label={t('mobileNav.shared')}
                    isActive={activeTab === 'shared-with-me'}
                    onClick={() => setActiveTab('shared-with-me')}
                />
                <TabButton
                    icon={Star}
                    label={t('mobileNav.starred')}
                    isActive={activeTab === 'starred'}
                    onClick={() => setActiveTab('starred')}
                />
                <TabButton icon={List} label={t('mobileNav.menu')} isActive={false} onClick={toggleSidebar} />
            </nav>
        </>
    );
}
