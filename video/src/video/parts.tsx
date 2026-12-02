import type { CSSProperties, ReactNode } from "react";
import { Audio, Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { C, easeIn, easeOut } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ------------------------------------------------------------------ sound */
export function Sfx({ at, src, volume = 1 }: { at: number; src: string; volume?: number }) {
  return (
    <Sequence from={Math.round(at)} durationInFrames={90} layout="none">
      <Audio src={staticFile(`sfx/${src}.wav`)} volume={volume} />
    </Sequence>
  );
}

/* ---------------------------------------------------------------- sticker */
export function Sticker({ id, size, style }: { id: string; size: number; style?: CSSProperties }) {
  return (
    <Img
      src={staticFile(`stickers/${id}.svg`)}
      style={{ width: size, height: size, display: "block", filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.35))", ...style }}
    />
  );
}

/* ----------------------------------------------------------- frame lines
 * The site hero's thin frame: two verticals and two horizontals, drawn in
 * from the centre of each line.
 */
export function FrameLines({ inset, start = 0, dur = 22 }: { inset: number; start?: number; dur?: number }) {
  const f = useCurrentFrame();
  const p = interpolate(f, [start, start + dur], [0, 1], { ...clamp, easing: easeOut });
  const line: CSSProperties = { position: "absolute", background: C.frame };
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <div style={{ ...line, top: 0, bottom: 0, left: inset, width: 1.5, transform: `scaleY(${p})` }} />
      <div style={{ ...line, top: 0, bottom: 0, right: inset, width: 1.5, transform: `scaleY(${p})` }} />
      <div style={{ ...line, left: 0, right: 0, top: inset, height: 1.5, transform: `scaleX(${p})` }} />
      <div style={{ ...line, left: 0, right: 0, bottom: inset, height: 1.5, transform: `scaleX(${p})` }} />
    </div>
  );
}

/* ------------------------------------------------------------- the mascot
 * The Claudie mark (exact Figma paths), with a frame-driven hop:
 * anticipation squash → take-off stretch (arms fling up) → apex blink →
 * touchdown squash → settle. `hops` lists the frames each hop starts on.
 */
const HOP = 19; // frames (≈ the site's 640 ms)

function key(t: number, stops: [number, number][], ease = easeOut) {
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, v0] = stops[i];
    const [t1, v1] = stops[i + 1];
    if (t <= t1) return interpolate(t, [t0, t1], [v0, v1], { ...clamp, easing: ease });
  }
  return stops[stops.length - 1][1];
}

export function hopPose(frame: number, hops: number[]) {
  const start = [...hops].reverse().find((h) => frame >= h && frame < h + HOP);
  if (start === undefined) return { y: 0, sx: 1, sy: 1, arm: 0, legs: 0, blink: 1 };
  const t = (frame - start) / HOP;
  const y = key(t, [[0, 0], [0.17, 1], [0.34, -15], [0.4, -17], [0.52, 0], [1, 0]]);
  const sx = key(t, [[0, 1], [0.17, 1.12], [0.34, 0.92], [0.4, 1], [0.52, 1.14], [0.72, 0.97], [1, 1]]);
  const sy = key(t, [[0, 1], [0.17, 0.84], [0.34, 1.1], [0.4, 1], [0.52, 0.82], [0.72, 1.04], [1, 1]]);
  const arm = key(t, [[0, 0], [0.17, 14], [0.34, -48], [0.42, -22], [0.48, -40], [0.62, 6], [1, 0]]);
  const legs = key(t, [[0, 0], [0.2, 0], [0.36, -13], [0.5, 0], [1, 0]], easeIn);
  const blink = key(t, [[0, 1], [0.3, 1], [0.38, 0.12], [0.48, 1], [1, 1]]);
  return { y, sx, sy, arm, legs, blink };
}

export function Mascot({ width, hops = [], wave = 0 }: { width: number; hops?: number[]; wave?: number }) {
  const f = useCurrentFrame();
  const p = hopPose(f, hops);
  // optional idle wave on the right arm (0..1 strength)
  const idle = wave ? Math.sin(f / 4.5) * 18 * wave - 16 * wave : 0;
  const box = { transformBox: "fill-box", transformOrigin: "50% 100%" } as const;
  return (
    <svg width={width} height={(width * 67) / 108} viewBox="10 37 108 67" fill="none" style={{ overflow: "visible" }}>
      <defs>
        <filter id="cl-inner" x="24" y="38" width="82" height="56" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feFlood floodOpacity="0" result="b" />
          <feBlend mode="normal" in="SourceGraphic" in2="b" result="shape" />
          <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="a" />
          <feOffset dx="2" dy="4" />
          <feGaussianBlur stdDeviation="2" />
          <feComposite in2="a" operator="arithmetic" k2="-1" k3="1" />
          <feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.25 0" />
          <feBlend mode="normal" in2="shape" />
        </filter>
      </defs>
      <g style={{ transform: `translateY(${p.legs}px)` }}>
        <path d="M46 83H56V98C56 100.761 53.7614 103 51 103V103C48.2386 103 46 100.761 46 98V83Z" fill="white" />
        <path d="M72 83H82V98C82 100.761 79.7614 103 77 103V103C74.2386 103 72 100.761 72 98V83Z" fill="white" />
      </g>
      <g style={{ ...box, transform: `translateY(${p.y}px) scale(${p.sx}, ${p.sy})` }}>
        <path
          style={{ transformBox: "fill-box", transformOrigin: "100% 0%", transform: `rotate(${-p.arm}deg)` }}
          d="M25.0391 59.842L31.5997 67.3891L18.0149 79.1982C17.1813 79.9228 15.918 79.8345 15.1933 79.0009L11.257 74.4726C10.5323 73.639 10.6207 72.3757 11.4543 71.6511L25.0391 59.842Z"
          fill="white"
        />
        <path
          style={{ transformBox: "fill-box", transformOrigin: "0% 0%", transform: `rotate(${p.arm + idle}deg)` }}
          d="M102.562 59.842L96.0019 67.3891L109.587 79.1982C110.42 79.9228 111.684 79.8345 112.408 79.0009L116.345 74.4726C117.069 73.639 116.981 72.3757 116.147 71.6511L102.562 59.842Z"
          fill="white"
        />
        <g filter="url(#cl-inner)">
          <rect x="24" y="38" width="80" height="52" rx="8" fill="#D87656" />
          <rect x="25" y="39" width="78" height="50" rx="7" stroke="#C8603C" strokeWidth="2" />
          <g style={{ transformBox: "fill-box", transformOrigin: "50% 50%", transform: `scaleY(${p.blink})` }}>
            <rect x="48" y="57" width="10" height="14" rx="2" fill="white" />
            <rect x="70" y="57" width="10" height="14" rx="2" fill="white" />
          </g>
        </g>
      </g>
    </svg>
  );
}

/* ----------------------------------------------------------------- cursor */
export function Cursor({ x, y, pressed = false, opacity = 1 }: { x: number; y: number; pressed?: boolean; opacity?: number }) {
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity, transform: `scale(${pressed ? 0.86 : 1})`, transformOrigin: "4px 4px", zIndex: 50 }}>
      <svg width="34" height="40" viewBox="0 0 17 20" style={{ filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.45))" }}>
        <path d="M1.5 1.5v14.2l3.6-3.4 2.6 6 2.6-1.1-2.6-5.9h5.1z" fill="#fff" stroke="#111" strokeWidth="1.1" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

/* --------------------------------------------------------- word-by-word in
 * Each word rises from a soft blur: opacity, translateY and blur on a strong
 * ease-out, staggered.
 */
export function Words({
  text,
  start,
  stagger = 3,
  dur = 16,
  style,
  render,
}: {
  text: string;
  start: number;
  stagger?: number;
  dur?: number;
  style?: CSSProperties;
  render?: (word: string, i: number) => ReactNode;
}) {
  const f = useCurrentFrame();
  const words = text.split(" ");
  return (
    <span style={{ display: "inline-flex", flexWrap: "wrap", justifyContent: "center", columnGap: "0.26em", ...style }}>
      {words.map((w, i) => {
        const p = interpolate(f, [start + i * stagger, start + i * stagger + dur], [0, 1], { ...clamp, easing: easeOut });
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: p,
              transform: `translateY(${(1 - p) * 0.35}em)`,
              filter: `blur(${(1 - p) * 10}px)`,
            }}
          >
            {render ? render(w, i) : w}
          </span>
        );
      })}
    </span>
  );
}

export { clamp };
