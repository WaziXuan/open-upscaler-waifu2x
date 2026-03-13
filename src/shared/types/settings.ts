import type { EngineId } from "./engine";
import type { Waifu2xModelDir } from "../constants/waifu2x";

export interface AppSettings {
  defaultOutputDir: string;
  defaultEngine: EngineId;
  defaultModel: Waifu2xModelDir;
  defaultScale: 1 | 2 | 4 | 8;
  defaultNoise: -1 | 0 | 1 | 2 | 3;
  defaultOutputFormat: "png" | "jpg" | "webp" | "same";
  defaultSuffix: string;
  defaultTileSize?: number;
  defaultGpuId?: number;
  defaultTta: boolean;
  overwrite: boolean;
  keepLogs: boolean;
  maxConcurrentJobs: number;
}
