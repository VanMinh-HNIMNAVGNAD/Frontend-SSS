import { useRef } from 'react';
import { House, HardDrives, UsersThree, Star, List } from '@phosphor-icons/react';
import { useFiles } from '../../context/FileContext';
import { useLanguage } from '../../context/LanguageContext';
import NewButton from './NewButton';
import { playIcon } from '../../utils/iconMotion';

function TabButton({ icon: Icon, fx, label, isActive, onClick }) {
    const iconRef = useRef(null);
    return (
        <button
            type="button"
            onClick={() => {
                playIcon(iconRef.current?.querySelector('svg'), fx);
                onClick();
            }}
            aria-current={isActive ? 'page' : undefined}
            className="flex-1 min-w-0 flex flex-col items-center gap-0.5 pt-1 pb-0.5 cursor-pointer select-none"
        >
            {/* Mục hiện tại dùng cả biểu tượng đặc và nhãn đậm. */}
            <span
                ref={iconRef}
                className={`relative flex items-center justify-center h-8 w-14 rounded-full transition-colors duration-150 ${
                    isActive ? 'bg-[var(--row-selected)] text-[var(--selected-ink)] shadow-[var(--elev-1)]' : ''
                }`}
            >
                <Icon size={22} weight={isActive ? 'fill' : 'regular'} />
            </span>
            <span
                className={`max-w-full truncate px-0.5 text-[11px] leading-tight ${
                    isActive ? 'font-bold text-[var(--selected-ink)]' : 'font-medium text-[var(--ink-muted)]'
                }`}
            >
                {label}
            </span>
        </button>
    );
}

export default function MobileNav({ toggleSidebar }) {
    const { t } = useLanguage();
    const { activeTab, setActiveTab, currentSharedDriveId, currentFolderId } = useFiles();
    // Danh sách bộ nhớ đã có nút tạo riêng. Tải lên khi đang ở bên trong một bộ nhớ.
    const canCreateHere = activeTab === 'home' || activeTab === 'my-drive'
        || (activeTab === 'shared-drives' && (currentSharedDriveId || currentFolderId));

    return (
        <nav
            aria-label={t('mobileNav.aria')}
            className="lg:hidden shrink-0 flex items-stretch px-1 pt-1 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))]"
        >
            <TabButton icon={House} fx="home" label={t('nav.home')} isActive={activeTab === 'home'} onClick={() => setActiveTab('home')} />
            <TabButton
                icon={HardDrives}
                fx="drives"
                label={t('mobileNav.myDrive')}
                isActive={activeTab === 'my-drive'}
                onClick={() => setActiveTab('my-drive')}
            />
            <TabButton
                icon={UsersThree}
                fx="people"
                label={t('mobileNav.shared')}
                isActive={activeTab === 'shared-with-me'}
                onClick={() => setActiveTab('shared-with-me')}
            />
            <TabButton
                icon={Star}
                fx="star"
                label={t('mobileNav.starred')}
                isActive={activeTab === 'starred'}
                onClick={() => setActiveTab('starred')}
            />
            {canCreateHere ? (
                <div className="flex-1 min-w-0 flex items-center justify-center">
                    <NewButton variant="mobile" />
                </div>
            ) : (
                <TabButton icon={List} fx="lines" label={t('mobileNav.menu')} isActive={false} onClick={toggleSidebar} />
            )}
        </nav>
    );
}
