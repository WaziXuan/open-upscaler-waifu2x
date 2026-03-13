import path from "node:path";
import { existsSync } from "node:fs";
import type { BuildCommandResult, EngineAdapter } from "../registry";
import type { UpscaleJob } from "../../../shared/types/job";
import { WAIFU2X_MODEL_DIRS } from "../../../shared/constants/waifu2x";
import { waifu2xDefinition } from "./schema";
import { parseWaifu2xLog } from "./parser";
import { resolveEngineBinary, resolveEngineModelsDir } from "../../services/path-service";
import { AppError } from "../../services/app-error";

const supportedScales = new Set([1, 2, 4, 8]);
const supportedNoise = new Set([-1, 0, 1, 2, 3]);

function getOutputExt(job: UpscaleJob, inputPath: string): string {
  if (job.output.format === "same") {
    return path.extname(inputPath).replace(".", "").toLowerCase() || "png";
  }
  return job.output.format;
}

function buildOutputPath(job: UpscaleJob, inputPath: string): string {
  const parsed = path.parse(inputPath);
  const ext = getOutputExt(job, inputPath);
  return path.join(job.output.dir, `${parsed.name}${job.output.suffix}.${ext}`);
}

function resolveModelDirectory(model: unknown): string {
  const defaultModelDir = resolveEngineModelsDir("waifu2x-ncnn-vulkan");
  if (typeof model !== "string" || !model.trim()) {
    return defaultModelDir;
  }

  const normalized = model.trim();
  if ((WAIFU2X_MODEL_DIRS as readonly string[]).includes(normalized)) {
    return path.join(path.dirname(defaultModelDir), normalized);
  }

  // Keep backward compatibility for custom absolute/relative model path.
  return normalized;
}

export class Waifu2xAdapter implements EngineAdapter {
  getDefinition() {
    return waifu2xDefinition;
  }

  validate(job: UpscaleJob): void {
    if (!job.inputs.length) {
      throw new AppError("INVALID_INPUT", "No input files selected.");
    }
    if (!job.output.dir) {
      throw new AppError("INVALID_OUTPUT_DIR", "Output directory is required.");
    }
    if (!supportedScales.has(job.params.scale)) {
      throw new AppError("INVALID_INPUT", `Unsupported scale: ${job.params.scale}`);
    }
    if (job.params.noise !== undefined && !supportedNoise.has(job.params.noise)) {
      throw new AppError("INVALID_INPUT", `Unsupported noise level: ${job.params.noise}`);
    }
  }

  buildCommand(job: UpscaleJob): BuildCommandResult {
    const inputPath = job.inputs[0]?.path;
    if (!inputPath) {
      throw new AppError("INVALID_INPUT", "No task input file.");
    }

    const command = resolveEngineBinary("waifu2x-ncnn-vulkan");
    if (!existsSync(command)) {
      throw new AppError("ENGINE_NOT_FOUND", `Engine binary not found: ${command}`);
    }

    const cwd = path.dirname(command);
    const outputPath = buildOutputPath(job, inputPath);

    const modelDir = resolveModelDirectory(job.params.model);
    if (!existsSync(modelDir)) {
      throw new AppError("INVALID_INPUT", `Model directory not found: ${modelDir}`);
    }
    // Use relative model path from cwd to avoid waifu2x path concatenation bug
    const modelPath = path.relative(cwd, modelDir);

    const args: string[] = [
      "-i",
      inputPath,
      "-o",
      outputPath,
      "-s",
      String(job.params.scale),
      "-m",
      modelPath
    ];

    if (job.params.noise !== undefined) {
      args.push("-n", String(job.params.noise));
    }
    if (job.output.format !== "same") {
      args.push("-f", job.output.format);
    }
    if (typeof job.params.tileSize === "number") {
      args.push("-t", String(job.params.tileSize));
    }
    if (typeof job.params.gpuId === "number") {
      args.push("-g", String(job.params.gpuId));
    }
    if (job.params.tta) {
      args.push("-x");
    }

    return { command, args, cwd };
  }

  parseLog(line: string) {
    return parseWaifu2xLog(line);
  }
}
