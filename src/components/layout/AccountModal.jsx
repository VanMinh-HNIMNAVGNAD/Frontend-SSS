import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useFiles } from '../../context/FileContext';
import { useLanguage } from '../../context/LanguageContext';
import { useUploadActions } from '../../context/UploadContext';
import { User as UserIcon, SignOut as LogOut, CreditCard, CaretRight as ChevronRight, GearSix as Settings } from '@phosphor-icons/react';
import UserProfileModal from '../modals/UserProfileModal';
import Modal from '../common/Modal';
import Button from '../common/Button';
import AccountSwitcher from './AccountSwitcher';
import FramedAvatar from '../ui/FramedAvatar';
import useMySubscription from '../../hooks/useMySubscription';
import { PLAN_TERM_KEY, formatPlanDate } from '../../constants/billing';
import { displayPlanName } from '../../utils/planName';
import { localeTagOf } from '../../utils/locale';
import { popIn, popoverIn } from '../../utils/motion';

/** Tệp còn dở — rời trang (chuyển / thêm / đăng xuất tài khoản) là dừng chúng. */
const UNFINISHED_UPLOAD = new Set(['pending', 'uploading', 'confirming', 'paused']);

export default function AccountModal({ isOpen, onClose, toggleRef, onOpenSettings }) {
    const { user, logout, signOutAccount, signedInAccounts } = useAuth();
    const { setActiveTab } = useFiles();
    const { t, language } = useLanguage();
    // Chỉ các hàm + ref — KHÔNG `useUpload()`: menu này không được render lại theo từng % tải lên.
    const { uploadQueueRef } = useUploadActions();
    const modalRef = useRef(null);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    // Gói đang dùng (##87) — hỏi lại mỗi lần mở menu, xem `useMySubscription`.
    const { subscription } = useMySubscription(Boolean(isOpen));

    /**
     * Rời phiên này khi còn tệp đang tải lên là dừng chúng (trang tải lại). Hỏi trước — tệp lớn
     * thì tải tiếp được sau, tệp nhỏ thì phải tải lại. `{ count, run }` | null.
     */
    const [leavePrompt, setLeavePrompt] = useState(null);
    const guardUploads = useCallback((run) => {
        const count = (uploadQueueRef.current || []).filter((j) => UNFINISHED_UPLOAD.has(j.status)).length;
        if (count > 0) setLeavePrompt({ count, run });
        else run();
    }, [uploadQueueRef]);
    const confirmLeave = () => {
        const run = leavePrompt?.run;
        setLeavePrompt(null);
        run?.();
    };

    useEffect(() => {
        const handleClickOutside = (e) => {
            // Nút ảnh đại diện tự đóng menu ở onClick. Đóng từ mousedown sẽ khiến nó mở lại.
            if (isProfileOpen || leavePrompt || toggleRef.current?.contains(e.target)) return;
            if (modalRef.current && !modalRef.current.contains(e.target)) {
                onClose && onClose();
            }
        };

        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && isOpen) {
                onClose && onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            window.addEventListener('keydown', handleKeyDown);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, onClose, isProfileOpen, leavePrompt, toggleRef]);

    // Menu nở ra từ ảnh đại diện, các hàng hiện lần lượt (anime.js) — một lần cho mỗi lượt mở.
    const rowsRef = useRef(null);
    useLayoutEffect(() => {
        if (!isOpen) return;
        popoverIn(modalRef.current, [...(rowsRef.current?.children ?? [])]);
        popIn(modalRef.current?.querySelector('.af'), 0.5);
    }, [isOpen]);

    if (!isOpen) return null;

    // logout() gọi POST /auth/logout (xoá cookie refreshToken HttpOnly + thu hồi phiên
    // trong DB) rồi TẢI LẠI trang về /login. Không `navigate` ở đây: chuyển trang kiểu SPA
    // giữ nguyên panel AI và danh sách tệp của người vừa đăng xuất cho người kế tiếp (##69).
    //
    // Có tài khoản khác cùng đăng nhập (##89): "Đăng xuất tài khoản này" chỉ rời tài khoản đang
    // dùng và vào luôn tài khoản kế tiếp; "Đăng xuất tất cả" là hành vi cũ — máy không còn ai.
    const otherAccountCount = Array.isArray(signedInAccounts)
        ? signedInAccounts.filter((a) => !a.isCurrent && a.id !== user?.id).length
        : 0;
    const handleLogout = () => guardUploads(() => logout());
    const handleLogoutCurrent = () => guardUploads(() => signOutAccount(user?.id));

    const getProviderBadge = (provider) => {
        if (provider === 'google') return 'Google';
        if (provider === 'github') return 'GitHub';
        return 'cloudSSS';
    };

    const initialLetter = (user?.fullName || user?.email || 'U').charAt(0).toUpperCase();

    // Dòng gói dưới huy hiệu tài khoản. 'loading' / 'error' KHÔNG được hiện thành "Miễn phí" —
    // đoán sai gói ngay trong menu tài khoản là đúng kiểu lỗi ##87 đang sửa.
    const hasPlan = Boolean(subscription && typeof subscription === 'object' && subscription.planName);
    const planText = (() => {
        if (subscription === 'loading') return t('profile.plan.loadingShort');
        if (subscription === 'error') return t('profile.plan.unavailableShort');
        if (!hasPlan) return t('profile.plan.freeName');
        const termKey = PLAN_TERM_KEY[subscription.billingCycle];
        const name = displayPlanName(subscription.planName, language);
        return termKey ? `${name} · ${t(termKey)}` : name;
    })();
    const planUntil = hasPlan
        ? t('account.planUntil', { date: formatPlanDate(subscription.endDate, localeTagOf(language)) })
        : null;

    const openBilling = () => {
        setActiveTab?.('billing');
        onClose && onClose();
    };

    // z-[60]: trên bảng tiến trình tải lên (z-50, góc dưới phải) — menu dài thêm danh sách tài
    // khoản (##89) là chạm tới nó, và menu đang mở là thứ người dùng đang thao tác.
    return (
        <div 
            ref={modalRef}
            className="popup-surface absolute top-full right-0 mt-2 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl overflow-hidden z-[60] text-gray-800 dark:text-gray-200 text-left cursor-default"
        >
            <div ref={rowsRef} className="max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain p-3">
            {/* User Details */}
            <div className="flex items-center gap-4 p-3 rounded-2xl bg-[var(--panel)]">
                <FramedAvatar
                    src={user?.avatarUrl}
                    name={initialLetter}
                    frame={user?.avatarFrame}
                    size={56}
                />
                <div className="flex-1 min-w-0">
                    <h4 className="text-[15px] font-semibold text-[var(--ink)] truncate">{user?.fullName || t('profile.defaultName')}</h4>
                    <p className="text-xs text-[var(--ink-muted)] truncate">{user?.email || 'user@cloudsss.com'}</p>
                    <span className="chip mt-1 px-2 py-0.5 text-[11px]">
                        {t('account.providerBadge', { provider: getProviderBadge(user?.provider) })}
                    </span>
                </div>
            </div>

            {/* Gói đang dùng — bấm là sang trang Gói dịch vụ. */}
            <button
                type="button"
                onClick={openBilling}
                className="mt-2 w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl border border-divider transition-colors text-left cursor-pointer hover:bg-[var(--row-hover)]"
            >
                <CreditCard className="w-4 h-4 shrink-0 text-[var(--ink-muted)]" />
                <span className="flex-1 min-w-0">
                    <span className="block text-xs text-[var(--ink-muted)]">
                        {t('profile.plan.sectionTitle')}
                    </span>
                    <span className="block text-sm font-semibold text-gray-900 dark:text-gray-100 truncate" title={planText}>
                        {planText}
                    </span>
                    {planUntil && (
                        <span className="block text-xs text-gray-500 dark:text-gray-400 truncate">{planUntil}</span>
                    )}
                </span>
                <ChevronRight className="w-4 h-4 shrink-0 text-gray-400 dark:text-gray-500" />
            </button>

            {/* Các tài khoản khác đang đăng nhập trên trình duyệt này (##89) */}
            <AccountSwitcher guard={guardUploads} onNavigate={onClose} />

            {/* Menu Options */}
            <div className="mt-2 pt-2 space-y-1 border-t border-divider">
                <button
                    onClick={() => {
                        setIsProfileOpen(true);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 text-sm text-[var(--ink)] rounded-xl transition-colors text-left cursor-pointer hover:bg-[var(--row-hover)]"
                >
                    <UserIcon className="w-[18px] h-[18px] text-[var(--ink-muted)]" />
                    {t('account.myAccount')}
                </button>
                <button
                    type="button"
                    onClick={onOpenSettings}
                    className="w-full flex items-center gap-3 px-3 py-2 text-sm text-[var(--ink)] rounded-xl transition-colors text-left cursor-pointer hover:bg-[var(--row-hover)]"
                >
                    <Settings className="w-[18px] h-[18px] text-[var(--ink-muted)]" />
                    {t('header.settings')}
                </button>
                {otherAccountCount > 0 && (
                    <button
                        onClick={handleLogoutCurrent}
                        className="w-full flex items-center gap-3 px-3 py-2 text-sm text-[var(--ink)] rounded-xl transition-colors text-left cursor-pointer hover:bg-[var(--row-hover)]"
                    >
                        <LogOut className="w-[18px] h-[18px] text-[var(--ink-muted)]" />
                        {t('account.logoutCurrent')}
                    </button>
                )}
                <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-3 py-2 text-sm text-[var(--tone-danger)] rounded-xl transition-colors text-left font-medium cursor-pointer hover:bg-[var(--row-hover)]"
                >
                    <LogOut className="w-[18px] h-[18px]" />
                    {otherAccountCount > 0 ? t('account.logoutAll') : t('account.logout')}
                </button>
            </div>

            {/* Còn tệp đang tải lên mà sắp rời phiên này */}
            <Modal
                isOpen={Boolean(leavePrompt)}
                onClose={() => setLeavePrompt(null)}
                title={t('account.switch.uploadsTitle', { count: leavePrompt?.count ?? 0 })}
                maxWidth="max-w-sm"
            >
                <div className="space-y-4">
                    <p className="text-sm text-gray-600 dark:text-gray-300">{t('account.switch.uploadsBody')}</p>
                    <div className="flex items-center justify-end gap-2">
                        <Button variant="secondary" onClick={() => setLeavePrompt(null)}>
                            {t('account.switch.uploadsStay')}
                        </Button>
                        <Button variant="danger" onClick={confirmLeave}>
                            {t('account.switch.uploadsContinue')}
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Profile Modal */}
            <UserProfileModal
                isOpen={isProfileOpen}
                onClose={() => {
                    setIsProfileOpen(false);
                    onClose && onClose();
                }}
            />
            </div>
        </div>
    );
}
