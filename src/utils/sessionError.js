/**
 * Lỗi lúc nạp hồ sơ có phải chỉ là TẠM THỜI (mất mạng, máy chủ đang khởi động lại) không?
 *
 * Tạm thời thì giữ phiên. 401 mà token vẫn còn trong kho cũng là tạm thời: interceptor ở `services/api.js`
 * đã thử làm mới, và nó tự xoá token khi kết luận được rằng phiên đã chết — còn token tức là lượt làm
 * mới hỏng vì mạng.
 *
 * @param {{ status?: number, sessionMismatch?: boolean }} err
 * @param {boolean} tokenStillStored
 */
export function isTransientSessionError(err, tokenStillStored) {
  if (err?.sessionMismatch || !tokenStillStored) return false;
  const status = err?.status;
  return !status || status >= 500 || status === 401 || status === 408 || status === 429;
}
