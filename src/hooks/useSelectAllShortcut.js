import useGlobalShortcuts from './useGlobalShortcuts';
import { useFilePreview, useFileSelection } from '../context/FileContext';

/** Ctrl (⌘) + A chọn mọi mục đang hiện. Danh sách rỗng thì để nguyên hành vi của trình duyệt. */
export default function useSelectAllShortcut(folders, files) {
    const { selectAll } = useFileSelection();
    const { previewItem } = useFilePreview();
    const hasItems = Boolean(folders?.length || files?.length);
    useGlobalShortcuts(
        { onSelectAll: hasItems ? () => selectAll(folders, files) : undefined },
        { enabled: !previewItem },
    );
}
