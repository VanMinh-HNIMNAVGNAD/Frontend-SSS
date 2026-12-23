import { useEffect, useMemo, useRef } from 'react';
import toast from 'react-hot-toast';
import { Checks, X } from '@phosphor-icons/react';
import { useFiles, useFileSelection } from '../../context/FileContext';
import { useLanguage } from '../../context/LanguageContext';
import { downloadItemsAsZip, triggerDownload } from '../../utils/downloadItems';
import { confirmDialog } from '../../utils/dialog';
import { bounceIcon, tickNumber } from '../../utils/motion';
import SelectionActions from './SelectionActions';

/** Bấm một nút: icon bên trong nảy lò xo như các nút trên Header. */
function onIconPress(e) {
    bounceIcon(e.target?.closest?.('button')?.querySelector(':scope > svg') ?? null);
}

/**
 * Thanh thao tác cho các mục đang chọn, nằm trên hàng bộ lọc (FileFilterBar).
 *
 * Đây là nơi DUY NHẤT của khung trang nghe SelectionContext. Trước đây thanh này thay chỗ cả
 * Header: mỗi lần chọn / bỏ chọn là ô tìm kiếm, chuông, ảnh đại diện bị gỡ ra rồi dựng lại.
 * Nay chọn mục chỉ vẽ lại thanh nhỏ này, và nó chỉ gắn vào trang một lần cho cả lượt chọn —
 * đổi từ mục này sang mục khác không chạy lại hoạt ảnh xuất hiện.
 */
export default function SelectionToolbar() {
    const { selectedCount } = useFileSelection();
    return selectedCount > 0 ? <Toolbar /> : null;
}

function Toolbar() {
    const { t } = useLanguage();
    const {
        folders,
        files,
        activeTab,
        moveToTrashBulk,
        restoreFromTrash,
        markNotSpam,
        deletePermanentlyBulk,
        getDownloadUrl,
        refreshStorageInfo,
    } = useFiles();
    const { selectedIds, selectedCount, getSelectedItems, deselectAll, selectAll } = useFileSelection();

    // Số đếm nhích nhẹ mỗi lần đổi (không nhích lúc thanh vừa hiện).
    const countRef = useRef(null);
    const lastCountRef = useRef(selectedCount);
    useEffect(() => {
        if (lastCountRef.current !== selectedCount) tickNumber(countRef.current);
        lastCountRef.current = selectedCount;
    }, [selectedCount]);

    const isSpamTab = activeTab === 'spam';
    const selectedItems = useMemo(
        () => [...folders, ...files].filter((item) => selectedIds.has(item.id)),
        [folders, files, selectedIds],
    );
    const allSelected = selectedCount >= folders.length + files.length;
    const selectAllLabel = t(allSelected ? 'common.deselectAll' : 'common.selectAll');

    /**
     * Gộp kết quả một thao tác hàng loạt thành ĐÚNG MỘT toast.
     *
     * Các hàm trong FileContext được gọi ở chế độ `silent` nên không tự thông
     * báo: xóa 10 tệp mà lỗi cả 10 thì trước đây là 10 toast đỏ xếp chồng nhau,
     * còn khi thành công thì tuyệt đối im lặng — người dùng không biết thao tác
     * đã chạy hay chưa.
     *
     * @param {number} total Số mục đã thử xử lý
     * @param {{name: string, reason: string}[]} errors Các mục thất bại, theo thứ tự xử lý
     * @param {string} successKey Khoá i18n cho toast thành công — nhận {count}
     * @param {string} errorKey Khoá i18n khi CHỈ MỘT mục thất bại — nhận {name}, {reason}
     * @param {string} partialKey Khoá i18n khi nhiều mục thất bại — nhận {failed}, {total}, {name}
     */
    const showBatchResult = (total, errors, successKey, errorKey, partialKey) => {
        if (!errors.length) {
            toast.success(t(successKey, { count: total }));
            return;
        }
        // Chi tiết từng mục đẩy ra console cho lúc cần truy vết, toast chỉ nêu
        // số lượng + một mục làm ví dụ (giống pasteItems trong FileContext).
        console.error(
            `[SelectionToolbar] ${errors.length}/${total} mục thất bại:`,
            errors.map((e) => `${e.name}: ${e.reason}`).join('\n'),
        );
        toast.error(
            errors.length === 1
                ? t(errorKey, { name: errors[0].name, reason: errors[0].reason })
                : t(partialKey, { failed: errors.length, total, name: errors[0].name }),
        );
    };

    /**
     * Chạy `run` lần lượt cho từng mục đã chọn rồi báo kết quả một lần.
     *
     * `run` trả về `{ ok, error }` (hợp đồng chung của FileContext ở chế độ
     * silent) và không throw; vẫn bọc try/catch để một lỗi ngoài dự kiến của
     * một mục không chặn những mục còn lại.
     *
     * @returns {number} Số mục xử lý thành công — phía gọi dùng để quyết định
     *          có cần đồng bộ lại danh sách hay không.
     */
    const runBatch = async (items, run, successKey, errorKey, partialKey) => {
        const errors = [];
        for (const item of items) {
            try {
                const res = await run(item);
                if (res && res.ok === false) {
                    errors.push({ name: item.name, reason: res.error?.message || t('common.unknownError') });
                }
            } catch (err) {
                errors.push({ name: item.name, reason: err?.message || t('common.unknownError') });
            }
        }
        deselectAll();
        showBatchResult(items.length, errors, successKey, errorKey, partialKey);
        return items.length - errors.length;
    };

    /**
     * Như `runBatch`, nhưng cho các thao tác đã có endpoint LÔ ở server: một request cho
     * cả tập chọn, thay vì N request nối tiếp.
     *
     * Vì sao đáng tách ra: `runBatch` chờ xong mục này mới gửi mục kế. Mỗi lượt là 4 câu
     * truy vấn đi từ dyno (region `us`) sang Postgres (ap-southeast-1), nên xoá 10 tệp
     * tốn khoảng 9 giây và người dùng nhìn thấy đúng cảnh chúng rụng xuống từng cái một.
     *
     * Server ở đây KHÔNG ném lỗi khi một vài id hỏng — nó trả `failed: [{ id, reason }]`.
     * Ghép lại thành tên để `showBatchResult` nói được "tệp nào", vì id thì người dùng
     * không đọc được.
     */
    const runBulk = async (items, call, successKey, errorKey, partialKey) => {
        const res = await call(items.map((item) => item.id));
        deselectAll();

        // Cả request hỏng (mất mạng, 401, 500): không có `failed` từng mục, nên quy mọi
        // mục về cùng một lý do — đó đúng là điều đã xảy ra với chúng.
        if (!res.ok) {
            const reason = res.error?.message || t('common.unknownError');
            showBatchResult(
                items.length,
                items.map((item) => ({ name: item.name, reason })),
                successKey, errorKey, partialKey,
            );
            return 0;
        }

        const nameById = new Map(items.map((item) => [item.id, item.name]));
        const errors = (res.failed || []).map((f) => ({
            name: nameById.get(f.id) || f.id,
            reason: f.reason || t('common.unknownError'),
        }));
        showBatchResult(items.length, errors, successKey, errorKey, partialKey);
        return items.length - errors.length;
    };

    const handleDeleteSelected = async () => {
        const items = getSelectedItems(folders, files);
        if (!items.length) return;
        if (!(await confirmDialog({ message: t('header.confirm.trash', { count: items.length }), confirmLabel: t('common.delete') }))) return;

        const succeeded = await runBulk(
            items,
            moveToTrashBulk,
            'header.success.delete',
            'header.error.delete',
            'header.error.deletePartial',
        );
        // Một lượt làm mới dung lượng cho cả lô, thay vì một lượt mỗi mục
        if (succeeded > 0) refreshStorageInfo();
    };

    /**
     * Nút "Khôi phục" phục vụ CẢ hai tab, nhưng gọi hai endpoint khác nhau.
     *
     * Tab Nội dung rác phải đi `markNotSpam`: mục ở đó có `is_trash = false` sẵn,
     * nên `restoreFromTrash` chỉ set lại đúng giá trị cũ — backend trả 200, dòng bị
     * xoá khỏi danh sách, và tệp thì không đi đâu cả. Đó là lỗi "khôi phục xong
     * không thấy tệp đâu".
     */
    const handleRestoreSelected = async () => {
        const items = getSelectedItems(folders, files);
        if (!items.length) return;
        const confirmKey = isSpamTab ? 'header.confirm.notSpam' : 'header.confirm.restore';
        if (!(await confirmDialog({ message: t(confirmKey, { count: items.length }), confirmLabel: t('common.restore') }))) return;

        // Nơi tệp quay về, để báo cho người dùng biết — họ đang đứng ở trang Nội dung
        // rác nên không nhìn thấy nó xuất hiện lại trong cây thư mục.
        const destinations = new Set();

        const succeeded = await runBatch(
            items,
            async (item) => {
                if (!isSpamTab) return restoreFromTrash(item.id, { silent: true });
                const res = await markNotSpam(item.id, { silent: true });
                if (res.ok) destinations.add(res.parentName || t('nav.myDrive'));
                return res;
            },
            isSpamTab ? 'header.success.notSpam' : 'header.success.restore',
            'header.error.restore',
            'header.error.restorePartial',
        );

        if (isSpamTab && succeeded > 0 && destinations.size === 1) {
            toast.success(t('header.success.notSpamTo', { folder: [...destinations][0] }));
        }
        if (succeeded > 0) refreshStorageInfo();
    };

    const handlePermanentDeleteSelected = async () => {
        const items = getSelectedItems(folders, files);
        if (!items.length) return;
        if (!(await confirmDialog({
            message: t('header.confirm.deleteForever', { count: items.length }),
            confirmLabel: t('common.deleteForever'),
            danger: true,
        }))) return;

        const succeeded = await runBulk(
            items,
            deletePermanentlyBulk,
            'header.success.deleteForever',
            'header.error.deleteForever',
            'header.error.deleteForeverPartial',
        );
        if (succeeded > 0) refreshStorageInfo();
    };

    const handleDownloadSelected = async () => {
        const items = getSelectedItems(folders, files);
        if (!items.length) return;

        const fileItems = items.filter((i) => i.type !== 'folder');
        const folderItems = items.filter((i) => i.type === 'folder');

        // Có thư mục trong lựa chọn -> gói tất cả (file + toàn bộ cây thư mục con)
        // thành 1 file ZIP duy nhất do backend nén.
        // Nhiều TỆP cũng đi đường này: N lượt click <a> liên tiếp bị Chrome chặn ở
        // lượt thứ hai ("Trang này đang cố tải nhiều tệp"), và với mỗi tệp là một
        // lượt ký presigned URL — một tệp ZIP là một lượt tải, luôn xong.
        if (folderItems.length > 0 || fileItems.length > 1) {
            await downloadItemsAsZip(items, { t });
            return;
        }

        const errors = [];
        let cancelled = 0;
        for (const item of fileItems) {
            try {
                const url = await getDownloadUrl(item.id, {
                    silent: true,
                    name: item.name,
                    sizeBytes: Number(item.sizeBytes ?? item.size ?? 0) || undefined,
                });
                if (!url) {
                    errors.push({ name: item.name, reason: t('header.error.noDownloadUrl') });
                    continue;
                }
                triggerDownload(url, item.name);
                await new Promise((r) => setTimeout(r, 300));
            } catch (err) {
                // Có mã độc: hộp thoại đã nói rõ (và người dùng đã chọn huỷ) — không báo lỗi lần hai.
                if (err?.handled) {
                    cancelled += 1;
                    continue;
                }
                errors.push({ name: item.name, reason: err?.message || t('common.unknownError') });
            }
        }
        if (cancelled === fileItems.length) return;
        showBatchResult(
            fileItems.length,
            errors,
            'header.success.download',
            'header.error.download',
            'header.error.downloadPartial',
        );
    };

    return (
        <div
            role="toolbar"
            aria-label={t('header.selected', { count: selectedCount })}
            onClickCapture={onIconPress}
            className="selection-bar animate-fade-in relative z-30 flex shrink-0 items-center h-9 px-0.5 rounded-full bg-[var(--row-selected)] text-[var(--selected-ink)]"
        >
            <button type="button" onClick={deselectAll} aria-label={t('common.close')} title={`${t('common.close')} (Esc)`}>
                <X />
            </button>
            <span ref={countRef} aria-live="polite" className="inline-block px-1 text-[13px] font-medium whitespace-nowrap tabular-nums">
                <span className="2xl:hidden" aria-hidden="true">{selectedCount}</span>
                <span className="max-2xl:sr-only">{t('header.selected', { count: selectedCount })}</span>
            </span>
            <button
                type="button"
                onClick={() => (allSelected ? deselectAll() : selectAll(folders, files))}
                aria-label={selectAllLabel}
                title={selectAllLabel}
            >
                <Checks weight="bold" />
            </button>

            <div className="w-px h-4 mx-1 shrink-0 bg-current opacity-20 max-sm:ml-auto max-sm:opacity-0" />

            <SelectionActions
                items={selectedItems}
                onDelete={handleDeleteSelected}
                onDownload={handleDownloadSelected}
                onRestore={handleRestoreSelected}
                onDeleteForever={handlePermanentDeleteSelected}
                onMoved={deselectAll}
            />
        </div>
    );
}
