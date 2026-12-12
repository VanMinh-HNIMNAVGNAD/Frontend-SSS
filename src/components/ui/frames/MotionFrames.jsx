import { Around, Cloud, Leaf, Rim, Spark } from './Details';

export function Dots() {
  return <>
    <Rim color="#8788f9" r={45} width={1.6} />
    <Around count={16}>
      {(i) => (
        <circle cy="-45" r={i % 2 ? 3.2 : 4.6} fill={i % 2 ? '#5cc9ff' : '#6556e6'}
          className="af-wave" style={{ animationDelay: `${i * .15 - 2.4}s` }} />
      )}
    </Around>
  </>;
}

export function Pulse() {
  const beat = 'M-26 36Q-22 42-15 42H-9L-4 32 3 52 9 40 12 42H16Q22 42 26 36';
  return <>
    <Rim color="#18c8a9" className="af-echo" />
    <Rim color="#08796e" r={43} width={4} />
    <path d={beat} stroke="#075951" strokeWidth="7" />
    <path d={beat} stroke="#23c8a7" strokeWidth="3.5" />
    <path d={beat} stroke="#bafff0" strokeWidth="3.5" className="af-trace" pathLength="100" />
  </>;
}

export function Spinner() {
  return <g className="af-orbit">
    <Around count={3}>
      {(i) => <>
        <path d="M-45 4A45 45 0 0 1 0-45L-3-51L13-45L-3-37L0-41Q-38-40-45 4" fill={['#2965ec', '#23b6fa', '#5444ca'][i]} />
        <circle cx="-45" cy="10" r="2.2" fill="#639df9" />
      </>}
    </Around>
  </g>;
}

export function Aurora() {
  return <>
    <Rim color="#36368c" r={44} width={7} />
    <g className="af-drift">
      <Around count={3}>
        <path d="M-44 13C-40-18-54-44-10-47Q12-46 22-39C-17-54-26-18-34-23Q-42-10-44 13" fill="#48eacb" />
        <path d="M-43-6C-47-57-27-27-13-48Q-16-37-28-31Q-43-17-43-6" fill="#51baff" />
        <path d="M-49-13C-42-42-29-31-25-45Q-22-33-37-23Z" fill="#bd87ff" />
        <path d="M-47-14Q-43-33-33-33T-15-46" stroke="#dafff7" strokeWidth="1.6" />
      </Around>
    </g>
    <Spark x={33} y={-33} size={10} outline="#764ad9" />
    <Spark x={-23} y={39} size={7} delay={-1} outline="#008bb6" />
  </>;
}

export function Neon() {
  return <>
    <Rim color="#1e255f" width={8} r={45} />
    <Around count={2} start={-30}>
      {(i) => <g stroke={i ? '#ff60df' : '#09eafa'}>
        <path d="M-45 3A45 45 0 0 1 44-9" strokeWidth="5" />
        <path d="M-45 3A45 45 0 0 1 44-9" stroke="white" strokeWidth="1.8" pathLength="100" className="af-current" />
        <path d="M-10-51L-18-39M-1-51L-9-39" strokeWidth="5" />
      </g>}
    </Around>
  </>;
}

export function Gold() {
  return <>
    <Rim color="#995323" r={45} width={8} />
    <Rim color="#f8b32d" r={45} width={5.5} />
    <Rim color="#ffed97" r={47} width={2} />
    <Around count={2} start={90}>
      <path d="M-27-37Q-8-45 0-54Q10-44 27-37L0-42Z" fill="#ffda60" stroke="#ac631a" strokeWidth="1.5" />
      <path d="M-7-44L0-52L7-44L0-40Z" fill="#cc7913" />
    </Around>
    <path d="M-16-39L-21-54L-9-47L0-59L9-47L21-54L16-39Q0-44-16-39Z" fill="#ffc83b" stroke="#935119" strokeWidth="2" />
    <path d="M-16-39L-21-54L-11-42L0-59L11-42L21-54L16-39Q0-44-16-39Z" fill="#ffed93" />
    <path d="M0-54L5-48L0-43L-5-48Z" fill="#db324c" stroke="#ac5813" />
    <path d="M0-53V-48H-4Z" fill="#ffb7ac" />
    <path d="M-16-38Q0-43 16-38" stroke="#bb641e" strokeWidth="3" />
    <Spark x={15} y={-48} size={8} />
    <Spark x={-28} y={35} size={8} delay={-1.4} color="#fffcce" outline="#e5a522" />
  </>;
}

export function Galaxy() {
  return <>
    <Rim color="#392465" r={45} width={9} />
    <g className="af-drift">
      <Rim color="#a689ff" r={46} width={2} strokeDasharray="1 8 2 14 1 12" />
      <Rim color="#f4baff" r={43} width={2} strokeDasharray=".2 13 .3 23" />
    </g>
    <g transform="translate(32 -30) rotate(-33)">
      <circle r="13" fill="#854de0" stroke="#432c96" strokeWidth="1.6" />
      <path d="M-11-5A12 12 0 0 1 11-5Q0-1-11-5" fill="#cd9aff" />
      <path d="M-11 4Q0 9 11 4Q0 16-11 4" fill="#5e34bc" />
      <path d="M-14-4C-46 7 46 7 14-4" stroke="#faa5e5" strokeWidth="3" />
    </g>
    <Spark x={-36} y={-27} size={7} outline="#7c52cb" />
    <Spark x={-26} y={37} size={10} color="#ffe174" outline="#6834c5" delay={-1.3} />
    <Spark x={-14} y={45} size={5} delay={-.7} />
  </>;
}

function Blossom({ transform }) {
  return <g transform={transform}>
    <g className="af-sway">
      <Around count={5}>
        <path d="M0 1Q-8-5-3-12L0-10L3-12Q8-5 0 1" fill="#ffd6e8" stroke="#ef548d" strokeWidth="1.4" />
        <path d="M0 1L-2-6L1-4L2-6Z" fill="#fe8ebc" />
      </Around>
      <circle r="2.7" fill="#ffcd53" stroke="#d46644" />
    </g>
  </g>;
}

export function Sakura() {
  return <>
    <Rim color="#bc4279" width={4} r={44} />
    <path d="M-45 5Q-51-37 1-47M0 47Q44 45 48-10" stroke="#fb95bd" strokeWidth="4" />
    <Leaf transform="translate(-34 -28) rotate(-106) scale(.88)" />
    <Leaf transform="translate(32 30) rotate(76)" />
    <Blossom transform="translate(-30 -32) scale(1.22)" />
    <Blossom transform="translate(-12 -43) scale(.77)" />
    <Blossom transform="translate(34 28) rotate(27)" />
    <Around count={3} start={34} step={102}>
      {(i) => <g transform="translate(0 -47)">
        <path className="af-petal" style={{ animationDelay: `${-1.1 * i}s` }}
          d="M-2 5Q-6-2 0-6L1-3L4-4Q6 2-2 5" fill="#ffa6c4" stroke="#ed5c91" />
      </g>}
    </Around>
  </>;
}

export function Flame() {
  return <>
    <Rim color="#e63814" width={6} r={44} />
    <Rim color="#ffae00" width={2.5} r={42} />
    {[-1, 1].map(side => <g key={side} transform={`scale(${side} 1)`}>
      <g className="af-fire" style={{ animationDelay: side === 1 ? '-.45s' : '0s' }}>
        <path d="M4 45Q34 45 42 11Q46-6 34-34Q48-28 48-9L53-18Q61 4 49 20L54 16Q47 45 4 45" fill="#f04216" />
        <path d="M6 44C31 42 50 17 42-18Q49-9 47 9L52 1Q49 31 30 36L35 37Q25 45 6 44" fill="#ff9700" />
        <path d="M8 44Q44 31 45 1Q46 35 8 44" fill="#fff275" />
      </g>
      <path className="af-ember" d="M27-33Q19-39 27-48Q25-42 30-39Z" fill="#ff7900" />
    </g>)}
  </>;
}

export function Diamond() {
  return <>
    <Rim color="#5d5dbf" r={45} width={7} />
    <Around count={16}>
      <path d="M-9-44L0-50L9-44L0-40Z" fill="#bcadff" />
      <path d="M-9-44L0-50V-40Z" fill="#89e3ff" />
      <path d="M-9-44L0-50L9-44Z" fill="#e1faff" />
    </Around>
    <g transform="translate(0 43)">
      <path d="M-14-4L-8-10H8L14-4L0 11Z" fill="#77dbff" stroke="#635ab6" strokeWidth="2" />
      <path d="M-13-4H13L6-10L4-4L0 10L-4-4L-7-10Z" fill="#b699ff" />
      <path d="M-5-4L0-10L5-4L0 8Z" fill="#eeffff" />
    </g>
    <Spark x={32} y={-33} size={10} outline="#8c77dc" />
    <Spark x={-40} y={21} size={7} delay={-1.4} outline="#68b7f0" />
    <Spark x={6} y={39} size={7} delay={-.7} />
  </>;
}

export function Rainbow() {
  return <>
    {['#f45e89', '#ffbd38', '#42dba7', '#5184ed'].map((color, i) => (
      <Rim key={color} color={color} r={50 - 2.6 * i} width={3.3} />
    ))}
    <g className="af-bob">
      <Cloud transform="translate(-34 26)" />
      <Cloud transform="translate(36 -23) scale(.9)" />
    </g>
    <Spark x={-29} y={-34} size={7} color="#fffcb6" outline="#ffa500" />
    <Spark x={19} y={42} size={6} delay={-1.2} />
  </>;
}

export function Comet() {
  return <>
    <Rim color="#3c4378" r={44} width={4} />
    <Rim color="#a4aeff" r={49} width={1.6} strokeDasharray=".5 9" />
    <g className="af-orbit">
      <Around count={2} start={36}>
        {(i) => <>
          <path d="M-40 26A48 48 0 0 1 0-48V-41Q-52-38-40 26" fill={i ? '#74ddff' : '#ffa51f'} />
          <path d="M-40-17Q-27-43 0-46V-43Q-26-40-40-17" fill="#fffad9" />
          <circle cy="-45" r="6" fill="#fff" stroke={i ? '#35aaff' : '#ffbf47'} strokeWidth="3" />
          <Spark x={0} y={-45} size={11} />
        </>}
      </Around>
    </g>
  </>;
}

export function Frost() {
  return <>
    <Rim color="#198ac9" width={6} />
    <Around count={12}>
      {(i) => <g className="af-crystal" style={{ animationDelay: `${-.3 * i}s` }}>
        <path d="M-6-42L-4-48L0-54L5-47L6-42L0-40Z" fill="#a1f2ff" stroke="#329ad8" strokeWidth="1.3" />
        <path d="M0-53V-41L5-43Z" fill="#4696e8" />
        <path d="M0-53L-5-46L0-44Z" fill="#fff" />
      </g>}
    </Around>
    <g transform="translate(32 -32)">
      <g className="af-drift">
        <Around count={6}>
          <path d="M0 0V-14M-4-11L0-7L4-11" stroke="#1673c6" strokeWidth="5" />
          <path d="M0 0V-14M-4-11L0-7L4-11" stroke="#fff" strokeWidth="2.5" />
        </Around>
      </g>
    </g>
  </>;
}

export function Thunder() {
  return <>
    <Rim color="#5737ad" width={6} />
    <Around count={2} start={41}>
      <path d="M-44 8L-48-8L-43-7L-41-27L-35-22L-22-44L-20-39L-5-45" stroke="#997dff" strokeWidth="5" />
      <path d="M-44 8L-48-8L-43-7L-41-27L-35-22L-22-44L-20-39L-5-45" stroke="#fff7ac" strokeWidth="2.5" className="af-bolt" />
      <path d="M-18-40L2-56H16L4-47H17L-10-32L-3-41Z" fill="#ffcf28" stroke="#4f2e99" strokeWidth="2" />
      <path d="M-9-43L3-54H9Z" fill="#fff6aa" />
    </Around>
  </>;
}

function Love({ transform }) {
  return <g transform={transform}>
    <g className="af-beat">
      <path d="M0 10C-21-3-8-15 0-7C8-15 21-3 0 10" fill="#fa4266" stroke="#b51a53" strokeWidth="2" />
      <path d="M-8-3Q-8-7-4-6" stroke="#ffdce0" strokeWidth="3" />
      <path d="M0 8L9-3Q9 1 0 8" fill="#bf1543" />
    </g>
  </g>;
}

export function Heart() {
  return <>
    <Rim color="#ce3163" r={44} width={4} />
    <Rim color="#ff92b5" r={48} width={3} strokeDasharray="1 6" />
    <Love transform="translate(-32 -30) rotate(-21) scale(.75)" />
    <Love transform="translate(30 32) rotate(14) scale(1.25)" />
    <Love transform="translate(45 11) rotate(22) scale(.52)" />
    <Spark x={-25} y={37} size={6} outline="#d92e74" />
  </>;
}

export function Cyber() {
  return <>
    <Rim color="#183351" r={45} width={7} />
    <g className="af-scan">
      <Rim color="#14e5ef" r={44} pathLength="100" strokeDasharray="1 2 1 2 16 3" strokeLinecap="butt" />
    </g>
    <Around count={4} start={45}>
      <path d="M-25-43H-15L-9-50H9L15-43H25L18-36H-18Z" fill="#183351" stroke="#0ccbd5" strokeWidth="1.6" />
      <path d="M-9-44H-5L-2-40H2L5-44H9" stroke="#a6ff60" strokeWidth="3" strokeLinecap="square" />
      <circle cy="-45" r="1.6" fill="white" />
    </Around>
  </>;
}

export function Sun() {
  return <>
    <g className="af-drift">
      <Around count={18}>
        {(i) => <g transform={i % 2 ? 'translate(0 5)' : undefined}>
          <path d="M-6-43Q0-50 0-56Q1-49 6-43Z" fill="#ffb81b" stroke="#eb7618" strokeWidth="1.6" />
          <path d="M0-53L3-43H0Z" fill="#fff8b4" />
        </g>}
      </Around>
    </g>
    <Rim color="#e87a16" width={6} />
    <Rim color="#ffd044" width={4} />
    <Rim color="#fff4a8" r={43} width={1.4} />
    <g className="af-bob"><Cloud transform="translate(-27 36) scale(1.14)" edge="#ef962b" /></g>
  </>;
}

export function Moon() {
  return <>
    <Rim color="#313071" r={44} width={6} />
    <Rim color="#9587ed" r={48} width={1.8} />
    <Rim color="#e2e5ff" r={44} width={2} strokeDasharray=".5 11" />
    <g className="af-bob">
      <path d="M32-48A17 17 0 1 0 48-26A15 15 0 0 1 32-48" fill="#ffdf77" stroke="#af7234" strokeWidth="1.6" />
      <path d="M25-44Q11-22 41-20Q19-19 25-44" fill="#fff6c5" />
    </g>
    <Spark x={41} y={-40} size={6} color="#fff3a2" outline="#efab24" />
    <Spark x={-30} y={-33} size={7} color="#ffdc6e" outline="#423280" delay={-1.3} />
    <Cloud transform="translate(-27 34)" color="#e9e8ff" edge="#8277d1" />
    <Cloud transform="translate(-12 43) scale(.7)" edge="#a7a1f8" />
  </>;
}

function Wings({ transform }) {
  return <g transform={transform}>
    <g className="af-bob">
      {[-1, 1].map(side => (
        <g key={side} transform={`scale(${side} 1)`}>
          <g className="af-wing">
            <path d="M0 0C-25-32-25-6-12 0C-24 13-9 19 0 3Z" fill="#48207c" />
            <path d="M-2-1Q-20-21-17-9Q-15-2-2-1" fill="#56e4ff" />
            <path d="M-2 1Q-17 0-13 8Q-8 13-2 1" fill="#ff82d6" />
            <path d="M-3 0L-14-6L-9-1Z" fill="#937aff" />
            <circle cx="-15" cy="-9" r="1.5" fill="#fff" />
          </g>
          <path d="M0 2Q1-7-5-9" stroke="#492475" strokeWidth="1.5" />
        </g>
      ))}
      <ellipse rx="1.7" ry="6" fill="#312268" />
    </g>
  </g>;
}

export function Butterfly() {
  return <>
    <Rim color="#7546bc" r={43} width={3.5} />
    <Rim color="#df89fe" r={48} width={2} strokeDasharray="12 5 .5 5" />
    <Spark x={28} y={-34} size={8} color="#f6c8ff" outline="#8951d7" />
    <Spark x={-25} y={37} size={6} color="#a7ffff" outline="#7651d7" delay={-1.2} />
    <Wings transform="translate(-31 -31) rotate(-30)" />
    <Wings transform="translate(35 25) rotate(34) scale(.7)" />
  </>;
}
