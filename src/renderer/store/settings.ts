import { create } from "zustand";
import type { EngineId } from "@shared/types/engine";
import type { AppSettings } from "@shared/types/settings";
import type { Waifu2xModelDir } from "@shared/constants/waifu2x";

interface SettingsState {
  engineId: EngineId;
  model: Waifu2xModelDir;
  scale: 1 | 2 | 4 | 8;
  noise: -1 | 0 | 1 | 2 | 3;
  outputDir: string;
  outputFormat: "png" | "jpg" | "webp" | "same";
  suffix: string;
  tileSize?: number;
  gpuId?: number;
  tta: boolean;
  hydrated: boolean;
  setEngineId: (engineId: EngineId) => void;
  setModel: (model: Waifu2xModelDir) => void;
  setScale: (scale: 1 | 2 | 4 | 8) => void;
  setNoise: (noise: -1 | 0 | 1 | 2 | 3) => void;
  setOutputDir: (outputDir: string) => void;
  setOutputFormat: (format: "png" | "jpg" | "webp" | "same") => void;
  setSuffix: (suffix: string) => void;
  setTileSize: (tileSize: number | undefined) => void;
  setGpuId: (gpuId: number | undefined) => void;
  setTta: (tta: boolean) => void;
  hydrateFromConfig: (settings: AppSettings) => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  engineId: "waifu2x-ncnn-vulkan",
  model: "models-cunet",
  scale: 2,
  noise: -1,
  outputDir: "",
  outputFormat: "same",
  suffix: "_upscaled",
  tileSize: undefined,
  gpuId: undefined,
  tta: false,
  hydrated: false,
  setEngineId: (engineId) => set({ engineId }),
  setModel: (model) => set({ model }),
  setScale: (scale) => set({ scale }),
  setNoise: (noise) => set({ noise }),
  setOutputDir: (outputDir) => set({ outputDir }),
  setOutputFormat: (outputFormat) => set({ outputFormat }),
  setSuffix: (suffix) => set({ suffix }),
  setTileSize: (tileSize) => set({ tileSize }),
  setGpuId: (gpuId) => set({ gpuId }),
  setTta: (tta) => set({ tta }),
  hydrateFromConfig: (settings) =>
    set({
      engineId: settings.defaultEngine,
      model: settings.defaultModel,
      scale: settings.defaultScale,
      noise: settings.defaultNoise,
      outputDir: settings.defaultOutputDir,
      outputFormat: settings.defaultOutputFormat,
      suffix: settings.defaultSuffix,
      tileSize: settings.defaultTileSize,
      gpuId: settings.defaultGpuId,
      tta: settings.defaultTta,
      hydrated: true
    })
}));
