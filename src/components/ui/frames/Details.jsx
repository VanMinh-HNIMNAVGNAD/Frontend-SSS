// Tâm khung (0, 0), bán kính ảnh 41. Đặt hoạ tiết dọc theo mép bằng góc tính từ 12 giờ.
export function Around({ count, start = 0, step = 360 / count, children }) {
  return Array.from({ length: count }, (_, i) => (
    <g key={i} transform={`rotate(${start + i * step})`}>
      {typeof children === 'function' ? children(i) : children}
    </g>
  ));
}

export function Rim({ color, width = 3, r = 44, ...props }) {
  return <circle r={r} fill="none" stroke={color} strokeWidth={width} {...props} />;
}

export function Spark({ x, y, size = 6, color = '#fff', outline, delay = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 10})`}>
      <path className="af-spark" style={{ animationDelay: `${delay}s` }}
        d="M0-11Q1-1 9 0Q1 1 0 11Q-1 1-9 0Q-1-1 0-11Z"
        fill={color} stroke={outline} strokeWidth="1.5" />
    </g>
  );
}

export function Leaf({ transform, color = '#10ad86', light = '#8bf4bf' }) {
  return (
    <g transform={transform}>
      <path d="M0 0Q-6-11 15-13Q14 2 0 0" fill={color} />
      <path d="M0 0Q-6-11 15-13Z" fill={light} />
    </g>
  );
}

export function Cloud({ transform, color = '#fff', edge = '#78bdf9' }) {
  return (
    <g transform={transform}>
      <path d="M-11 4a5 5 0 0 1 1-10A8 8 0 0 1 5-7Q12-9 12-3C19-2 17 4 13 4Z"
        fill={color} stroke={edge} strokeWidth="1.5" />
      <path d="M-14 1Q-8 3-3 0Q1 3 6 1L15 1Q16 4 12 4H-10Z" fill={edge} opacity=".45" />
    </g>
  );
}
