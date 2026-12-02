import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, DISPLAY, easeOut } from "../theme";
import { clamp, FrameLines, Mascot, Sfx, Sticker, Words } from "../parts";

/**
 * 0 – 4.3 s · "Introducing" → the Claudie mark pops in, hops, and the
 * wordmark lands beside it. The site's frame lines draw in and a sticker is
 * pinned on each intersection, exactly like the landing page.
 */
const INSET = 120;
const CORNERS = ["coding-coffee", "rocket", "party", "magic"];

export function Intro() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  // "Introducing" sits centred, then lifts to make room for the logo
  const lift = interpolate(f, [34, 52], [0, -118], { ...clamp, easing: easeOut });
  const pop = spring({ frame: f - 40, fps, config: { damping: 11, stiffness: 170, mass: 0.7 } });
  const word = spring({ frame: f - 52, fps, config: { damping: 18, stiffness: 140 } });
  const exit = interpolate(f, [116, 130], [1, 0], clamp);
  const exitScale = interpolate(f, [116, 130], [1, 1.06], clamp);

  return (
    <AbsoluteFill style={{ background: C.bg, opacity: exit, transform: `scale(${exitScale})` }}>
      <Glow />
      <FrameLines inset={INSET} start={2} dur={26} />

      {CORNERS.map((id, q) => {
        const s = spring({ frame: f - 58 - q * 5, fps, config: { damping: 12, stiffness: 190 } });
        return (
          <div
            key={id}
            style={{
              position: "absolute",
              left: q % 2 ? undefined : INSET - 50,
              right: q % 2 ? INSET - 50 : undefined,
              top: q < 2 ? INSET - 50 : undefined,
              bottom: q < 2 ? undefined : INSET - 50,
              transform: `scale(${s}) rotate(${(1 - s) * (q % 2 ? 30 : -30)}deg)`,
            }}
          >
            <Sticker id={id} size={100} />
          </div>
        );
      })}

      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ transform: `translateY(${lift}px)`, fontFamily: DISPLAY, fontSize: 44, letterSpacing: "0.32em", textTransform: "uppercase", color: C.muted }}>
          <Words text="Introducing" start={8} dur={18} />
        </div>
      </AbsoluteFill>

      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingTop: 70 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
          <div style={{ transform: `scale(${pop})`, transformOrigin: "50% 80%" }}>
            <Mascot width={230} hops={[76]} />
          </div>
          <div
            style={{
              fontFamily: DISPLAY,
              fontWeight: 600,
              fontSize: 150,
              lineHeight: 1,
              letterSpacing: "-0.02em",
              color: C.accent,
              opacity: word,
              transform: `translateX(${(1 - word) * -40}px)`,
              filter: `blur(${(1 - word) * 8}px)`,
              clipPath: `inset(-20% ${(1 - word) * 100}% -20% 0)`,
            }}
          >
            Claudie
          </div>
        </div>
      </AbsoluteFill>

      <Sfx at={2} src="whoosh" volume={0.5} />
      <Sfx at={40} src="pop" volume={0.8} />
      <Sfx at={58} src="pop" volume={0.35} />
      <Sfx at={68} src="pop" volume={0.3} />
      <Sfx at={76} src="boing" volume={0.6} />
    </AbsoluteFill>
  );
}

/** a warm, slow-breathing glow behind the centre */
export function Glow({ color = "rgba(238,135,88,0.16)", size = 1100 }: { color?: string; size?: number }) {
  const f = useCurrentFrame();
  const s = 1 + Math.sin(f / 40) * 0.04;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
      <div style={{ width: size, height: size, borderRadius: "50%", background: `radial-gradient(closest-side, ${color}, transparent)`, transform: `scale(${s})` }} />
    </AbsoluteFill>
  );
}
