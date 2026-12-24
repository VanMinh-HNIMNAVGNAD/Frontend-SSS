/** Nền dùng chung của các biểu mẫu xác thực, theo giao diện sáng/tối. */
export default function AuthBackground({ children }) {
  return (
    <div className="min-h-dvh flex items-center justify-center p-4">
      <div className="w-full max-w-[460px] md:max-w-[960px]">{children}</div>
    </div>
  );
}
