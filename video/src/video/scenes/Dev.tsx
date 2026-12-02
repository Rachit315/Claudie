import { AbsoluteFill, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { TerminalSimulator } from "@/components/snap-cn/terminal-simulator";
import { C, DISPLAY, MONO, easeIn, easeInOut } from "../theme";
import { clamp, Cursor, Sfx, Words } from "../parts";
import { Glow } from "./Intro";

/**
 * 25.5 – 34 s · For developers.
 *   0–86    the install command as a pill; a cursor copies it ("Copied")
*   74–300  snapcn's terminal flythrough: headline → command panel types
 *           `npm i claudie-stickers` → terminal output with the usage code
 */
const CMD = "npm i claudie-stickers";

export function Dev() {
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Sequence durationInFrames={92}>
        <CopyCommand />
      </Sequence>
      <Sequence from={74} durationInFrames={226}>
        <Terminal />
      </Sequence>
    </AbsoluteFill>
  );
}

function CopyCommand() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pill = spring({ frame: f - 10, fps, config: { damping: 16, stiffness: 150 } });
  const copied = f >= 50;
  const check = spring({ frame: f - 50, fps, config: { damping: 12, stiffness: 240 } });
  const pressed = f >= 48 && f < 53;
  // the pill sits at the centre; its copy button is at its right end
  const btn = { x: 960 + 330, y: 560 };
  const cx = interpolate(f, [18, 44], [1560, btn.x - 6], { ...clamp, easing: easeInOut });
  const cy = interpolate(f, [18, 44], [900, btn.y - 4], { ...clamp, easing: easeInOut });
  // exit: punch in towards the pill, into the terminal
  const out = interpolate(f, [76, 92], [0, 1], { ...clamp, easing: easeIn });

  return (
    <AbsoluteFill style={{ opacity: 1 - out, transform: `scale(${1 + out * 0.5})` }}>
      <Glow />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: DISPLAY, color: C.ink, fontSize: 84, fontWeight: 500, letterSpacing: "-0.02em", marginBottom: 54, marginTop: -60 }}>
          <Words
            text="Developer? It's one line."
            start={2}
            stagger={3}
            render={(w) => (w === "Developer?" ? <span style={{ color: C.accentInk }}>{w}</span> : w)}
          />
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 22,
            height: 104,
            padding: "0 16px 0 40px",
            borderRadius: 999,
            border: `1.5px solid ${C.frame}`,
            background: "rgba(255,255,255,0.04)",
            fontFamily: MONO,
            fontSize: 40,
            color: C.ink,
            opacity: pill,
            transform: `translateY(${(1 - pill) * 30}px)`,
            boxShadow: copied ? `0 0 0 ${6 * check}px rgba(238,135,88,${0.18 * (1 - interpolate(f, [50, 80], [0, 1], clamp))})` : undefined,
          }}
        >
          <span style={{ color: C.faint }}>$</span>
          <span>{CMD}</span>
          <span
            style={{
              position: "relative",
              width: 72,
              height: 72,
              borderRadius: "50%",
              display: "grid",
              placeItems: "center",
              background: copied ? "rgba(238,135,88,0.14)" : "rgba(255,255,255,0.06)",
              transform: `scale(${pressed ? 0.9 : 1})`,
            }}
          >
            <svg width="32" height="32" viewBox="0 0 16 16" style={{ position: "absolute", opacity: copied ? 0 : 1 }}>
              <rect x="5.25" y="5.25" width="8" height="8" rx="2" stroke={C.ink} strokeWidth="1.4" fill="none" />
              <path d="M10.75 5.25V4.5a2 2 0 00-2-2H4.5a2 2 0 00-2 2v4.25a2 2 0 002 2h.75" stroke={C.ink} strokeWidth="1.4" fill="none" />
            </svg>
            <svg width="34" height="34" viewBox="0 0 16 16" style={{ position: "absolute", opacity: copied ? 1 : 0, transform: `scale(${copied ? check : 0.6})` }}>
              <path d="M3.5 8.5l3 3 6-7" stroke={C.accent} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
        <div style={{ marginTop: 30, height: 40, fontFamily: DISPLAY, fontSize: 30, color: C.accentInk, opacity: copied ? check : 0, transform: `translateY(${(1 - check) * 10}px)` }}>
          Copied. Paste it in your terminal.
        </div>
      </AbsoluteFill>
      <Cursor x={cx} y={cy} pressed={pressed} opacity={interpolate(f, [16, 24], [0, 1], clamp)} />
      <Sfx at={48} src="click" volume={0.75} />
      <Sfx at={76} src="whoosh" volume={0.45} />
    </AbsoluteFill>
  );
}

function Terminal() {
  const f = useCurrentFrame();
  const enter = interpolate(f, [0, 8], [0, 1], clamp);
  const exit = interpolate(f, [212, 226], [1, 0], clamp);
  // key ticks while the command panel types (frames 74–~96) and while the terminal lines type
  const ticks: number[] = [];
  for (let t = 75; t < 98; t += 3) ticks.push(t);
  for (let t = 152; t < 200; t += 3) ticks.push(t);
  return (
    <AbsoluteFill style={{ opacity: enter * exit }}>
      <TerminalSimulator
        mode="dark"
        theme={{ background: "#141312", card: "#1f1d1b", border: "rgba(255,255,255,0.12)", foreground: "#f3efe9", mutedForeground: "#a39e96", primary: "#ee8758", accent: "#ee8758" }}
        fontFamily="Inter"
        intro="drop them into *any React app.*"
        command={{ managers: ["npm", "pnpm", "yarn", "bun"], text: CMD }}
        lines={[
          { text: "added 1 package in 1.2s", type: "success", delay: 0 },
          { text: "<CodingCoffeeSticker peel />", type: "command", delay: 8 },
          { text: "✓ 300 stickers ready", type: "success", delay: 10 },
        ]}
        charsPerFrame={4}
        chunkSize={4}
        zoom={{ enabled: true, scale: 0.95 }}
      />
      {ticks.map((t, i) => (
        <Sfx key={t} at={t} src={`key${(i % 3) + 1}`} volume={0.32} />
      ))}
      <Sfx at={38} src="whoosh" volume={0.35} />
      <Sfx at={138} src="whoosh" volume={0.3} />
    </AbsoluteFill>
  );
}
