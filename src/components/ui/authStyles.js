/** Kiểu dùng chung cho các biểu mẫu xác thực và điều khoản. */
export const AUTH_CARD = 'w-full popup-surface rounded-[28px] p-6 sm:p-8 relative z-10';

export const AUTH_TITLE =
  'text-2xl font-bold text-center text-slate-900 dark:text-white tracking-tight mb-6';

export const AUTH_LABEL = 'text-sm text-slate-700 dark:text-slate-200 block mb-2 font-bold';

export const AUTH_INPUT_ICON =
  'w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 pointer-events-none';

export const AUTH_INPUT =
  'w-full h-12 pl-12 pr-4 rounded-2xl text-base font-semibold text-slate-900 dark:text-white ' +
  'form-field ' +
  'focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25 outline-none transition ' +
  'placeholder-slate-400 dark:placeholder-slate-500';

/** Nút Google/GitHub. Dùng kèm `group` để icon và nhãn sáng lên khi rê chuột. */
export const AUTH_SOCIAL_BUTTON =
  'group flex-1 h-12 rounded-2xl surface-muted ' +
  'enabled:hover:bg-[var(--row-hover)] ' +
  'transition-all duration-200 flex items-center justify-center gap-2.5 cursor-pointer ' +
  'disabled:opacity-45 disabled:cursor-not-allowed';

export const AUTH_SOCIAL_LABEL =
  'text-sm font-semibold text-slate-700 dark:text-slate-200 group-hover:text-slate-900 dark:group-hover:text-white transition-colors duration-200';

export const AUTH_GITHUB_ICON =
  'w-6 h-6 text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-colors duration-200 fill-current';

export const AUTH_DIVIDER_LINE = 'w-full border-t border-divider';

export const AUTH_DIVIDER_TEXT =
  'px-3 py-0.5 rounded-full bg-[var(--chip-fill)] ' +
  'text-slate-500 dark:text-slate-400 font-bold tracking-wider';

export const AUTH_ERROR =
  'p-3 bg-red-50 dark:bg-red-500/15 border border-red-200 dark:border-red-500/30 rounded-xl text-sm text-red-700 dark:text-red-300 text-center font-semibold';

export const AUTH_PRIMARY_BUTTON =
  'w-full h-12 rounded-2xl btn-accent hover:brightness-105 text-base font-bold tracking-wide transition flex items-center justify-center gap-2.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

/** Chữ phụ: gợi ý, câu "chưa có tài khoản?". */
export const AUTH_MUTED = 'text-slate-600 dark:text-slate-400';

export const AUTH_LINK = 'text-blue-600 dark:text-blue-400 hover:underline font-bold';

/** Dòng nhấn mạnh trong câu phụ, ví dụ địa chỉ email vừa nhận mã. */
export const AUTH_STRONG = 'font-bold text-slate-900 dark:text-white break-all';

export const AUTH_SUCCESS_BADGE =
  'w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-300 dark:border-emerald-500/40 flex items-center justify-center animate-[otpPop_0.35s_ease-out]';

export const AUTH_SUCCESS_ICON = 'w-8 h-8 text-emerald-600 dark:text-emerald-400';

export const AUTH_SUCCESS_TEXT = 'text-base font-bold text-emerald-700 dark:text-emerald-300';
