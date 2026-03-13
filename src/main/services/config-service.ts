import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { app } from "electron";
import type { AppSettings } from "../../shared/types/settings";
import { WAIFU2X_MODEL_DIRS } from "../../shared/constants/waifu2x";

const defaultSettings: AppSettings = {
  defaultOutputDir: "",
  defaultEngine: "waifu2x-ncnn-vulkan",
  defaultModel: "models-cunet",
  defaultScale: 2,
  defaultNoise: -1,
  defaultOutputFormat: "same",
  defaultSuffix: "_upscaled",
  defaultTta: false,
  overwrite: false,
  keepLogs: true,
  maxConcurrentJobs: 1
};

export class ConfigService {
  private readonly settingsFilePath: string;
  private settings: AppSettings;

  constructor() {
    const configDir = path.join(app.getPath("userData"), "config");
    mkdirSync(configDir, { recursive: true });
    this.settingsFilePath = path.join(configDir, "settings.json");
    this.settings = this.load();
  }

  getSettings(): AppSettings {
    return { ...this.settings };
  }

  update(patch: Partial<AppSettings>): AppSettings {
    this.settings = this.normalize({ ...this.settings, ...patch });
    this.save();
    return this.getSettings();
  }

  private load(): AppSettings {
    if (!existsSync(this.settingsFilePath)) {
      this.save(defaultSettings);
      return { ...defaultSettings };
    }

    try {
      const raw = readFileSync(this.settingsFilePath, "utf8");
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      return this.normalize({ ...defaultSettings, ...parsed });
    } catch {
      this.save(defaultSettings);
      return { ...defaultSettings };
    }
  }

  private save(settings?: AppSettings): void {
    const next = settings ?? this.settings;
    writeFileSync(this.settingsFilePath, `${JSON.stringify(next, null, 2)}\n`, "utf8");
  }

  private normalize(input: AppSettings): AppSettings {
    const normalizedModel = WAIFU2X_MODEL_DIRS.includes(input.defaultModel)
      ? input.defaultModel
      : defaultSettings.defaultModel;
    const normalizedScale = [1, 2, 4, 8].includes(input.defaultScale) ? input.defaultScale : defaultSettings.defaultScale;
    const normalizedNoise = [-1, 0, 1, 2, 3].includes(input.defaultNoise) ? input.defaultNoise : defaultSettings.defaultNoise;
    const normalizedFormat = ["png", "jpg", "webp", "same"].includes(input.defaultOutputFormat)
      ? input.defaultOutputFormat
      : defaultSettings.defaultOutputFormat;

    return {
      ...defaultSettings,
      ...input,
      defaultOutputDir: typeof input.defaultOutputDir === "string" ? input.defaultOutputDir : defaultSettings.defaultOutputDir,
      defaultEngine: input.defaultEngine === "waifu2x-ncnn-vulkan" || input.defaultEngine === "realesrgan-ncnn-vulkan"
        ? input.defaultEngine
        : defaultSettings.defaultEngine,
      defaultModel: normalizedModel,
      defaultScale: normalizedScale,
      defaultNoise: normalizedNoise,
      defaultOutputFormat: normalizedFormat,
      defaultSuffix: typeof input.defaultSuffix === "string" ? input.defaultSuffix : defaultSettings.defaultSuffix,
      defaultTileSize: typeof input.defaultTileSize === "number" ? input.defaultTileSize : undefined,
      defaultGpuId: typeof input.defaultGpuId === "number" ? input.defaultGpuId : undefined,
      defaultTta: Boolean(input.defaultTta),
      overwrite: Boolean(input.overwrite),
      keepLogs: Boolean(input.keepLogs),
      maxConcurrentJobs: typeof input.maxConcurrentJobs === "number" && input.maxConcurrentJobs > 0
        ? Math.floor(input.maxConcurrentJobs)
        : defaultSettings.maxConcurrentJobs
    };
  }
}
