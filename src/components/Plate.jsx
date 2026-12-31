import { memo, useMemo } from "react";
import { readDish } from "../utils/plate";

const C = 200;

// Stable pseudo-random numbers, so nothing on the plate jumps between renders.
const rand = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Spread n items evenly over a disc (sunflower spacing), offset by a seed. */
function spots(n, radius, seed) {
  return Array.from({ length: n }, (_, i) => {
    const r = radius * Math.sqrt((i + 0.6) / n);
    const a = i * 2.39996 + seed;
    return {
      x: C + r * Math.cos(a),
      y: C + r * Math.sin(a),
      turn: Math.round(rand(i + seed * 10) * 360),
    };
  });
}

const chunk = (fill, top, mark) => (
  <>
    <path d="M-23-8c2-14 18-17 29-12 13 5 20 16 15 27-5 12-20 15-31 11C-20 14-26 5-23-8Z" fill={fill} />
    <path d="M-15-8c3-8 13-9 20-6 8 3 12 9 9 15-3 5-12 6-18 3-8-3-12-6-11-12Z" fill={top} />
    <path d="M-9-9 1 5M0-12 9 1" stroke={mark} strokeWidth="3.4" strokeLinecap="round" />
  </>
);
const cube = (side, top, edge) => (
  <>
    <rect x="-20" y="-17" width="40" height="38" rx="6" fill={side} />
    <rect x="-20" y="-20" width="40" height="35" rx="6" fill={top} />
    {edge ? <path d="M-11-14V9M1-14V9M12-14V9" stroke={edge} strokeWidth="3.6" strokeLinecap="round" opacity=".75" /> : null}
  </>
);

/** kind: [count, spread radius, drawing] */
const ITEMS = {
  chicken: [7, 92, chunk("#A9521B", "#D98235", "#7C3510")],
  mutton: [7, 92, chunk("#642A17", "#8E4426", "#451809")],
  soya: [11, 100, <path d="M-13-3c1-9 12-12 20-7 9 5 8 17-2 20-10 2-19-3-18-13Z" fill="#A87845" stroke="#7F5427" strokeWidth="3" />],
  paneer: [8, 94, cube("#DDBF86", "#FFF3D3", "#C98B3B")],
  tofu: [8, 94, cube("#D9D3BC", "#FBF8EA", null)],
  egg: [4, 78, (
    <>
      <ellipse rx="29" ry="24" fill="#E6DDC6" cy="2" />
      <ellipse rx="29" ry="24" fill="#FFFDF5" />
      <circle r="12.5" cx="2" fill="#FFB81C" />
      <circle r="4" cx="-2" cy="-4" fill="#FFE08A" />
    </>
  )],
  fish: [4, 78, (
    <>
      <path d="M-34 0c10-20 40-22 58-6l14-11c3 11 3 23 0 34L24 7C6 22-24 20-34 0Z" fill="#D98A3C" />
      <path d="M-14-9c5 6 5 12 0 18M0-12c5 8 5 16 0 24M13-9c4 6 4 12 0 18" fill="none" stroke="#9A5418" strokeWidth="3" strokeLinecap="round" />
    </>
  )],
  prawn: [6, 88, (
    <>
      <path d="M17-13C2-25-21-15-19 5c1 13 14 18 23 12" fill="none" stroke="#F0794F" strokeWidth="13" strokeLinecap="round" />
      <path d="M-3-19l1 10M-17-8l10 4M-18 8l9-3" stroke="#FFC3A6" strokeWidth="3" strokeLinecap="round" />
    </>
  )],
  onion: [6, 108, (
    <g fill="none">
      <circle r="17" stroke="#A54A86" strokeWidth="4.5" />
      <circle r="10.5" stroke="#D9A0C4" strokeWidth="4" />
    </g>
  )],
  tomato: [5, 104, (
    <>
      <circle r="18" fill="#D63420" />
      <circle r="13.5" fill="#F26A4B" />
      <path d="M0-10V10M-9-5 9 5M9-5-9 5" stroke="#D63420" strokeWidth="3.5" />
    </>
  )],
  capsicum: [8, 108, <path d="M-17 6C-13-12 11-14 17 3" fill="none" stroke="#3F9A34" strokeWidth="8" strokeLinecap="round" />],
  mushroom: [6, 102, (
    <>
      <path d="M-19 2C-19-24 19-24 19 2c0 6-10 5-12 3v11c0 5-14 5-14 0V5c-2 2-12 3-12-3Z" fill="#F0E2CB" stroke="#A98660" strokeWidth="3" />
      <path d="M-10-3c4-7 16-7 20 0" fill="none" stroke="#A98660" strokeWidth="2.6" strokeLinecap="round" />
    </>
  )],
  potato: [6, 98, <path d="M-17-9c6-9 24-10 31 0 6 9 1 21-11 22-14 1-27-9-20-22Z" fill="#F2C964" stroke="#CF9A2D" strokeWidth="3" />],
  carrot: [8, 108, (
    <>
      <circle r="12.5" fill="#F07C1E" />
      <circle r="6" fill="#FFA95C" />
    </>
  )],
  peas: [16, 114, (
    <>
      <circle r="7.5" fill="#64A833" />
      <circle r="2.4" cx="-2" cy="-2.5" fill="#B5DC84" />
    </>
  )],
  corn: [18, 114, <path d="M-5 5c-2-8 1-11 5-11s8 3 5 11c-2 3-8 3-10 0Z" fill="#FFC933" stroke="#DB9B12" strokeWidth="1.6" />],
  cashew: [7, 106, <path d="M-10-5c0 13 14 16 20 6" fill="none" stroke="#F3DDAA" strokeWidth="9.5" strokeLinecap="round" />],
  garlic: [13, 114, <path d="M-8 0C-6-8 6-8 9-1 6 6-5 7-8 0Z" fill="#FFF6DC" stroke="#DDBE80" strokeWidth="2" />],
  leaf: [10, 116, (
    <>
      <path d="M0 13C-4 7-15 7-13-2c-1-7 7-8 9-6 0-8 8-8 8 0 3-2 10-1 9 6 2 9-9 9-13 15Z" fill="#3C8A2B" />
      <path d="M0 14V-5M0 5l-7-5M0 5l7-5" stroke="#A4D383" strokeWidth="1.8" strokeLinecap="round" />
    </>
  )],
  lemon: [2, 116, (
    <>
      <path d="M-24-7H24C22 25-22 25-24-7Z" fill="#F4C915" />
      <path d="M-18-7H18C16 17-16 17-18-7Z" fill="#FFF0A0" />
      <path d="M0-7V9M0-7-11 5M0-7 11 5" stroke="#F4C915" strokeWidth="2.6" />
    </>
  )],
  butter: [1, 20, (
    <>
      <path d="M-28 7c5 14 48 16 56-1 4-13-12-20-28-20S-33-6-28 7Z" fill="#FFDD6B" opacity=".75" />
      <rect x="-15" y="-15" width="29" height="25" rx="5" fill="#FFE994" />
    </>
  )],
};

const CHILLI = (
  <>
    <path d="M27-9C10-18-21-9-29 15c17-5 42-1 57-15 4-4 3-8-1-9Z" fill="#DB2F1B" />
    <path d="M22-10c5-3 12 1 10 8-3 4-9 3-10-1-1-3 1-4 0-7Z" fill="#3C7A2A" />
    <path d="M31-6c4-1 7-4 8-8" stroke="#3C7A2A" strokeWidth="3.6" strokeLinecap="round" fill="none" />
  </>
);

function Base({ base }) {
  if (base === "rice") {
    return spots(170, 128, 1).map((p, i) => (
      <ellipse key={i} rx="9.5" ry="3.9" fill={i % 7 === 0 ? "#F6B52C" : i % 2 ? "#FFFDF4" : "#EFE6CD"}
        transform={`translate(${p.x} ${p.y}) rotate(${p.turn})`} />
    ));
  }
  if (base === "noodles") {
    return spots(26, 88, 2).map((p, i) => (
      <path key={i} d="M-46 6C-30-28 2-24 6 0s34 26 42-6" fill="none" strokeWidth="7.5" strokeLinecap="round"
        stroke={["#EFC465", "#DDA540", "#F7D98C"][i % 3]} transform={`translate(${p.x} ${p.y}) rotate(${p.turn})`} />
    ));
  }
  if (base === "bread") {
    return (
      <>
        <path d="M78 190c4-70 60-118 130-112 66 5 118 56 114 124-4 70-60 122-128 119C124 318 73 262 78 190Z" fill="#C98638" />
        <path d="M88 190c4-63 55-105 119-100 60 5 106 50 102 112-3 63-53 110-115 107C131 306 84 256 88 190Z" fill="#EFC27B" />
        {spots(15, 88, 5).map((p, i) => (
          <ellipse key={i} rx={8 + rand(i) * 9} ry={6 + rand(i + 9) * 5} fill="#B36A26" opacity=".6"
            transform={`translate(${p.x} ${p.y}) rotate(${p.turn})`} />
        ))}
      </>
    );
  }
  if (base === "greens") {
    return spots(20, 100, 3).map((p, i) => (
      <path key={i} d="M-34 4C-28-22-4-15 2-22c10-6 30 0 32 18C26 20 6 13-2 21c-12 6-27-1-32-17Z"
        fill={["#6DB043", "#93CB5F", "#4B9332"][i % 3]} transform={`translate(${p.x} ${p.y}) rotate(${p.turn})`} />
    ));
  }
  return null;
}

/** One kind of food, dropped onto the plate piece by piece. */
function Food({ kind, seed }) {
  const [count, radius, art] = ITEMS[kind];
  return spots(count, radius, seed).map((p, i) => (
    <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.turn})`}>
      <g className="drop" style={{ animationDelay: `${i * 34}ms` }}>{art}</g>
    </g>
  ));
}

/**
 * The live plate. Give it any description and it draws the dish from above.
 * `lid` lowers a steel cloche over it once the order is placed.
 */
function Plate({ text = "", lid = false, tossing = false, still = false, className = "" }) {
  const dish = useMemo(() => readDish(text), [text]);
  const { base, sauce, proteins, extras, spice } = dish;
  const solids = extras.filter((k) => k !== "cream");

  return (
    <svg viewBox="0 0 400 400" aria-hidden="true"
      className={`plate ${still ? "still" : ""} ${tossing ? "tossing" : ""} ${className}`}>
      <circle cx="200" cy="200" r="194" fill="#fff" />
      <circle cx="200" cy="200" r="192" fill="none" stroke="var(--aubergine)" strokeWidth="4" />
      <circle cx="200" cy="200" r="181" fill="none" stroke="var(--turmeric)" strokeWidth="5" />
      <circle cx="200" cy="200" r="146" fill="#F3F5EE" />
      <circle cx="200" cy="200" r="146" fill="none" stroke="#DDE3D2" strokeWidth="2.5" />

      <g className="food">
        {base ? <g className="settle" key={base}><Base base={base} /></g> : null}
        {sauce ? (
          <g className="settle" key="sauce">
            <path className="sauce" fill={sauce} transform={base ? "translate(80 80) scale(.6)" : undefined}
              d="M76 178c6-54 58-104 118-101 48 2 74 20 101 58 26 37 37 84 10 129-24 40-70 62-120 58-44-4-78-22-98-62-13-27-15-54-11-82Z" />
            <path d="M104 164c12-36 42-60 78-62M282 262c-9 14-22 24-36 30" fill="none" stroke="#fff" opacity=".34"
              strokeWidth="8" strokeLinecap="round" transform={base ? "translate(80 80) scale(.6)" : undefined} />
          </g>
        ) : null}
        {proteins.map((k, i) => <Food key={k} kind={k} seed={0.4 + i * 2} />)}
        {solids.map((k) => <Food key={k} kind={k} seed={k.length * 1.7 + k.charCodeAt(0)} />)}
        {extras.includes("cream") ? (
          <path className="swirl" pathLength="1" d="M200 200c14-10 28 6 18 20-14 20-48 12-52-14-5-36 34-58 66-42 40 20 42 76 6 100" fill="none" stroke="#FFF9E8" strokeWidth="8" strokeLinecap="round" />
        ) : null}
        {Array.from({ length: spice }, (_, i) => {
          const a = -0.62 + i * 0.4;
          return (
            <g key={`c${i}`} transform={`translate(${C + 128 * Math.cos(a)} ${C + 128 * Math.sin(a)}) rotate(${a * 57 + 78})`}>
              <g className="drop" style={{ animationDelay: `${i * 60}ms` }}>{CHILLI}</g>
            </g>
          );
        })}
      </g>

      <g className={`lid ${lid ? "on" : ""}`}>
        <circle cx="200" cy="200" r="166" fill="#C9D0D2" />
        <circle cx="200" cy="200" r="158" fill="#E6EBEC" />
        <circle cx="200" cy="200" r="112" fill="#F3F6F6" />
        <path d="M82 158c16-44 48-70 92-78" fill="none" stroke="#fff" strokeWidth="14" strokeLinecap="round" />
        <circle cx="200" cy="205" r="27" fill="#AEB7BA" />
        <circle cx="200" cy="199" r="25" fill="var(--turmeric)" />
        <circle cx="193" cy="191" r="7" fill="#FFE08A" />
      </g>
    </svg>
  );
}

export default memo(Plate);
