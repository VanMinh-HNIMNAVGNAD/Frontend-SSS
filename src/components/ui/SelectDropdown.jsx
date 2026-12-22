import { createPortal } from 'react-dom';
import { useState, useRef, useEffect, useLayoutEffect, useCallback, useId } from 'react';
import { CaretDown as ChevronDown, Check, X } from '@phosphor-icons/react';

/**
 * Bộ lọc và sắp xếp danh sách tệp.
 * @param {string} label - Nhãn khi chưa chọn gì (giá trị 'all')
 * @param {React.ComponentType} icon - Icon đầu viên (tuỳ chọn)
 * @param {Array<{value: string, label: string, icon?: React.ComponentType}>} options
 * @param {string} value - Giá trị đang chọn
 * @param {function} onChange - Gọi khi chọn một mục
 * @param {boolean} active - Bộ lọc đang bật. CHỈ cờ này quyết định viên sáng lên: bản trước còn tô
 *   mọi giá trị khác 'all', nên ô "Sắp xếp" ở thứ tự mặc định lúc nào cũng sáng như một bộ lọc
 *   đang bật (##83).
 * @param {function} [onClear] - Có thì viên đang bật hiện nút ✕ bỏ riêng bộ lọc này — không phải
 *   mở menu ra chọn lại "Tất cả", cũng không phải xoá sạch mọi bộ lọc.
 * @param {'left'|'right'} [align='left'] - Mép menu bám theo: viên ở cuối thanh (Sắp xếp) mở sang
 *   trái để menu không tràn ra ngoài khung.
 * @param {string} [clearLabel] - Tooltip / aria-label của nút ✕
 */
export default function SelectDropdown({
    label,
    icon: Icon,
    options = [],
    value = 'all',
    onChange,
    active = false,
    onClear,
    align = 'left',
    clearLabel,
}) {
    const menuId = useId();
    const dropdownRef = useRef(null);
    const toggleRef = useRef(null);
    const menuRef = useRef(null);
    const [menuPosition, setMenuPosition] = useState(null);
    const isOpen = menuPosition !== null;
    const closeMenu = () => setMenuPosition(null);

    // Đo một lần khi mở. Ở màn thấp, chọn phía rộng hơn và cuộn ngay trong menu.
    const showMenu = useCallback(() => {
        const rect = dropdownRef.current.getBoundingClientRect();
        const gap = 8;
        const width = Math.min(208, window.innerWidth - gap * 2);
        const left = align === 'right' ? rect.right - width : rect.left;
        const below = window.innerHeight - rect.bottom - gap * 2;
        const above = rect.top - gap * 2;
        const openUp = below < 300 && above > below;
        setMenuPosition({
            width,
            left: Math.max(gap, Math.min(left, window.innerWidth - width - gap)),
            ...(openUp ? { bottom: window.innerHeight - rect.top + gap } : { top: rect.bottom + gap }),
            maxHeight: Math.min(300, openUp ? above : below),
        });
    }, [align]);

    useLayoutEffect(() => {
        if (!isOpen) return;
        const menu = menuRef.current;
        const selected = menu.querySelector('[aria-selected="true"]') || menu.querySelector('[role="option"]');
        selected?.focus();
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        const handleScroll = (event) => {
            if (event.target.contains?.(dropdownRef.current)) showMenu();
        };
        const handleOutside = (event) => {
            if (!dropdownRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) {
                closeMenu();
            }
        };
        window.addEventListener('resize', showMenu);
        window.addEventListener('scroll', handleScroll, true);
        document.addEventListener('pointerdown', handleOutside);
        return () => {
            window.removeEventListener('resize', showMenu);
            window.removeEventListener('scroll', handleScroll, true);
            document.removeEventListener('pointerdown', handleOutside);
        };
    }, [isOpen, showMenu]);

    const returnToToggle = () => {
        closeMenu();
        toggleRef.current?.focus({ preventScroll: true });
    };

    const handleMenuKey = (event) => {
        if (event.key === 'Tab' || event.key === 'Escape') {
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
            }
            returnToToggle();
            return;
        }
        const entries = [...menuRef.current.querySelectorAll('[role="option"]')];
        const index = entries.indexOf(event.target);
        const next = {
            ArrowDown: (index + 1) % entries.length,
            ArrowUp: (index - 1 + entries.length) % entries.length,
            Home: 0,
            End: entries.length - 1,
        }[event.key];
        if (next !== undefined) {
            event.preventDefault();
            entries[next]?.focus();
        }
    };

    const pick = (optionValue) => {
        onChange(optionValue);
        returnToToggle();
    };

    const selectedOption = options.find((opt) => opt.value === value);
    const displayLabel = selectedOption && value !== 'all' ? selectedOption.label : label;
    const showClear = active && typeof onClear === 'function';

    return (
        <div className="relative inline-block shrink-0 whitespace-nowrap text-left" ref={dropdownRef}>
            <div
                className={`flex items-center h-9 rounded-full border transition-colors select-none ${
                    active ? 'control-selected text-[var(--selected-ink)] border-transparent' : 'bg-[var(--app-surface)] border-[var(--control-border)] hover:bg-[var(--row-hover)]'
                }`}
            >
                <button
                    type="button"
                    ref={toggleRef}
                    onClick={isOpen ? closeMenu : showMenu}
                    onKeyDown={(event) => {
                        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                            event.preventDefault();
                            showMenu();
                        }
                    }}
                    aria-controls={isOpen ? menuId : undefined}
                    aria-haspopup="listbox"
                    aria-expanded={isOpen}
                    title={label}
                    className={`flex items-center gap-1.5 h-full rounded-full text-[13px] cursor-pointer focus-visible:-outline-offset-2 ${
                        showClear ? 'pl-3.5 pr-1' : 'px-3.5'
                    } ${active ? 'font-semibold' : 'font-medium'}`}
                >
                    {Icon && (
                        <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[var(--ink)]' : 'text-[var(--ink-muted)]'}`} />
                    )}
                    <span className="truncate max-w-[160px]">{displayLabel}</span>
                    <ChevronDown weight="bold"
                        className={`w-3.5 h-3.5 shrink-0 text-[var(--ink-subtle)] transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                        }`}
                    />
                </button>
                {showClear && (
                    <button
                        type="button"
                        onClick={onClear}
                        title={clearLabel}
                        aria-label={clearLabel}
                        className="mr-1 p-1 rounded-full text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                    >
                        <X className="w-3 h-3" weight="bold" />
                    </button>
                )}
            </div>

            {isOpen && menuPosition && createPortal(
                <div
                    ref={menuRef}
                    id={menuId}
                    role="listbox"
                    aria-label={label}
                    onKeyDown={handleMenuKey}
                    className="fixed popup-surface rounded-2xl p-1.5 z-[1000] overflow-y-auto overscroll-contain animate-fade-in"
                    style={menuPosition}
                >
                    {options.map((option) => {
                        const isSelected = option.value === value;
                        const OptionIcon = option.icon;
                        return (
                            <button
                                key={option.value}
                                type="button"
                                role="option"
                                tabIndex={-1}
                                aria-selected={isSelected}
                                onClick={() => pick(option.value)}
                                className={`choice w-full text-left px-2.5 py-2 rounded-md text-[13px] flex items-center justify-between gap-3 transition-colors cursor-pointer text-[var(--ink)] ${
                                    isSelected
                                        ? 'font-semibold'
                                        : 'font-medium pointer-coarse:active:bg-black/[0.05] dark:pointer-coarse:active:bg-white/[0.08]'
                                }`}
                            >
                                <span className="flex items-center gap-2.5 min-w-0">
                                    {OptionIcon && (
                                        <OptionIcon
                                            className={`w-4 h-4 shrink-0 ${isSelected ? 'text-[var(--ink)]' : 'text-[var(--ink-subtle)]'}`}
                                        />
                                    )}
                                    <span className="truncate">{option.label}</span>
                                </span>
                                {isSelected && <Check className="w-3.5 h-3.5 shrink-0 text-[var(--ink)]" weight="bold" />}
                            </button>
                        );
                    })}
                </div>,
                document.body,
            )}
        </div>
    );
}
