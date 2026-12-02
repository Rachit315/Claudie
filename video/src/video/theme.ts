import { loadFont as loadExo2 } from "@remotion/google-fonts/Exo2";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";
import { Easing } from "remotion";

// The site's palette: warm near-black, cream ink, Claude's clay orange.
export const C = {
  bg: "#141312",
  bgElev: "#1f1d1b",
  surface: "#232120",
  line: "rgba(255,255,255,0.10)",
  frame: "rgba(255,255,255,0.16)",
  ink: "#f3efe9",
  muted: "#a39e96",
  faint: "#7b766f",
  accent: "#ee8758",
  accentInk: "#f4a37d",
  claude: "#d97757",
} as const;

export const DISPLAY = loadExo2("normal", { weights: ["400", "500", "600", "700"], subsets: ["latin"] }).fontFamily;
export const UI = loadInter("normal", { weights: ["400", "500", "600", "700"], subsets: ["latin"] }).fontFamily;
export const MONO = loadMono("normal", { weights: ["500", "700"], subsets: ["latin"] }).fontFamily;

// Emil-style curves: a strong ease-out for entrances, a gentle in-out for moves.
export const easeOut = Easing.bezier(0.23, 1, 0.32, 1);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);
export const easeIn = Easing.bezier(0.55, 0, 1, 0.45);

export const FPS = 30;
