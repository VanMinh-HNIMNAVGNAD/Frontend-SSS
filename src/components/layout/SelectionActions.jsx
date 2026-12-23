import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
    Trash as Trash2,
    Scissors,
    Copy,
    DownloadSimple as Download,
    ArrowCounterClockwise as RotateCcw,
    WarningCircle as AlertCircle,
    ArrowBendUpRight as MoveIcon,
    Star,
    PencilSimple as Pencil,
    UserPlus,
    Info,
    DotsThreeVertical as MoreVertical,
} from '@phosphor-icons/react';
import toast from 'react-hot-toast';
import { useDriveAccess, useFiles, useClipboard, useFilePreview } from '../../context/FileContext';
import { useLanguage } from '../../context/LanguageContext';
import { getSelectionActions } from '../../utils/selectionActions';
import MoveModal from '../file-manager/MoveModal';
import RenameModal from '../file-manager/RenameModal';
import ShareModal from '../file-manager/ShareModal';

/** Màn hẹp hơn `xl` các nút này nằm trong menu "⋮" để thanh vừa một hàng với bộ lọc. */
const OVERFLOW = new Set(['cut', 'download', 'star', 'rename', 'share', 'info']);

/**
 * Các nút thao tác trên thanh chọn. Xoá / tải / khôi phục do SelectionToolbar xử lý (truyền vào qua props),
 * phần còn lại xử lý tại đây.
 */
export default function SelectionActions({ items, onDelete, onDownload, onRestore, onDeleteForever, onMoved }) {
    const { t } = useLanguage();
    const { activeTab, toggleStar, renameItem } = useFiles();
    const { driveRoleOf, currentUserId } = useDriveAccess();
    const { cutItems, copyItems } = useClipboard();
    const { openInfoDrawer } = useFilePreview();

    const [isMoreOpen, setIsMoreOpen] = useState(false);
    const [moveTargets, setMoveTargets] = useState(null);
    const [renameTarget, setRenameTarget] = useState(null);
    const [shareTarget, setShareTarget] = useState(null);

    // Bấm ra ngoài thì đóng menu "⋮"
    const moreRef = useRef(null);
    useEffect(() => {
        if (!isMoreOpen) return;
        const onPointerDown = (event) => {
            if (!moreRef.current?.contains(event.target)) setIsMoreOpen(false);
        };
        document.addEventListener('pointerdown', onPointerDown);
        return () => document.removeEventListener('pointerdown', onPointerDown);
    }, [isMoreOpen]);

    const allStarred = items.length > 0 && items.every((item) => item.isStarred);
    const ids = () => items.map((item) => item.id);

    const handleStar = async () => {
        // Còn mục chưa có sao thì gắn cho đủ; có đủ rồi thì bỏ hết
        const targets = items.filter((item) => Boolean(item.isStarred) === allStarred);
        const results = await Promise.all(targets.map((item) => toggleStar(item.id, { silent: true })));
        const failed = results.filter((res) => !res?.ok).length;
        if (failed > 0) toast.error(t('shortcutToast.starBatchFailed', { count: failed }));
        else if (targets.length === 1) toast.success(t(allStarred ? 'file.star.removed' : 'file.star.added'));
        else toast.success(t('shortcutToast.starBatch', { count: targets.length }));
    };

    const catalog = {
        move: { icon: MoveIcon, fx: 'dash', label: t('menu.moveTo'), run: () => setMoveTargets(items) },
        copy: { icon: Copy, fx: 'copy', label: t('common.copy'), title: t('header.action.copy'), run: () => copyItems(ids()) },
        cut: { icon: Scissors, fx: 'snip', label: t('common.cut'), title: t('header.action.cut'), run: () => cutItems(ids()) },
        download: { icon: Download, fx: 'download', label: t('common.download'), run: onDownload },
        star: { icon: Star, fx: 'star', weight: allStarred ? 'fill' : 'regular', label: t(allStarred ? 'menu.star.remove' : 'menu.star.add'), run: handleStar },
        rename: { icon: Pencil, fx: 'write', label: t('menu.rename'), run: () => setRenameTarget(items[0]) },
        share: { icon: UserPlus, fx: 'invite', label: t('menu.share'), run: () => setShareTarget(items[0]) },
        info: { icon: Info, fx: 'flip', label: t('menu.details'), run: () => openInfoDrawer(items[0]) },
        delete: { icon: Trash2, fx: 'trash', label: t('common.delete'), run: onDelete, tone: 'hover:text-[var(--tone-danger)]' },
        restore: { icon: RotateCcw, fx: 'undo', label: t('common.restore'), run: onRestore },
        deleteForever: { icon: AlertCircle, fx: 'alarm', label: t('common.deleteForever'), run: onDeleteForever, tone: 'text-[var(--tone-danger)]' },
    };

    const actions = getSelectionActions(items, { activeTab, currentUserId, driveRoleOf });
    const overflow = actions.filter((id) => OVERFLOW.has(id));

    const renderButton = (id, className, showLabel = false) => {
        const { icon: Icon, fx, weight, label, title, run, tone = '' } = catalog[id];
        return (
            <button
                key={id}
                type="button"
                onClick={() => {
                    setIsMoreOpen(false);
                    run();
                }}
                aria-label={label}
                title={title ?? label}
                className={`${tone} ${className}`}
            >
                <Icon data-fx={fx} weight={weight} />
                {showLabel && <span>{label}</span>}
            </button>
        );
    };

    return (
        <div className="flex items-center shrink-0">
            {actions.map((id) => renderButton(id, OVERFLOW.has(id) ? 'max-xl:hidden' : ''))}

            {overflow.length > 0 && (
                <div ref={moreRef} className="relative xl:hidden">
                    <button
                        type="button"
                        onClick={() => setIsMoreOpen((open) => !open)}
                        aria-label={t('header.more')}
                        title={t('header.more')}
                        aria-expanded={isMoreOpen}
                    >
                        <MoreVertical data-fx="dots" weight="bold" />
                    </button>
                    {isMoreOpen && (
                        <div className="selection-menu flex flex-col absolute right-0 top-full mt-2 w-max min-w-52 p-1.5 whitespace-nowrap popup-surface rounded-2xl animate-fade-in text-[var(--ink)]">
                            {overflow.map((id) => renderButton(id, 'row-hover', true))}
                        </div>
                    )}
                </div>
            )}

            {createPortal(
                <>
                    <MoveModal isOpen={!!moveTargets} items={moveTargets} onClose={() => setMoveTargets(null)} onMoved={onMoved} />
                    <RenameModal
                        isOpen={!!renameTarget}
                        item={renameTarget}
                        onClose={() => setRenameTarget(null)}
                        onRename={(id, newName) => renameItem(id, newName)}
                    />
                    <ShareModal isOpen={!!shareTarget} item={shareTarget} onClose={() => setShareTarget(null)} />
                </>,
                document.body,
            )}
        </div>
    );
}
