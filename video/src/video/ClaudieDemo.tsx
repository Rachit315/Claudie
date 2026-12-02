import { AbsoluteFill, Audio, interpolate, Sequence, staticFile } from "remotion";
import { C } from "./theme";
import { Sfx } from "./parts";
import { Intro } from "./scenes/Intro";
import { Hook } from "./scenes/Hook";
import { Phones } from "./scenes/Phones";
import { Wall } from "./scenes/Wall";
import { Dev } from "./scenes/Dev";
import { Outro } from "./scenes/Outro";

/**
 * Claudie — product demo (39.8 s @ 30 fps).
 *
 *   0.0  Introducing → Claudie logo reveal
 *   4.0  "Want to flex your Claude Pro everywhere?"
 *   9.3  Phones: chats flexing Claude Pro with the stickers (ting!)
 *  21.1  300 stickers — click to copy
 *  25.2  For developers: copy `npm i claudie-stickers` → terminal
 *  34.8  Mascot outro
 *
 * Scenes overlap by a few frames and cross-fade.
 */
export const TIMELINE = {
  intro: { from: 0, dur: 130 },
  hook: { from: 120, dur: 166 },
  phones: { from: 280, dur: 360 },
  wall: { from: 632, dur: 130 },
  dev: { from: 755, dur: 300 },
  outro: { from: 1045, dur: 150 },
};
export const DURATION = TIMELINE.outro.from + TIMELINE.outro.dur; // 1195 frames ≈ 39.8 s

export function ClaudieDemo() {
  const T = TIMELINE;
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Sequence from={T.intro.from} durationInFrames={T.intro.dur}>
        <Intro />
      </Sequence>
      <Sequence from={T.hook.from} durationInFrames={T.hook.dur}>
        <Hook />
      </Sequence>
      <Sequence from={T.phones.from} durationInFrames={T.phones.dur}>
        <Phones />
      </Sequence>
      <Sequence from={T.wall.from} durationInFrames={T.wall.dur}>
        <Wall />
      </Sequence>
      <Sequence from={T.dev.from} durationInFrames={T.dev.dur}>
        <Dev />
      </Sequence>
      <Sequence from={T.outro.from} durationInFrames={T.outro.dur}>
        <Outro />
      </Sequence>

      {/* music bed: sits under the effects, dips while the chats are pinging, fades at the end */}
      <Audio
        src={staticFile("sfx/music.wav")}
        volume={(f) =>
          interpolate(
            f,
            [0, 270, 300, 600, 640, DURATION - 30, DURATION],
            [0.42, 0.42, 0.26, 0.26, 0.42, 0.42, 0],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          )
        }
      />
      <Sfx at={T.phones.from - 34} src="riser" volume={0.4} />
    </AbsoluteFill>
  );
}
