import type { EngineId } from "./engine";

export type JobStatus = "queued" | "running" | "completed" | "failed" | "cancelled";

export interface InputFileItem {
  id: string;
  path: string;
  name: string;
  size: number;
}

export interface OutputConfig {
  dir: string;
  format: "png" | "jpg" | "webp" | "same";
  overwrite: boolean;
  suffix: string;
}

export interface EngineParams {
  scale: 1 | 2 | 4 | 8;
  noise?: -1 | 0 | 1 | 2 | 3;
  tileSize?: number;
  tta?: boolean;
  gpuId?: number;
  model?: string;
  [key: string]: unknown;
}

export interface UpscaleJob {
  id: string;
  engineId: EngineId;
  inputs: InputFileItem[];
  output: OutputConfig;
  params: EngineParams;
  status: JobStatus;
  progress: number;
  createdAt: number;
  startedAt?: number;
  finishedAt?: number;
  errorCode?: string;
  errorMessage?: string;
  currentFile?: string;
  currentFileProgress?: number;
}

export interface CreateJobPayload {
  engineId: EngineId;
  inputs: InputFileItem[];
  output: OutputConfig;
  params: EngineParams;
}

export type JobEventType = "created" | "updated" | "log" | "removed";

export interface JobEvent {
  type: JobEventType;
  timestamp: number;
  job: UpscaleJob;
  message?: string;
}
