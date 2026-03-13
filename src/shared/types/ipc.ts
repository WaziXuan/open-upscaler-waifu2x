import type { EngineDefinition } from "./engine";
import type { CreateJobPayload, JobEvent, UpscaleJob } from "./job";
import type { AppSettings } from "./settings";

export interface AppApi {
  getAppInfo(): Promise<{ version: string; platform: string }>;
  getSettings(): Promise<AppSettings>;
  updateSettings(patch: Partial<AppSettings>): Promise<AppSettings>;
  listEngines(): Promise<EngineDefinition[]>;
  selectInputFiles(): Promise<string[]>;
  selectOutputDir(): Promise<string | null>;
  createJob(payload: CreateJobPayload): Promise<{ jobId: string }>;
  startJob(jobId: string): Promise<void>;
  cancelJob(jobId: string): Promise<void>;
  retryJob(jobId: string): Promise<void>;
  removeJob(jobId: string): Promise<void>;
  listJobs(): Promise<UpscaleJob[]>;
  openOutputDir(jobId: string): Promise<void>;
  onJobEvent(cb: (event: JobEvent) => void): () => void;
}
