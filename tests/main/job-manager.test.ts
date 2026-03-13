import { EventEmitter } from "node:events";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "electron";
import type { UpscaleJob } from "../../src/shared/types/job";
import type { EngineRegistry } from "../../src/main/engines/registry";
import { JobManager } from "../../src/main/services/job-manager";
import { runProcess } from "../../src/main/services/process-runner";

vi.mock("electron", () => ({
  app: {
    getPath: vi.fn(),
    isPackaged: false
  }
}));

vi.mock("../../src/main/services/process-runner", () => ({
  runProcess: vi.fn()
}));

interface FakeChildProcess extends EventEmitter {
  stdout: EventEmitter;
  stderr: EventEmitter;
  kill: ReturnType<typeof vi.fn>;
}

function createFakeChildProcess(): FakeChildProcess {
  const child = new EventEmitter() as FakeChildProcess;
  child.stdout = new EventEmitter();
  child.stderr = new EventEmitter();
  child.kill = vi.fn();
  return child;
}

function createPayload(inputCount = 1) {
  const inputs = Array.from({ length: inputCount }, (_, index) => {
    const fileNo = index + 1;
    return {
      id: `input-${fileNo}`,
      path: path.join("D:\\", "fixtures", `cat-${fileNo}.png`),
      name: `cat-${fileNo}.png`,
      size: 123 + index
    };
  });

  return {
    engineId: "waifu2x-ncnn-vulkan" as const,
    inputs,
    output: {
      dir: path.join("D:\\", "output"),
      format: "same" as const,
      overwrite: false,
      suffix: "_upscaled"
    },
    params: {
      scale: 2 as const
    }
  };
}

function createEngineRegistryMock(): { registry: EngineRegistry; adapter: { validate: ReturnType<typeof vi.fn>; buildCommand: ReturnType<typeof vi.fn>; parseLog: ReturnType<typeof vi.fn> } } {
  const adapter = {
    validate: vi.fn(),
    buildCommand: vi.fn(() => ({
      command: "waifu2x-ncnn-vulkan.exe",
      args: ["-i", "in.png", "-o", "out.png", "-s", "2", "-m", "models/models-cunet"],
      cwd: "D:\\engine"
    })),
    parseLog: vi.fn(() => null)
  };

  const registry = {
    get: vi.fn(() => adapter)
  } as unknown as EngineRegistry;

  return { registry, adapter };
}

describe("JobManager state transitions", () => {
  beforeEach(() => {
    const userDataDir = mkdtempSync(path.join(os.tmpdir(), "open-upscaler-job-manager-test-"));
    vi.mocked(app.getPath).mockReturnValue(userDataDir);
    vi.mocked(runProcess).mockReset();
  });

  it("transitions queued -> running -> completed on successful process exit", async () => {
    const fakeChild = createFakeChildProcess();
    vi.mocked(runProcess).mockImplementation(() => {
      setTimeout(() => {
        fakeChild.emit("exit", 0);
      }, 0);
      return fakeChild as never;
    });

    const { registry } = createEngineRegistryMock();
    const manager = new JobManager(registry);
    const { jobId } = manager.createJob(createPayload());
    const statuses: UpscaleJob["status"][] = [];
    const off = manager.onJobEvent((event) => {
      if (event.type === "updated") {
        statuses.push(event.job.status);
      }
    });

    await manager.startJob(jobId);
    off();

    const job = manager.getJob(jobId);
    expect(job).toBeDefined();
    expect(job?.status).toBe("completed");
    expect(job?.progress).toBe(100);
    expect(statuses).toContain("running");
    expect(statuses).toContain("completed");
  });

  it("transitions queued -> running -> failed on non-zero process exit and can retry to queued", async () => {
    const fakeChild = createFakeChildProcess();
    vi.mocked(runProcess).mockImplementation(() => {
      setTimeout(() => {
        fakeChild.stderr.emit("data", Buffer.from("unknown model dir type\n"));
        fakeChild.emit("exit", 2);
      }, 0);
      return fakeChild as never;
    });

    const { registry } = createEngineRegistryMock();
    const manager = new JobManager(registry);
    const { jobId } = manager.createJob(createPayload());
    const statuses: UpscaleJob["status"][] = [];
    const off = manager.onJobEvent((event) => {
      if (event.type === "updated") {
        statuses.push(event.job.status);
      }
    });

    await manager.startJob(jobId);
    off();

    const failedJob = manager.getJob(jobId);
    expect(failedJob).toBeDefined();
    expect(failedJob?.status).toBe("failed");
    expect(failedJob?.errorCode).toBe("INVALID_INPUT");
    expect(failedJob?.errorMessage).toContain("Model directory type is not recognized");
    expect(statuses).toContain("running");
    expect(statuses).toContain("failed");

    manager.retryJob(jobId);
    const retriedJob = manager.getJob(jobId);
    expect(retriedJob?.status).toBe("queued");
    expect(retriedJob?.progress).toBe(0);
    expect(retriedJob?.errorCode).toBeUndefined();
    expect(retriedJob?.errorMessage).toBeUndefined();
  });

  it("processes multiple inputs serially and reaches 100% progress", async () => {
    const fakeChild1 = createFakeChildProcess();
    const fakeChild2 = createFakeChildProcess();
    let callCount = 0;
    vi.mocked(runProcess).mockImplementation(() => {
      callCount += 1;
      const current = callCount === 1 ? fakeChild1 : fakeChild2;
      setTimeout(() => {
        current.emit("exit", 0);
      }, 0);
      return current as never;
    });

    const { registry, adapter } = createEngineRegistryMock();
    const manager = new JobManager(registry);
    const { jobId } = manager.createJob(createPayload(2));
    await manager.startJob(jobId);

    const job = manager.getJob(jobId);
    expect(job?.status).toBe("completed");
    expect(job?.progress).toBe(100);
    expect(vi.mocked(runProcess)).toHaveBeenCalledTimes(2);
    expect(adapter.buildCommand).toHaveBeenCalledTimes(2);
    expect(job?.finishedAt).toBeTypeOf("number");
  });
});
