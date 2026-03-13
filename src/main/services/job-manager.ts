import { EventEmitter } from "node:events";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { v4 as uuidv4 } from "uuid";
import type { ChildProcessWithoutNullStreams } from "node:child_process";
import { app } from "electron";
import type { CreateJobPayload, JobEvent, JobEventType, UpscaleJob } from "../../shared/types/job";
import type { EngineRegistry } from "../engines/registry";
import { runProcess } from "./process-runner";
import { LogService } from "./log-service";
import { AppError, toAppError } from "./app-error";
import { mapProcessExitError } from "./process-error-mapper";

interface RunningState {
  process?: ChildProcessWithoutNullStreams;
  cancelRequested: boolean;
}

function cloneJob(job: UpscaleJob): UpscaleJob {
  return JSON.parse(JSON.stringify(job)) as UpscaleJob;
}

export class JobManager {
  private readonly jobs = new Map<string, UpscaleJob>();
  private readonly running = new Map<string, RunningState>();
  private readonly events = new EventEmitter();
  private readonly log = new LogService();
  private readonly jobsFilePath: string;

  constructor(private readonly engines: EngineRegistry) {
    const historyDir = path.join(app.getPath("userData"), "history");
    mkdirSync(historyDir, { recursive: true });
    this.jobsFilePath = path.join(historyDir, "jobs.json");
    this.loadPersistedJobs();
  }

  listJobs(): UpscaleJob[] {
    return Array.from(this.jobs.values()).sort((a, b) => b.createdAt - a.createdAt).map(cloneJob);
  }

  getJob(jobId: string): UpscaleJob | undefined {
    const found = this.jobs.get(jobId);
    return found ? cloneJob(found) : undefined;
  }

  createJob(payload: CreateJobPayload): { jobId: string } {
    const jobId = uuidv4();
    const now = Date.now();
    const job: UpscaleJob = {
      id: jobId,
      engineId: payload.engineId,
      inputs: payload.inputs,
      output: payload.output,
      params: payload.params,
      status: "queued",
      progress: 0,
      currentFileProgress: 0,
      createdAt: now
    };

    this.jobs.set(jobId, job);
    this.saveJobs();
    this.emit("created", job, `Job created with ${job.inputs.length} input(s).`);
    return { jobId };
  }

  cancelJob(jobId: string): void {
    const job = this.jobs.get(jobId);
    if (!job) {
      throw new Error(`Job not found: ${jobId}`);
    }

    if (job.status === "queued") {
      this.updateJob(jobId, {
        status: "cancelled",
        finishedAt: Date.now(),
        progress: 0,
        currentFileProgress: 0
      }, "Job cancelled.");
      return;
    }

    const running = this.running.get(jobId);
    if (!running) {
      return;
    }
    running.cancelRequested = true;
    running.process?.kill();
  }

  retryJob(jobId: string): void {
    const job = this.jobs.get(jobId);
    if (!job) {
      throw new Error(`Job not found: ${jobId}`);
    }
    this.updateJob(jobId, {
      status: "queued",
      progress: 0,
      startedAt: undefined,
      finishedAt: undefined,
      errorCode: undefined,
      errorMessage: undefined,
      currentFile: undefined,
      currentFileProgress: 0
    });
  }

  removeJob(jobId: string): void {
    const job = this.jobs.get(jobId);
    if (!job) {
      throw new Error(`Job not found: ${jobId}`);
    }
    if (job.status === "running") {
      throw new AppError("INVALID_INPUT", "Cannot remove a running job. Cancel it first.");
    }

    this.jobs.delete(jobId);
    this.running.delete(jobId);
    this.saveJobs();
    this.emit("removed", job, "Job removed.");
  }

  async startJob(jobId: string): Promise<void> {
    const existing = this.jobs.get(jobId);
    if (!existing) {
      throw new Error(`Job not found: ${jobId}`);
    }
    if (existing.status === "running") {
      return;
    }
    if (existing.status === "completed") {
      return;
    }

    this.running.set(jobId, { cancelRequested: false });
    this.updateJob(jobId, {
      status: "running",
      startedAt: Date.now(),
      finishedAt: undefined,
      errorCode: undefined,
      errorMessage: undefined,
      progress: 0,
      currentFileProgress: 0
    }, "Job started.");

    try {
      const adapter = this.engines.get(existing.engineId);
      adapter.validate(existing);

      const total = existing.inputs.length;
      for (let i = 0; i < total; i += 1) {
        const latest = this.jobs.get(jobId);
        const state = this.running.get(jobId);
        if (!latest || !state || state.cancelRequested) {
          this.updateJob(jobId, {
            status: "cancelled",
            currentFile: undefined,
            currentFileProgress: undefined,
            finishedAt: Date.now()
          }, "Job cancelled.");
          return;
        }

        const currentInput = latest.inputs[i];
        this.updateJob(jobId, {
          currentFile: path.basename(currentInput.path),
          currentFileProgress: 0
        });

        const taskJob: UpscaleJob = {
          ...latest,
          inputs: [currentInput]
        };
        const spec = adapter.buildCommand(taskJob);
        const fileStartedAt = Date.now();
        let hasEngineProgress = false;
        let latestFileProgress = 0;
        const progressTimer = setInterval(() => {
          if (hasEngineProgress) {
            return;
          }

          const elapsedMs = Date.now() - fileStartedAt;
          const estimated = Math.min(95, Math.floor((1 - Math.exp(-elapsedMs / 5000)) * 95));
          if (estimated <= latestFileProgress) {
            return;
          }

          latestFileProgress = estimated;
          const overall = Math.min(99, Math.round(((i + latestFileProgress / 100) / total) * 100));
          this.updateJob(jobId, {
            progress: overall,
            currentFileProgress: latestFileProgress
          });
        }, 250);

        try {
          await this.runSingleTask(
            jobId,
            spec.command,
            spec.args,
            spec.cwd,
            spec.env,
            adapter.parseLog,
            (fileProgress) => {
              hasEngineProgress = true;
              const bounded = Math.min(100, Math.max(0, fileProgress));
              if (bounded <= latestFileProgress) {
                return;
              }
              latestFileProgress = bounded;
              const overall = Math.min(99, Math.round(((i + bounded / 100) / total) * 100));
              this.updateJob(jobId, {
                progress: overall,
                currentFileProgress: bounded
              });
            }
          );
        } finally {
          clearInterval(progressTimer);
        }

        const progress = Math.round(((i + 1) / total) * 100);
        this.updateJob(jobId, {
          progress,
          currentFileProgress: 100
        });
      }

      this.updateJob(jobId, {
        status: "completed",
        progress: 100,
        currentFile: undefined,
        currentFileProgress: undefined,
        finishedAt: Date.now()
      }, "Job completed.");
    } catch (error) {
      const state = this.running.get(jobId);
      if (state?.cancelRequested) {
        this.updateJob(jobId, {
          status: "cancelled",
          currentFile: undefined,
          currentFileProgress: undefined,
          finishedAt: Date.now()
        }, "Job cancelled.");
      } else {
        const appError = toAppError(error);
        this.updateJob(jobId, {
          status: "failed",
          currentFile: undefined,
          currentFileProgress: undefined,
          errorCode: appError.code,
          errorMessage: appError.message,
          finishedAt: Date.now()
        }, `Job failed: [${appError.code}] ${appError.message}`);
      }
    } finally {
      this.running.delete(jobId);
    }
  }

  onJobEvent(listener: (event: JobEvent) => void): () => void {
    this.events.on("job-event", listener);
    return () => this.events.off("job-event", listener);
  }

  private updateJob(jobId: string, patch: Partial<UpscaleJob>, message?: string): void {
    const prev = this.jobs.get(jobId);
    if (!prev) {
      return;
    }
    const next = { ...prev, ...patch };
    this.jobs.set(jobId, next);
    this.saveJobs();
    this.emit("updated", next, message);
  }

  private emit(type: JobEventType, job: UpscaleJob, message?: string): void {
    const event: JobEvent = {
      type,
      timestamp: Date.now(),
      job: cloneJob(job),
      message
    };
    this.events.emit("job-event", event);
    if (message) {
      this.log.write(`[${job.id}] ${message}`);
    }
  }

  private async runSingleTask(
    jobId: string,
    command: string,
    args: string[],
    cwd: string | undefined,
    env: Record<string, string> | undefined,
    parseLog:
      | ((line: string) => { progress?: number; message?: string } | null)
      | undefined,
    onProgress?: (progress: number) => void
  ): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      const child = runProcess({ command, args, cwd, env });
      const state = this.running.get(jobId);
      if (state) {
        state.process = child;
      }

      let stdoutCarry = "";
      let lastProgress = -1;
      const stderrLines: string[] = [];
      let stderrCarry = "";

      const appendStderrLine = (line: string): void => {
        const trimmed = line.trim();
        if (!trimmed) {
          return;
        }

        stderrLines.push(trimmed);
        if (stderrLines.length > 120) {
          stderrLines.shift();
        }

        const parsed = parseLog?.(trimmed);
        if (typeof parsed?.progress === "number") {
          const bounded = Math.min(100, Math.max(0, Math.round(parsed.progress)));
          if (bounded !== lastProgress) {
            lastProgress = bounded;
            onProgress?.(bounded);
          }
        }

        const job = this.jobs.get(jobId);
        if (job) {
          this.emit("log", job, parsed?.message ?? trimmed);
        }
      };

      const appendStdoutLine = (line: string): void => {
        const parsed = parseLog?.(line);
        if (!parsed) {
          return;
        }

        if (typeof parsed.progress === "number") {
          const bounded = Math.min(100, Math.max(0, Math.round(parsed.progress)));
          if (bounded !== lastProgress) {
            lastProgress = bounded;
            onProgress?.(bounded);
          }
        }

        if (parsed.message) {
          const job = this.jobs.get(jobId);
          if (job) {
            this.emit("log", job, parsed.message);
          }
        }
      };

      child.stdout.on("data", (chunk) => {
        stdoutCarry += chunk.toString().replace(/\r/g, "\n");
        const lines = stdoutCarry.split("\n");
        stdoutCarry = lines.pop() ?? "";
        for (const line of lines) {
          appendStdoutLine(line);
        }
      });

      child.stderr.on("data", (chunk) => {
        stderrCarry += chunk.toString().replace(/\r/g, "\n");
        const lines = stderrCarry.split("\n");
        stderrCarry = lines.pop() ?? "";
        for (const line of lines) {
          appendStderrLine(line);
        }
      });

      child.on("error", (error) => {
        reject(new AppError("PROCESS_SPAWN_FAILED", error.message));
      });

      child.on("exit", (code) => {
        if (stdoutCarry) {
          appendStdoutLine(stdoutCarry);
          stdoutCarry = "";
        }

        if (stderrCarry) {
          for (const line of stderrCarry.split("\n")) {
            appendStderrLine(line);
          }
          stderrCarry = "";
        }

        if (code === 0) {
          resolve();
          return;
        }

        reject(mapProcessExitError(code, stderrLines));
      });
    });
  }

  private loadPersistedJobs(): void {
    if (!existsSync(this.jobsFilePath)) {
      return;
    }

    try {
      const raw = readFileSync(this.jobsFilePath, "utf8");
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) {
        return;
      }

      const now = Date.now();
      let adjusted = false;
      for (const item of parsed) {
        const candidate = item as UpscaleJob;
        if (!candidate || typeof candidate.id !== "string") {
          continue;
        }

        const restored = cloneJob(candidate);
        if (restored.status === "running" || restored.status === "queued") {
          restored.status = "cancelled";
          restored.finishedAt = typeof restored.finishedAt === "number" ? restored.finishedAt : now;
          restored.currentFile = undefined;
          restored.currentFileProgress = undefined;
          adjusted = true;
        }

        this.jobs.set(restored.id, restored);
      }

      if (adjusted) {
        this.saveJobs();
      }
    } catch (error) {
      this.log.write(`Failed to load persisted jobs: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  private saveJobs(): void {
    try {
      const snapshot = Array.from(this.jobs.values()).sort((a, b) => b.createdAt - a.createdAt);
      writeFileSync(this.jobsFilePath, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
    } catch (error) {
      this.log.write(`Failed to persist jobs: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}
