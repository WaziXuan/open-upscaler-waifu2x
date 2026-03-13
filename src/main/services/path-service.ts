import path from "node:path";
import { app } from "electron";
import type { EngineId } from "../../shared/types/engine";
import { AppError } from "./app-error";

export function resolveResourcesBasePath(): string {
  if (app.isPackaged) {
    return process.resourcesPath;
  }
  return path.resolve(process.cwd(), "resources");
}

function platformDir(): string {
  if (process.platform === "win32") return "win32-x64";
  if (process.platform === "linux") return "linux-x64";
  throw new AppError(
    "ENGINE_UNSUPPORTED_PLATFORM",
    `Unsupported platform: ${process.platform}`
  );
}

export function resolveEngineBinary(engineId: EngineId): string {
  const base = resolveResourcesBasePath();

  if (engineId === "waifu2x-ncnn-vulkan") {
    const exe = process.platform === "win32" ? "waifu2x-ncnn-vulkan.exe" : "waifu2x-ncnn-vulkan";
    return path.join(base, "bin", platformDir(), exe);
  }

  throw new AppError("ENGINE_NOT_FOUND", `Unknown engine: ${engineId}`);
}

export function resolveEngineModelsDir(engineId: EngineId): string {
  const base = resolveResourcesBasePath();

  if (engineId === "waifu2x-ncnn-vulkan") {
    return path.join(base, "bin", platformDir(), "models", "models-cunet");
  }

  throw new AppError("ENGINE_NOT_FOUND", `Unknown engine: ${engineId}`);
}
