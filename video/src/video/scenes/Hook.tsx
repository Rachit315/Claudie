import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, DISPLAY, easeOut } from "../theme";
import { clamp, Sfx, Sticker, Words } from "../parts";
import { Glow } from "./Intro";

/**
 * 4 – 9.5 s · "Want to flex your  ✺ Claude Pro  everywhere?"
 * The Claude symbol spins in, "Pro" lands as a badge, and stickers drift in
 * from the edges once "everywhere" appears.
 */
const DRIFT = [
  { id: "trophy", x: 250, y: 210, r: -12, at: 74 },
  { id: "vibing", x: 1600, y: 190, r: 10, at: 78 },
  { id: "dj", x: 170, y: 760, r: 8, at: 82 },
  { id: "in-love", x: 1660, y: 780, r: -9, at: 86 },
  { id: "fireworks", x: 520, y: 900, r: 6, at: 90 },
  { id: "thumbs-up", x: 1300, y: 920, r: -6, at: 94 },
];

export function Hook() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logo = spring({ frame: f - 26, fps, config: { damping: 13, stiffness: 120 } });
  const badge = spring({ frame: f - 44, fps, config: { damping: 10, stiffness: 200 } });
  const enter = interpolate(f, [0, 12], [0, 1], clamp);
  const exit = interpolate(f, [150, 166], [1, 0], clamp);
  const push = interpolate(f, [0, 166], [1, 1.05], clamp);

  return (
    <AbsoluteFill style={{ background: C.bg, opacity: enter * exit }}>
      <Glow color="rgba(217,119,87,0.20)" />

      {DRIFT.map((d, i) => {
        const s = spring({ frame: f - d.at, fps, config: { damping: 14, stiffness: 120 } });
        const bob = Math.sin((f + i * 20) / 18) * 8;
        return (
          <div key={d.id} style={{ position: "absolute", left: d.x, top: d.y, opacity: s * 0.9, transform: `translateY(${bob + (1 - s) * 60}px) rotate(${d.r}deg) scale(${0.6 + 0.4 * s})` }}>
            <Sticker id={d.id} size={150} />
          </div>
        );
      })}

      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: `scale(${push})` }}>
        <div style={{ fontFamily: DISPLAY, color: C.ink, textAlign: "center", lineHeight: 1.08, letterSpacing: "-0.02em" }}>
          <div style={{ fontSize: 96, fontWeight: 400 }}>
            <Words text="Want to flex your" start={4} stagger={4} />
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 30, marginTop: 18, fontSize: 132, fontWeight: 600 }}>
            <Img
              src={staticFile("claude.svg")}
              style={{
                width: 128,
                height: 128,
                transform: `rotate(${(1 - logo) * -220}deg) scale(${logo})`,
                filter: `drop-shadow(0 0 ${40 * logo}px rgba(217,119,87,0.45))`,
              }}
            />
            <span style={{ opacity: logo, transform: `translateX(${(1 - logo) * 30}px)`, color: C.ink }}>Claude</span>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "6px 34px 14px",
                borderRadius: 999,
                background: `linear-gradient(180deg, ${C.accent}, ${C.claude})`,
                color: "#1a0f0a",
                transform: `scale(${badge}) rotate(${(1 - badge) * -14}deg)`,
                boxShadow: `0 18px 50px -12px rgba(238,135,88,${0.6 * badge})`,
              }}
            >
              Pro
            </span>
          </div>

          <div style={{ fontSize: 96, fontWeight: 400, marginTop: 18, color: C.ink }}>
            <Words
              text="everywhere?"
              start={66}
              render={(w) => (
                <span style={{ background: `linear-gradient(90deg, ${C.accentInk}, ${C.ink} 70%)`, WebkitBackgroundClip: "text", color: "transparent", fontStyle: "italic" }}>{w}</span>
              )}
            />
          </div>
        </div>
      </AbsoluteFill>

      <Sfx at={2} src="whoosh" volume={0.35} />
      <Sfx at={28} src="whoosh" volume={0.45} />
      <Sfx at={44} src="pop" volume={0.75} />
      <Sfx at={74} src="pop" volume={0.25} />
      <Sfx at={86} src="pop" volume={0.2} />
    </AbsoluteFill>
  );
}

export { easeOut };
