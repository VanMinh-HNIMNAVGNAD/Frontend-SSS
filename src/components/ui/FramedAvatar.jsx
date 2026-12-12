import { isAvatarFrameId } from '../../constants/avatarFrames';
import * as Static from './frames/StaticFrames';
import * as Motion from './frames/MotionFrames';

const artwork = {
  classic: Static.Classic,
  ocean: Static.Ocean,
  mint: Static.Mint,
  sunset: Static.Sunset,
  lavender: Static.Lavender,
  rose: Static.Rose,
  citrus: Static.Citrus,
  mono: Static.Mono,
  dashed: Static.Dashed,
  twin: Static.Twin,
  forest: Static.Forest,
  candy: Static.Candy,
  dots: Motion.Dots,
  pulse: Motion.Pulse,
  spinner: Motion.Spinner,
  aurora: Motion.Aurora,
  neon: Motion.Neon,
  gold: Motion.Gold,
  galaxy: Motion.Galaxy,
  sakura: Motion.Sakura,
  flame: Motion.Flame,
  diamond: Motion.Diamond,
  rainbow: Motion.Rainbow,
  comet: Motion.Comet,
  frost: Motion.Frost,
  thunder: Motion.Thunder,
  heart: Motion.Heart,
  cyber: Motion.Cyber,
  sun: Motion.Sun,
  moon: Motion.Moon,
  butterfly: Motion.Butterfly,
};

// 1em = cạnh avatar. Header dùng sizeClass để đổi cỡ theo breakpoint.
// Viền nằm trên ảnh, tách khỏi vùng cắt tròn để giữ được cả cánh, lá và tia sáng.
export default function FramedAvatar({ src, name, frame, size, sizeClass = '', still = false, className = '', children }) {
  const Frame = isAvatarFrameId(frame) ? artwork[frame] : null;
  const initial = (name || 'U').trim().charAt(0).toUpperCase() || 'U';

  return (
    <span
      className={`af ${still ? 'is-static' : ''} ${sizeClass} ${className}`}
      data-frame={Frame ? frame : undefined}
      style={sizeClass ? undefined : { fontSize: `${size}px` }}
    >
      <span className="af__photo">
        {src ? <img src={src} alt="" referrerPolicy="no-referrer" draggable={false} /> : initial}
        {children}
      </span>
      {Frame && (
        <svg className="af__art" viewBox="-50 -50 100 100" fill="none" strokeLinecap="round"
          strokeLinejoin="round" aria-hidden="true" focusable="false">
          <Frame />
        </svg>
      )}
    </span>
  );
}
