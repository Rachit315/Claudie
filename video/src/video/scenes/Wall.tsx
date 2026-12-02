import { AbsoluteFill, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Img } from "remotion";
import { C, DISPLAY, UI, easeInOut, easeOut } from "../theme";
import { clamp, Cursor, Sfx, Words } from "../parts";
import stickers from "../../../public/stickers.json";

/**
 * 21.5 – 25.5 s · A wall of the 300 stickers drifting in columns (the site's
 * line grid). A cursor clicks one: it pops, and a "Copied" pill confirms.
 */
const COLS = 8;
const CELL = 240;
const ids: string[] = (stickers as { id: string }[]).map((s) => s.id);

export function Wall() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = interpolate(f, [0, 14], [0, 1], clamp);
  const exit = interpolate(f, [116, 130], [1, 0], clamp);

  // the clicked cell: column 5, the row passing through the frame centre-right
  const target = { x: 1560, y: 790 };
  const cx = interpolate(f, [30, 56], [1250, target.x], { ...clamp, easing: easeInOut });
  const cy = interpolate(f, [30, 56], [1040, target.y], { ...clamp, easing: easeInOut });
  const pressed = f >= 58 && f < 63;
  const popped = spring({ frame: f - 60, fps, config: { damping: 9, stiffness: 220 } });
  const toast = spring({ frame: f - 62, fps, config: { damping: 15, stiffness: 180 } });
  const toastOut = interpolate(f, [104, 114], [1, 0], clamp);

  return (
    <AbsoluteFill style={{ background: C.bg, opacity: enter * exit, overflow: "hidden" }}>
      {/* drifting columns */}
      <AbsoluteFill style={{ transform: "rotate(-8deg) scale(1.18)" }}>
        {Array.from({ length: COLS }, (_, c) => {
          const speed = c % 2 ? 1.4 : -1.1;
          const offset = (f * speed + c * 97) % CELL;
          return (
            <div key={c} style={{ position: "absolute", left: c * CELL - 20, top: -CELL * 2 + offset, width: CELL }}>
              {Array.from({ length: 9 }, (_, r) => {
                const id = ids[(c * 37 + r * 11) % ids.length];
                return (
                  <div key={r} style={{ width: CELL, height: CELL, display: "grid", placeItems: "center", borderRight: `1px solid ${C.line}`, borderBottom: `1px solid ${C.line}` }}>
                    <Img src={staticFile(`stickers/${id}.svg`)} style={{ width: 170, height: 170 }} />
                  </div>
                );
              })}
            </div>
          );
        })}
      </AbsoluteFill>

      {/* scrim so the headline reads */}
      <AbsoluteFill style={{ background: "radial-gradient(60% 55% at 50% 50%, rgba(20,19,18,0.92), rgba(20,19,18,0.55) 70%, rgba(20,19,18,0.25))" }} />

      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", fontFamily: DISPLAY, color: C.ink, textAlign: "center" }}>
        <div style={{ fontSize: 120, fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1 }}>
          <Words text="300 stickers." start={6} stagger={4} />
        </div>
        <div style={{ fontSize: 46, fontWeight: 400, color: C.muted, marginTop: 22 }}>
          <Words text="Click to copy. Paste anywhere." start={18} stagger={3} />
        </div>
      </AbsoluteFill>

      {/* the clicked sticker pops off the wall */}
      <div
        style={{
          position: "absolute",
          left: target.x - 95,
          top: target.y - 95,
          width: 190,
          height: 190,
          opacity: f >= 60 ? 1 : 0,
          transform: `scale(${1 + popped * 0.25}) rotate(${popped * -6}deg)`,
          filter: "drop-shadow(0 20px 30px rgba(0,0,0,0.5))",
        }}
      >
        <Img src={staticFile("stickers/party.svg")} style={{ width: 190, height: 190 }} />
      </div>

      {/* toast */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          bottom: 90,
          transform: `translateX(-50%) translateY(${(1 - toast) * 40}px) scale(${0.9 + toast * 0.1})`,
          opacity: toast * toastOut,
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "14px 26px 14px 14px",
          borderRadius: 999,
          background: C.ink,
          color: C.bg,
          fontFamily: UI,
          fontWeight: 600,
          fontSize: 28,
          boxShadow: "0 24px 60px -10px rgba(0,0,0,0.6)",
        }}
      >
        <Img src={staticFile("stickers/party.svg")} style={{ width: 48, height: 48 }} />
        Copied
        <svg width="26" height="26" viewBox="0 0 16 16">
          <path d="M3.5 8.5l3 3 6-7" stroke={C.accent} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      <Cursor x={cx} y={cy} pressed={pressed} opacity={interpolate(f, [28, 36, 100, 110], [0, 1, 1, 0], clamp)} />

      <Sfx at={2} src="whoosh" volume={0.35} />
      <Sfx at={58} src="click" volume={0.7} />
      <Sfx at={60} src="pop" volume={0.6} />
    </AbsoluteFill>
  );
}

export { easeOut };
