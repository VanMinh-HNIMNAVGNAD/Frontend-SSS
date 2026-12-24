import { AUTH_DIVIDER_TEXT, AUTH_TITLE } from './authStyles';

/**
 * Bố cục hai bên của các trang xác thực: tiêu đề + phần dẫn (`aside`) bên trái, biểu mẫu bên phải.
 * Dưới 768px thì xếp dọc, `aside` nằm trên.
 *
 * @param {object} props
 * @param {string} props.title
 * @param {import('react').ReactNode} [props.aside]
 * @param {string} [props.divider] Chữ trên đường kẻ giữa hai bên, vd. "HOẶC EMAIL"
 * @param {import('react').ReactNode} props.children
 */
export default function AuthSplit({ title, aside, divider, children }) {
  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1.2fr)] md:items-center lg:gap-10">
      <div className="min-w-0 space-y-5">
        <h1 className={AUTH_TITLE}>{title}</h1>
        {aside}
      </div>

      <div className={`relative items-center justify-center self-stretch text-xs ${divider ? 'flex' : 'hidden md:flex'}`}>
        <div className="absolute inset-x-0 top-1/2 h-px bg-[var(--app-border)] md:inset-x-auto md:inset-y-0 md:left-1/2 md:h-auto md:w-px" />
        {divider && <span className={`relative md:w-min text-center ${AUTH_DIVIDER_TEXT}`}>{divider}</span>}
      </div>

      <div className="min-w-0">{children}</div>
    </div>
  );
}
