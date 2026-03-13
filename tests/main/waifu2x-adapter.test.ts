import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { UpscaleJob } from "../../src/shared/types/job";
import { AppError } from "../../src/main/services/app-error";
import { Waifu2xAdapter } from "../../src/main/engines/waifu2x/adapter";
import {
  resolveEngineBinary,
  resolveEngineModelsDir
} from "../../src/main/services/path-service";

vi.mock("../../src/main/services/path-service", () => ({
  resolveEngineBinary: vi.fn(),
  resolveEngineModelsDir: vi.fn()
}));

function createJob(overrides: Partial<UpscaleJob> = {}): UpscaleJob {
  return {
    id: "job-1",
    engineId: "waifu2x-ncnn-vulkan",
    inputs: [
      {
        id: "input-1",
        name: "cat.png",
        path: path.join("D:\\", "fixtures", "cat.png"),
        size: 123
      }
    ],
    output: {
      dir: path.join("D:\\", "output"),
      format: "same",
      overwrite: false,
      suffix: "_upscaled"
    },
    params: {
      scale: 2
    },
    status: "queued",
    progress: 0,
    createdAt: Date.now(),
    ...overrides
  };
}

describe("Waifu2xAdapter", () => {
  it("builds command args with relative model path and optional params", () => {
    const tempRoot = mkdtempSync(path.join(os.tmpdir(), "open-upscaler-adapter-test-"));
    const engineDir = path.join(tempRoot, "bin", "win32-x64");
    const engineBinary = path.join(engineDir, "waifu2x-ncnn-vulkan.exe");
    const modelDir = path.join(engineDir, "models", "models-cunet");
    const selectedModelDir = path.join(engineDir, "models", "models-upconv_7_photo");
    mkdirSync(modelDir, { recursive: true });
    mkdirSync(selectedModelDir, { recursive: true });
    writeFileSync(engineBinary, "binary", "utf8");

    vi.mocked(resolveEngineBinary).mockReturnValue(engineBinary);
    vi.mocked(resolveEngineModelsDir).mockReturnValue(modelDir);

    const adapter = new Waifu2xAdapter();
    const job = createJob({
      output: {
        dir: path.join("D:\\", "output"),
        format: "webp",
        overwrite: false,
        suffix: "_x2"
      },
      params: {
        model: "models-upconv_7_photo",
        scale: 2,
        noise: 1,
        tileSize: 128,
        gpuId: 0,
        tta: true
      }
    });

    const spec = adapter.buildCommand(job);
    const expectedOutput = path.join(job.output.dir, "cat_x2.webp");
    const expectedRelativeModelPath = path.relative(path.dirname(engineBinary), selectedModelDir);

    expect(spec.command).toBe(engineBinary);
    expect(spec.cwd).toBe(path.dirname(engineBinary));
    expect(spec.args).toEqual([
      "-i",
      job.inputs[0].path,
      "-o",
      expectedOutput,
      "-s",
      "2",
      "-m",
      expectedRelativeModelPath,
      "-n",
      "1",
      "-f",
      "webp",
      "-t",
      "128",
      "-g",
      "0",
      "-x"
    ]);
  });

  it("validates required inputs and supported scale", () => {
    const adapter = new Waifu2xAdapter();

    expect(() => adapter.validate(createJob({ inputs: [] }))).toThrowError(AppError);
    expect(() => adapter.validate(createJob({ inputs: [] }))).toThrowError("No input files selected.");

    const invalidScaleJob = createJob({
      params: {
        scale: 3 as unknown as 1
      }
    });
    expect(() => adapter.validate(invalidScaleJob)).toThrowError(AppError);
    expect(() => adapter.validate(invalidScaleJob)).toThrowError("Unsupported scale: 3");
  });
});
