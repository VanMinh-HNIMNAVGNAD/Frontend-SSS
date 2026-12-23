/**
 * Bản ghi phiên tải lên dở trong localStorage: `driveR_chunk_<userId>_<jobId>`.
 *
 * Mỗi bản mang tên tệp và URL phiên tải lên của Google — ai cầm URL đó đều ghi được vào tệp, không cần
 * đăng nhập. Để lại sau khi đăng xuất là để lại cả hai cho người ngồi vào máy tiếp theo.
 */
export const CHUNK_STATE_PREFIX = 'driveR_chunk_';

/** Xoá bản ghi của một người, hoặc của mọi người khi không truyền `userId`. */
export function clearChunkRecords(userId) {
  const prefix = userId ? `${CHUNK_STATE_PREFIX}${userId}_` : CHUNK_STATE_PREFIX;
  try {
    const { localStorage } = window;
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key?.startsWith(prefix)) localStorage.removeItem(key);
    }
  } catch {
    /* kho bị chặn ⇒ cũng không có gì để xoá */
  }
}
