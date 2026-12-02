import { Composition } from "remotion";
import { ClaudieDemo, DURATION } from "./video/ClaudieDemo";
import { FPS } from "./video/theme";

// Authored at 1920x1080; rendered with --scale=2 for a native 3840x2160 (4K) master.
export const RemotionRoot = () => (
  <Composition id="ClaudieDemo" component={ClaudieDemo} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} />
);
