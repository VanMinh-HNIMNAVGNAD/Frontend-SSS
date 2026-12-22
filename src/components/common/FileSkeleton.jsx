import { FILE_GRID_CLASS, FILE_CARD_HEIGHT_CLASS } from '../file-manager/gridLayout';

/** Khung chờ tĩnh giữ chỗ cho hàng hoặc thẻ tệp. */
export default function FileSkeleton({ count = 8, type = 'table' }) {
    // 1. Home Section Skeleton
    if (type === 'home-section') {
        return (
            <div className="space-y-2 py-2">
                {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex items-center justify-between py-2.5 px-3 border-b border-divider">
                        <div className="flex items-center gap-3 flex-1">
                            <div className="w-5 h-5 skel rounded-full shrink-0" />
                            <div className="h-4 skel rounded-full w-1/3" />
                        </div>
                        <div className="h-3 skel rounded-full w-20 hidden md:block" />
                        <div className="h-3 skel rounded-full w-24 hidden sm:block" />
                        <div className="w-4 h-4 skel rounded-full shrink-0" />
                    </div>
                ))}
            </div>
        );
    }

    // 2. Grid Mode Skeleton (For FileGridView)
    if (type === 'grid') {
        return (
            <div className="w-full space-y-6">
                {/* Folders Grid Skeleton */}
                <div>
                    <div className="h-4 skel rounded-full w-28 mb-3" />
                    {/* Cùng số cột / chiều cao với lưới tệp thật (gridLayout.js) */}
                    <div className={FILE_GRID_CLASS}>
                        {[...Array(Math.min(count, 12))].map((_, i) => (
                            <div key={i} className={`px-2.5 pt-2.5 pb-2 rounded-[18px] surface-muted flex flex-col ${FILE_CARD_HEIGHT_CLASS}`}>
                                <div className="flex items-center gap-1.5 h-5">
                                    <div className="w-5 h-5 skel rounded-full shrink-0" />
                                    <div className="h-3 skel rounded-full flex-1" />
                                    <div className="w-4 h-4 skel rounded-full shrink-0" />
                                </div>
                                <div className="w-full flex-1 skel rounded-xl mt-2" />
                                <div className="flex justify-between items-center h-4 mt-1.5">
                                    <div className="h-3 skel rounded-full w-8" />
                                    <div className="h-2.5 skel rounded-full w-12" />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    // 3. Extended Metadata Table / List Mode Skeleton (For FileListView)
    return (
        <div className="w-full overflow-hidden border-b border-divider">
            {/* Table Header Skeleton */}
            <div className="grid grid-cols-12 items-center border-b py-3 px-3 text-xs border-divider">
                <div className="col-span-3 flex items-center gap-2">
                    <div className="w-4 h-4 skel rounded-full shrink-0" />
                    <div className="h-4 skel rounded-full w-24" />
                </div>
                <div className="col-span-1 h-4 skel rounded-full w-12" />
                <div className="col-span-2 h-4 skel rounded-full w-20" />
                <div className="col-span-1 h-4 skel rounded-full w-16" />
                <div className="col-span-1 h-4 skel rounded-full w-14" />
                <div className="col-span-1 h-4 skel rounded-full w-16" />
                <div className="col-span-1 h-4 skel rounded-full w-20" />
                <div className="col-span-1 flex justify-end">
                    <div className="w-4 h-4 skel rounded-full" />
                </div>
            </div>

            {/* Table Rows Skeleton */}
            <div className="divide-y divide-[var(--app-border)]">
                {[...Array(count)].map((_, i) => (
                    <div key={i} className="grid grid-cols-12 items-center py-3 px-3">
                        <div className="col-span-3 flex items-center gap-3">
                            <div className="w-4 h-4 skel rounded-full shrink-0" />
                            <div className="w-5 h-5 skel rounded-full shrink-0" />
                            <div className="h-4 skel rounded-full w-3/4" />
                        </div>
                        <div className="col-span-1 h-3.5 skel rounded-full w-14" />
                        <div className="col-span-2 h-3.5 skel rounded-full w-24" />
                        <div className="col-span-1 h-3.5 skel rounded-full w-12" />
                        <div className="col-span-1 h-3.5 skel rounded-full w-14" />
                        <div className="col-span-1 h-3.5 skel rounded-full w-16" />
                        <div className="col-span-1 h-3.5 skel rounded-full w-20" />
                        <div className="col-span-1 flex justify-end">
                            <div className="w-4 h-4 skel rounded-full" />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
