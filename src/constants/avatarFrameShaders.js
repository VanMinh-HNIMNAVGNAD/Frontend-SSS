/**
 * Viền ảnh đại diện vẽ bằng shader (30/11/2026) — người dùng: "khung viền avatar hơi đơn điệu, cảm giác
 * như phối màu đơn giản, có thư viện nào thì tích hợp".
 *
 * Thư viện: @paper-design/shaders-react (Apache-2.0) — `MeshGradient`: các đốm màu trôi theo quỹ đạo
 * riêng rồi bị uốn bằng nhiễu hữu cơ + xoáy, nên viền có chiều sâu và chuyển động mà một
 * `conic-gradient` CSS không làm được. Vòng viền vẫn là phần tử tròn bị khoét ruột bằng `mask`
 * (`styles/avatar-frames.css`); shader chỉ là thứ nằm bên trong vòng đó.
 *
 * MỖI shader là một WebGL context (trình duyệt giữ ~16), nên chỉ avatar đang "sống" mới dùng nó
 * (`FramedAvatar`: không `still`, không ở chế độ kính Tiết kiệm, có WebGL2). Các ô trong lưới chọn
 * viền, máy không có WebGL… dùng `meshFallback(colors)` — cùng bảng màu, vẽ bằng gradient CSS.
 *
 * Id phải nằm trong `PAID_AVATAR_FRAMES` (constants/avatarFrames.js). Viền KHÔNG có ở đây (Sao chổi,
 * Cyber và mọi viền miễn phí) là viền hoa văn / một màu — giữ bản CSS.
 */
export const SHADER_RINGS = {
  aurora: { colors: ['#22d3ee', '#818cf8', '#e879f9', '#34d399', '#0ea5e9'], distortion: 0.85, swirl: 0.7, speed: 0.55 },
  neon: { colors: ['#00f0ff', '#2563eb', '#67e8f9', '#a5f3fc', '#0891b2'], distortion: 0.6, swirl: 0.35, speed: 0.9 },
  gold: { colors: ['#fff1b8', '#d4a017', '#fff8dc', '#a16207', '#f5c542', '#7c4a03'], distortion: 0.55, swirl: 0.3, speed: 0.35 },
  galaxy: { colors: ['#1e1b4b', '#7c3aed', '#db2777', '#312e81', '#a855f7', '#f0abfc'], distortion: 0.9, swirl: 0.8, speed: 0.45 },
  sakura: { colors: ['#fff1f5', '#f9a8d4', '#ec4899', '#fbcfe8', '#f472b6'], distortion: 0.7, swirl: 0.4, speed: 0.4 },
  flame: { colors: ['#7f1d1d', '#ef4444', '#f97316', '#facc15', '#fff7ed'], distortion: 1, swirl: 0.85, speed: 1.25 },
  diamond: { colors: ['#ffffff', '#bae6fd', '#c4b5fd', '#fbcfe8', '#e0f2fe', '#a5f3fc'], distortion: 0.75, swirl: 0.55, speed: 0.5 },
  rainbow: { colors: ['#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#6366f1', '#d946ef'], distortion: 0.5, swirl: 0.6, speed: 0.7 },
  frost: { colors: ['#f0f9ff', '#7dd3fc', '#0ea5e9', '#e0f2fe', '#38bdf8'], distortion: 0.7, swirl: 0.45, speed: 0.4 },
  thunder: { colors: ['#fde047', '#a855f7', '#6366f1', '#facc15', '#c084fc'], distortion: 0.95, swirl: 0.5, speed: 1.1 },
  heart: { colors: ['#fff1f2', '#fb7185', '#e11d48', '#be123c', '#fda4af'], distortion: 0.65, swirl: 0.35, speed: 0.6 },
  sun: { colors: ['#fef3c7', '#fbbf24', '#f97316', '#fde047', '#fb923c'], distortion: 0.8, swirl: 0.6, speed: 0.6 },
  moon: { colors: ['#1e1b4b', '#4338ca', '#a5b4fc', '#e0e7ff', '#6366f1'], distortion: 0.7, swirl: 0.5, speed: 0.35 },
  butterfly: { colors: ['#a78bfa', '#f472b6', '#38bdf8', '#34d399', '#fcd34d'], distortion: 0.8, swirl: 0.65, speed: 0.55 },
};

/**
 * Bản CSS của cùng bảng màu: bốn quầng màu mờ dần chồng lên màu nền — gần giống một khung hình của
 * `MeshGradient`, nên ô xem trước và viền "sống" không lệch nhau về màu.
 */
export function meshFallback(colors) {
  const [c0, c1 = c0, c2 = c1, c3 = c0, c4 = c1] = colors;
  return [
    `radial-gradient(circle at 18% 22%, ${c1} 0, transparent 55%)`,
    `radial-gradient(circle at 86% 28%, ${c2} 0, transparent 52%)`,
    `radial-gradient(circle at 70% 92%, ${c3} 0, transparent 56%)`,
    `radial-gradient(circle at 10% 86%, ${c4} 0, transparent 52%)`,
    c0,
  ].join(', ');
}

let webgl2;
/** Trình duyệt có WebGL2 không (Paper Shaders cần). Dò một lần rồi nhớ; trả lại context ngay. */
export function supportsWebGL2() {
  if (webgl2 !== undefined) return webgl2;
  webgl2 = false;
  if (typeof document === 'undefined') return webgl2;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    webgl2 = Boolean(gl);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    webgl2 = false;
  }
  return webgl2;
}
