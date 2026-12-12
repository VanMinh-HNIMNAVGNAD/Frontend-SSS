import { Around, Leaf, Rim } from './Details';

export function Classic() {
  return <>
    <Rim color="#49576b" r={45} width={6} />
    <Rim color="#ced8e4" r={45} width={3.5} />
    <Around count={4}>
      <path d="M-16-42Q0-49 16-42L0-43Z" fill="#fff" />
      <path d="M-10-45L0-51L10-45L0-39Z" fill="#43536a" stroke="#dbeafe" />
      <path d="M-5-45L0-49L5-45L0-42Z" fill="#fff" />
    </Around>
  </>;
}

export function Ocean() {
  return <>
    <Rim color="#124aa2" width={6} />
    <Around count={7} start={-20}>
      <path d="M-22-36Q-14-41-8-47Q1-56 10-47Q4-49 3-44Q4-40 19-39Q7-41-3-41Q-13-41-22-36" fill="#128ddd" />
      <path d="M-18-39C-6-44-5-57 10-47Q2-50 4-43Q0-45 1-48Q-1-46-1-44Q-3-45-3-47Q-8-41-18-39" fill="#77efff" />
      <path d="M-8-47Q0-55 10-47Q3-51-8-47" fill="#fff" />
      <circle cx="14" cy="-46" r="1.9" fill="#38c8ff" />
    </Around>
  </>;
}

export function Mint() {
  return <>
    <Rim color="#078577" r={43} />
    <Rim color="#54ddb4" r={47} width={1.6} strokeDasharray="18 5" />
    <Around count={2} start={-51}>
      <Leaf transform="translate(0 -41) rotate(-12)" />
      <Leaf transform="translate(2 -41) scale(-1.2 1)" color="#01786e" light="#3bd1a7" />
      <Leaf transform="translate(-3 -42) rotate(59) scale(.82)" />
      <circle cy="-41" r="3" fill="#e2ffed" stroke="#0d9488" />
    </Around>
  </>;
}

export function Sunset() {
  return <>
    <Rim color="#a63886" r={44} width={5} />
    <path d="M-45 4A45 45 0 0 1 45 4" stroke="#ff7767" strokeWidth="5" />
    <path d="M-25-37A45 45 0 0 1 25-37" stroke="#ffc24d" strokeWidth="6" />
    <path d="M-40 23L-29 31L-24 28L-10 42H10L28 26L32 30L40 23Q0 72-40 23" fill="#a63886" />
    <g transform="translate(0 42)">
      <path d="M-15 0a15 15 0 0 1 30 0Z" fill="#ffbd39" stroke="#f75a44" strokeWidth="2" />
      <path d="M-12-5H12M-8-9H8" stroke="#fff2ac" strokeWidth="2" />
      <path d="M-23 0H23M-15 4H15M-7 8H7" stroke="#e24779" strokeWidth="3" />
    </g>
  </>;
}

export function Lavender() {
  return <>
    <Rim color="#8960c6" r={43} />
    <Rim color="#c0a6ff" r={47} width={2} strokeDasharray=".8 5.1" />
    <Around count={2} start={-102}>
      <path d="M-22-40Q-2-51 23-39" stroke="#6145a0" strokeWidth="2" />
      <Around count={5} start={-20} step={10}>
        <ellipse cx="1" cy="-48" rx="5.5" ry="3.2" transform="rotate(-32 1 -48)" fill="#ab86f9" />
        <ellipse cx="1" cy="-43" rx="5.5" ry="2.8" transform="rotate(27 1 -43)" fill="#7041c8" />
      </Around>
    </Around>
  </>;
}

export function Rose() {
  return <>
    <Rim color="#aa284e" width={4} />
    <Rim color="#fb8ea0" width={2} r={47} />
    <Around count={2} start={-44}>
      <Leaf transform="translate(6 -41) rotate(27)" />
      <Leaf transform="translate(-7 -41) rotate(-37) scale(-1 1)" />
      <g transform="translate(0 -43)">
        <path d="M-12-3Q-10-13 0-11Q11-13 12-3Q17 6 5 10Q-6 16-12 5Q-16 0-12-3" fill="#a61246" />
        <path d="M-10-7Q5-15 10-5Q12 0 6 4Q7-6-10-7M-11-4Q-9 4 1 4Q-6 12-11 4Z" fill="#ff768d" />
        <path d="M-6-4Q5-6 4 2Q-3 6-6-4M-2 9Q6 6 11 1Q10 10-2 9" fill="#ffb0b9" />
        <path d="M-3-2Q2-3 2 1Z" fill="#ec1d52" />
      </g>
    </Around>
  </>;
}

export function Citrus() {
  return <>
    <Rim color="#ff911b" r={45} width={6} />
    <Rim color="#ffed74" r={46} width={3} strokeDasharray="8 4" />
    <Around count={2} start={45}>
      <Leaf transform="translate(-5 -42) rotate(-30) scale(-1 1)" color="#638e18" light="#b6e44e" />
      <circle cy="-43" r="14" stroke="#f79513" strokeWidth="2" fill="#fffbd7" />
      <g transform="translate(0 -43)">
        <Around count={8}>
          <path fill="#ffb01c" d="M0-1L-3.4-9.8Q0-12 3.4-9.8Z" />
        </Around>
      </g>
    </Around>
  </>;
}

export function Mono() {
  return <>
    <Rim color="#18181b" width={8} r={46} />
    <Rim color="#fff" width={6} r={46} />
    <Rim color="#18181b" r={44.5} pathLength="40" strokeDasharray="1 1" />
    <Rim color="#18181b" r={47.5} pathLength="40" strokeDasharray="1 1" strokeDashoffset="1" />
  </>;
}

export function Dashed() {
  return <>
    <Rim color="#75839c" r={45} width={5} pathLength="16" strokeDasharray=".53 .47" />
    <Rim color="#b8c6da" r={49} width={1.8} pathLength="16" strokeDasharray=".32 .68" strokeDashoffset=".42" />
  </>;
}

export function Twin() {
  return <>
    <Rim color="#0b8d97" r={43} />
    <Rim color="#33ceba" r={49} />
    <Around count={2} start={55}>
      <path d="M-13-47Q-3-48 0-46T12-41" stroke="#33ceba" strokeWidth="4" />
      <path d="M-13-41Q-3-43 0-46T12-48" stroke="#0b8d97" strokeWidth="4" />
      <path d="M-5-46L0-50L5-46L0-42Z" fill="#fff" />
    </Around>
  </>;
}

export function Forest() {
  return <>
    <Rim color="#226651" r={43} />
    <Around count={2}>
      <Around count={10} start={-80} step={17}>
        {(i) => <Leaf transform="translate(-6 -42) rotate(9) scale(.86)" color={i % 2 ? '#168451' : '#1c594a'} light={i % 2 ? '#9acd62' : '#45b875'} />}
      </Around>
      <circle cy="-44" cx="9" r="3" fill="#ffb94b" />
      <circle cy="-48" cx="14" r="2.3" fill="#f38042" />
    </Around>
  </>;
}

export function Candy() {
  return <>
    <Rim color="#c84c82" r={45} width={8} />
    <Rim color="#fff6eb" r={45} width={6} />
    <Around count={20}>
      <path d="M-6-48L1-48L7-42H0Z" fill="#ff5896" />
    </Around>
    <g transform="translate(-32 31) rotate(33)">
      <path d="M-6 0L-18-8L-18 7ZM6 0L18-8L18 7Z" fill="#76edee" stroke="#15869e" strokeWidth="2" />
      <ellipse rx="11" ry="9" fill="#fb509a" stroke="#ba357b" strokeWidth="2" />
      <path d="M-7 0Q-6-5 0-5" stroke="#fff" strokeWidth="2.5" />
    </g>
  </>;
}
