import { MeshGradient } from '@paper-design/shaders-react';

/**
 * Ruột shader của vòng viền (`FramedAvatar`). Tách file riêng để thư viện (~430 KB) chỉ tải khi có
 * avatar nào thật sự cần — `FramedAvatar` nạp nó bằng `React.lazy`. Nằm TRONG `.af__ring`, nên mask
 * khoét ruột của vòng cắt luôn cả canvas này.
 */
export default function AvatarShaderRing({ colors, distortion, swirl, speed }) {
  return (
    <MeshGradient
      colors={colors}
      distortion={distortion}
      swirl={swirl}
      speed={speed}
      // Lệch đồng hồ để hai avatar cùng viền không chạy trùng pha; 7 s cho mẫu hình đã "tản" đẹp.
      frame={7000}
      grainMixer={0}
      grainOverlay={0}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
    />
  );
}
