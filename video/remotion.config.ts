import path from "node:path";
import { Config } from "@remotion/cli/config";

// snapcn components import from "@/…"; Remotion's bundler doesn't read tsconfig paths.
Config.overrideWebpackConfig((config) => ({
  ...config,
  resolve: {
    ...config.resolve,
    alias: { ...(config.resolve?.alias ?? {}), "@": path.join(process.cwd(), "src") },
  },
}));
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(95);
