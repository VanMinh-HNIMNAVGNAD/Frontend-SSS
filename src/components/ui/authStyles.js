/** Kiểu dùng chung cho các biểu mẫu xác thực và điều khoản. */
export const AUTH_CARD = 'w-full animate-dialog popup-surface rounded-[28px] p-6 sm:p-8 relative z-10';

export const AUTH_TITLE =
  'text-2xl md:text-[28px] md:leading-tight font-normal text-center md:text-left text-[var(--ink)]';

export const AUTH_LABEL = 'text-sm text-slate-700 dark:text-slate-200 block mb-1.5 font-medium';

export const AUTH_INPUT_ICON =
  'w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 pointer-events-none';

export const AUTH_INPUT =
  'w-full h-12 pl-12 pr-4 rounded-full text-base font-normal text-slate-900 dark:text-white ' +
  'form-field ' +
  'focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25 outline-none transition ' +
  'placeholder-slate-400 dark:placeholder-slate-500';

/** Nút Google/GitHub: xám khi chưa bấm được (đăng ký: chưa tích điều khoản), nền xanh nhạt + viền xanh + logo đủ màu khi bấm được. */
export const AUTH_SOCIAL_BUTTON =
  'group flex-1 md:flex-none min-w-0 h-12 px-4 rounded-full border text-sm font-medium ' +
  'flex items-center justify-center gap-2.5 cursor-pointer transition-all duration-300 ' +
  'border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_10%,var(--popup))] dark:bg-[color-mix(in_srgb,var(--accent)_20%,var(--popup))] ' +
  'text-[var(--ink)] shadow-[var(--elev-1)] ' +
  'enabled:hover:bg-[color-mix(in_srgb,var(--accent)_18%,var(--popup))] dark:enabled:hover:bg-[color-mix(in_srgb,var(--accent)_30%,var(--popup))] enabled:hover:shadow-[var(--elev-2)] ' +
  'disabled:border-[var(--app-border)] disabled:bg-[var(--panel)] dark:disabled:bg-[var(--panel)] disabled:text-[var(--ink-subtle)] ' +
  'disabled:shadow-none disabled:cursor-not-allowed';

export const AUTH_SOCIAL_ICON =
  'w-6 h-6 shrink-0 transition-all duration-300 group-disabled:grayscale group-disabled:opacity-50';

export const AUTH_DIVIDER_LINE = 'w-full border-t border-divider';

export const AUTH_DIVIDER_TEXT =
  'px-3 py-0.5 rounded-full bg-[var(--chip-fill)] ' +
  'text-slate-500 dark:text-slate-400 font-medium';

export const AUTH_ERROR =
  'p-3 bg-red-50 dark:bg-red-500/15 border border-red-200 dark:border-red-500/30 rounded-2xl text-sm text-red-700 dark:text-red-300 text-center font-medium';

export const AUTH_PRIMARY_BUTTON =
  'w-full h-12 rounded-full btn-accent text-base font-medium transition flex items-center justify-center gap-2.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

/** Nút viền cho lối đi thứ hai (đăng ký): dễ thấy nhưng không tranh với nút chính. */
export const AUTH_SECONDARY_BUTTON =
  'w-full min-h-12 px-4 py-2 rounded-full border border-[var(--app-border)] text-sm font-medium text-[var(--ink)] ' +
  'hover:bg-[var(--panel)] transition flex flex-wrap items-center justify-center gap-x-1.5 text-center';

/** Chữ phụ: gợi ý, câu "chưa có tài khoản?". */
export const AUTH_MUTED = 'text-slate-600 dark:text-slate-400';

export const AUTH_LINK = 'text-blue-600 dark:text-blue-400 hover:underline font-medium';

/** Dòng nhấn mạnh trong câu phụ, ví dụ địa chỉ email vừa nhận mã. */
export const AUTH_STRONG = 'font-bold text-slate-900 dark:text-white break-all';

export const AUTH_SUCCESS_BADGE =
  'w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-300 dark:border-emerald-500/40 flex items-center justify-center animate-[otpPop_0.35s_ease-out]';

export const AUTH_SUCCESS_ICON = 'w-8 h-8 text-emerald-600 dark:text-emerald-400';

export const AUTH_SUCCESS_TEXT = 'text-base font-bold text-emerald-700 dark:text-emerald-300';
