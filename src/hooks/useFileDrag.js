import { useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { useDriveAccess, useFiles } from '../context/FileContext';
import { useLanguage } from '../context/LanguageContext';
import { isTouchPointer } from '../utils/itemGestures';

const MOVE_TYPE = 'application/x-cloudsss-move';
const ITEM = '[data-file-item]';
const DROP_TARGET = '[data-file-drop]';
const CONTROLS = 'button, a, input, textarea, select, [contenteditable], [role="button"]';

export function canDragFile(item, activeTab, driveRoleOf) {
    const shared = item.isSharedWithMe || activeTab === 'shared-with-me';
    return activeTab !== 'trash' && activeTab !== 'spam' && !item.isTrash && !item.isSpam &&
        (!shared || item.sharedRole === 'EDITOR') && driveRoleOf(item.sharedDriveId) !== 'VIEWER';
}

const ancestorsOf = (item) => (item.path || '').split('/').filter(Boolean);

function stopEdgeScroll(drag) {
    cancelAnimationFrame(drag.scrollFrame);
    drag.scrollFrame = 0;
}

function updateEdgeScroll(event, drag) {
    // The file views can scroll inside the page. Keep scrolling while the pointer stays at an edge.
    for (let node = event.target; node && node !== event.currentTarget; node = node.parentElement) {
        if (node.scrollHeight <= node.clientHeight || !/^(auto|scroll)$/.test(getComputedStyle(node).overflowY)) continue;
        const { top, bottom, height } = node.getBoundingClientRect();
        const edge = Math.min(36, height / 3);
        const y = event.clientY;
        const distance = y < top + edge ? y - (top + edge) : Math.max(0, y - (bottom - edge));
        const speed = Math.round(14 * Math.max(-1, Math.min(1, distance / edge)));
        if (!speed || (speed < 0 && node.scrollTop <= 0) ||
            (speed > 0 && node.scrollTop + node.clientHeight >= node.scrollHeight - 1)) continue;

        if (drag.scrollFrame && drag.scrollNode === node && drag.scrollSpeed === speed) return;
        stopEdgeScroll(drag);
        drag.scrollNode = node;
        drag.scrollSpeed = speed;
        const scroll = () => {
            const before = node.scrollTop;
            node.scrollTop += speed;
            drag.scrollFrame = node.scrollTop === before ? 0 : requestAnimationFrame(scroll);
        };
        drag.scrollFrame = requestAnimationFrame(scroll);
        return;
    }
    stopEdgeScroll(drag);
}

export default function useFileDrag(pageKey) {
    const { t } = useLanguage();
    const {
        activeTab, breadcrumb, currentFolderId, currentSharedDriveId, currentPage,
        files, folders, getSelectedItems, isLoading, isRefreshing, viewMode, moveItemsTo,
    } = useFiles();
    const { driveRoleOf, currentUserId } = useDriveAccess();
    const pointerSource = useRef(null);
    const session = useRef(null);
    const moving = useRef(false);

    function highlight(element) {
        const drag = session.current;
        if (!drag || drag.target === element) return;
        drag.target?.removeAttribute('data-file-drop-active');
        element?.setAttribute('data-file-drop-active', '');
        drag.target = element;
    }

    useEffect(() => {
        function endDrag() {
            const drag = session.current;
            if (drag) stopEdgeScroll(drag);
            drag?.target?.removeAttribute('data-file-drop-active');
            drag?.source.removeAttribute('data-file-dragging');
            session.current = null;
            pointerSource.current = null;
        }
        window.addEventListener('dragend', endDrag, true);
        return () => {
            window.removeEventListener('dragend', endDrag, true);
            endDrag();
        };
    }, [pageKey, currentFolderId, currentSharedDriveId, currentPage, viewMode]);

    function onPointerDownCapture(event) {
        const item = event.target.closest?.(ITEM);
        pointerSource.current = event.button === 0 && !isTouchPointer(event.pointerType) && !event.target.closest?.(CONTROLS) &&
            event.currentTarget.contains(item) ? item : null;
    }

    function onDragStart(event) {
        const source = event.target.closest?.(ITEM);
        if (!source || !event.currentTarget.contains(source)) return;
        if (source !== pointerSource.current || moving.current || isLoading || isRefreshing) {
            event.preventDefault();
            return;
        }
        pointerSource.current = null;

        const id = source.dataset.fileItem;
        const item = folders.find((folder) => folder.id === id) ?? files.find((file) => file.id === id);
        const selected = getSelectedItems(folders, files);
        const entries = selected.includes(item) ? selected : [item];
        if (!item || entries.some((entry) => !canDragFile(entry, activeTab, driveRoleOf))) {
            event.preventDefault();
            return;
        }

        // Search results can include a selected folder and its descendants. The folder moves its tree.
        const folderIds = new Set(entries.filter((item) => item.type === 'folder').map((item) => item.id));
        const roots = entries.filter((item) => !ancestorsOf(item).some((ancestor) => folderIds.has(ancestor)));
        event.dataTransfer.setData(MOVE_TYPE, 'move');
        event.dataTransfer.effectAllowed = 'move';
        source.setAttribute('data-file-dragging', '');
        session.current = { entries: roots, source, target: null, scrollFrame: 0 };
    }

    function readDestination(event, drag) {
        const element = event.target.closest?.(DROP_TARGET);
        if (!element || !event.currentTarget.contains(element) || !drag.source.isConnected || isLoading || isRefreshing) {
            return null;
        }

        const kind = element.dataset.fileDrop;
        const folderId = element.dataset.folderId || null;
        const folder = kind === 'folder' ? folders.find((item) => item.id === folderId) : null;
        if (kind === 'folder' && (!folder || !canDragFile(folder, activeTab, driveRoleOf))) return null;

        const sharedDriveId = kind === 'root' && activeTab === 'shared-drives'
            ? currentSharedDriveId : folder?.sharedDriveId ?? null;
        if (driveRoleOf(sharedDriveId) === 'VIEWER') return null;

        const ancestors = folder ? ancestorsOf(folder) : [];
        if (kind === 'crumb') {
            const index = breadcrumb.findIndex((crumb) => crumb.id === folderId);
            if (index === -1 || breadcrumb.at(-1)?.id !== currentFolderId) return null;
            ancestors.push(...breadcrumb.slice(0, index).map((crumb) => crumb.id));
        }
        if (drag.entries.some((item) => item.id === folderId || ancestors.includes(item.id))) return null;

        // In a personal drive, the destination and the items must have the same owner.
        // Editors of shared items can only move within the original owner's folders.
        const destinationOwner = folder?.ownerId ?? currentUserId;
        if (drag.entries.some((item) => {
            if ((item.isSharedWithMe || activeTab === 'shared-with-me') && (!folder || sharedDriveId)) return true;
            return !sharedDriveId && destinationOwner && item.ownerId && item.ownerId !== destinationOwner;
        })) return null;

        const changesLocation = drag.entries.some((item) =>
            (item.parentId ?? null) !== folderId || (!folderId && (item.sharedDriveId ?? null) !== sharedDriveId),
        );
        if (!changesLocation) return null;

        return { element, folderId, sharedDriveId, name: folder?.name ?? element.textContent.trim() };
    }

    function onDragOver(event) {
        const drag = session.current;
        if (!drag || !event.dataTransfer.types.includes(MOVE_TYPE)) return;
        const destination = readDestination(event, drag);
        event.preventDefault();
        event.dataTransfer.dropEffect = destination ? 'move' : 'none';
        highlight(destination?.element ?? null);
        if (drag.source.isConnected && event.currentTarget.contains(event.target)) updateEdgeScroll(event, drag);
        else stopEdgeScroll(drag);
    }

    function onDragLeave(event) {
        const drag = session.current;
        if (!drag) return;
        const next = event.relatedTarget ?? document.elementFromPoint(event.clientX, event.clientY);
        if (drag.target && !drag.target.contains(next)) highlight(null);
        if (!event.currentTarget.contains(next)) stopEdgeScroll(drag);
    }

    async function onDrop(event) {
        const drag = session.current;
        if (!drag || event.dataTransfer.getData(MOVE_TYPE) !== 'move') return;
        event.preventDefault();
        const destination = readDestination(event, drag);
        stopEdgeScroll(drag);
        highlight(null);
        drag.source.removeAttribute('data-file-dragging');
        session.current = null;
        if (!destination || moving.current) return;

        moving.current = true;
        try {
            const { folderId, sharedDriveId, name } = destination;
            const { moved } = await moveItemsTo(drag.entries, { folderId, sharedDriveId });
            if (moved > 0) toast.success(t('move.done', { count: moved, name }));
        } finally {
            moving.current = false;
        }
    }

    return { onPointerDownCapture, onDragStart, onDragOver, onDragLeave, onDrop };
}
