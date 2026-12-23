import { X } from '@phosphor-icons/react';
import { useLanguage } from '../../context/LanguageContext';

/**
 * Đầu của mọi hộp thoại: icon + tiêu đề nét mảnh bên trái, nút đóng tròn bên phải. Gom về một chỗ
 * để cỡ chữ, khoảng cách và nút đóng không lệch nhau giữa các hộp.
 *
 * @param {object} props
 * @param {React.ComponentType} [props.icon]
 * @param {React.ReactNode} props.title
 * @param {React.ReactNode} [props.subtitle]
 * @param {() => void} [props.onClose] bỏ trống thì không có nút đóng
 * @param {boolean} [props.disabled] khoá nút đóng khi đang gửi
 * @param {string} [props.titleId] cho `aria-labelledby`
 */
export default function DialogHeader({ icon: Icon, title, subtitle, onClose, disabled = false, titleId, className = 'px-6 pt-4 pb-3' }) {
    const { t } = useLanguage();
    return (
        <div className={`flex items-start justify-between gap-3 ${className}`}>
            <div className="flex items-start gap-3 min-w-0 pt-1.5">
                {Icon && <Icon className="w-6 h-6 mt-0.5 shrink-0 text-[var(--ink-muted)]" />}
                <div className="min-w-0">
                    <h2 id={titleId} title={typeof title === 'string' ? title : undefined} className="text-xl leading-7 font-normal text-[var(--ink)] truncate">
                        {title}
                    </h2>
                    {subtitle && <p className="mt-0.5 text-[13px] leading-5 text-[var(--ink-muted)]">{subtitle}</p>}
                </div>
            </div>
            {onClose && (
                <button
                    type="button"
                    onClick={onClose}
                    disabled={disabled}
                    aria-label={t('common.close')}
                    title={t('common.close')}
                    className="toolbar-button -mr-2 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    <X className="w-5 h-5" />
                </button>
            )}
        </div>
    );
}
