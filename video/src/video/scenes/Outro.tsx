import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, DISPLAY, MONO, easeOut } from "../theme";
import { clamp, FrameLines, Mascot, Sfx, Words } from "../parts";
import { Glow } from "./Intro";

/**
 * 34 – 39 s · The Claudie mascot lands, hops twice (stickers burst out on the
 * first hop), waves, and the wordmark + tagline settle under it.
 */
const BURST = ["rocket", "party", "trophy", "magic", "coding-coffee", "in-love", "vibing", "fireworks"];

export function Outro() {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const drop = spring({ frame: f - 6, fps, config: { damping: 12, stiffness: 140, mass: 0.9 } });
  const word = spring({ frame: f - 40, fps, config: { damping: 18, stiffness: 130 } });
  const fadeOut = interpolate(f, [130, 150], [1, 0], clamp);
  const enter = interpolate(f, [0, 10], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ background: C.bg, opacity: enter * fadeOut }}>
      <Glow color="rgba(238,135,88,0.22)" size={1200} />
      <FrameLines inset={120} start={0} dur={20} />

      {/* sticker burst, launched by the first hop */}
      {BURST.map((id, i) => {
        // fan out over the top half only, so nothing lands on the wordmark below
        const a = -Math.PI + ((i + 0.5) / BURST.length) * Math.PI;
        const p = spring({ frame: f - 30 - (i % 3), fps, config: { damping: 15, stiffness: 70 } });
        const x = Math.cos(a) * 640 * p;
        const y = Math.sin(a) * (i % 2 ? 300 : 250) * p;
        return (
          <div key={id} style={{ position: "absolute", left: 960 - 65, top: 430 - 65, opacity: Math.min(1, p * 2) * 0.95, transform: `translate(${x}px, ${y}px) rotate(${(i % 2 ? 1 : -1) * 14 * p}deg) scale(${0.3 + 0.7 * p})` }}>
            <Img src={staticFile(`stickers/${id}.svg`)} style={{ width: 130, height: 130, filter: "drop-shadow(0 8px 14px rgba(0,0,0,0.45))" }} />
          </div>
        );
      })}

      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ transform: `translateY(${(1 - drop) * -420 - 60}px) scale(${0.7 + 0.3 * drop})`, transformOrigin: "50% 100%" }}>
          <Mascot width={420} hops={[30, 58]} wave={interpolate(f, [84, 96], [0, 1], clamp)} />
        </div>
        <div style={{ marginTop: 10, textAlign: "center", opacity: word, transform: `translateY(${(1 - word) * 30}px)`, filter: `blur(${(1 - word) * 6}px)` }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: 130, color: C.accent, letterSpacing: "-0.02em", lineHeight: 1 }}>Claudie</div>
        </div>
        <div style={{ fontFamily: DISPLAY, fontSize: 46, color: C.ink, marginTop: 18 }}>
          <Words text="Flex your Claude, everywhere." start={56} stagger={3} />
        </div>
        <div style={{ marginTop: 28, fontFamily: MONO, fontSize: 26, color: C.muted, opacity: interpolate(f, [74, 90], [0, 1], { ...clamp, easing: easeOut }) }}>
          free sticker pack · npm i claudie-stickers
        </div>
      </AbsoluteFill>

      <Sfx at={6} src="whoosh" volume={0.35} />
      <Sfx at={16} src="pop" volume={0.7} />
      <Sfx at={30} src="boing" volume={0.6} />
      <Sfx at={34} src="chime" volume={0.55} />
      <Sfx at={58} src="boing" volume={0.45} />
    </AbsoluteFill>
  );
}
