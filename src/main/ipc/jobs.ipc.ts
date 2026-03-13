import { statSync } from "node:fs";
import path from "node:path";
import { ipcMain, shell, type BrowserWindow } from "electron";
import { CHANNELS } from "../../shared/constants/channels";
import type { CreateJobPayload, InputFileItem } from "../../shared/types/job";
import { JobManager } from "../services/job-manager";

function hydrateInputFile(item: InputFileItem): InputFileItem {
  try {
    const stat = statSync(item.path);
    return {
      ...item,
      name: item.name || path.basename(item.path),
      size: stat.size
    };
  } catch {
    return {
      ...item,
      name: item.name || path.basename(item.path)
    };
  }
}

export function registerJobsIpc(jobManager: JobManager, getMainWindow: () => BrowserWindow | null): void {
  ipcMain.handle(CHANNELS.JOBS_CREATE, async (_, payload: CreateJobPayload) => {
    return jobManager.createJob({
      ...payload,
      inputs: payload.inputs.map(hydrateInputFile)
    });
  });

  ipcMain.handle(CHANNELS.JOBS_LIST, async () => {
    return jobManager.listJobs();
  });

  ipcMain.handle(CHANNELS.JOBS_START, async (_, jobId: string) => {
    void jobManager.startJob(jobId).catch((error) => {
      console.error("Failed to start job:", error);
    });
  });

  ipcMain.handle(CHANNELS.JOBS_CANCEL, async (_, jobId: string) => {
    jobManager.cancelJob(jobId);
  });

  ipcMain.handle(CHANNELS.JOBS_RETRY, async (_, jobId: string) => {
    jobManager.retryJob(jobId);
  });

  ipcMain.handle(CHANNELS.JOBS_REMOVE, async (_, jobId: string) => {
    jobManager.removeJob(jobId);
  });

  ipcMain.handle(CHANNELS.JOBS_OPEN_OUTPUT_DIR, async (_, jobId: string) => {
    const job = jobManager.getJob(jobId);
    if (!job) {
      throw new Error(`Job not found: ${jobId}`);
    }
    await shell.openPath(job.output.dir);
  });

  jobManager.onJobEvent((event) => {
    const mainWindow = getMainWindow();
    if (!mainWindow || mainWindow.isDestroyed()) {
      return;
    }
    mainWindow.webContents.send(CHANNELS.JOBS_EVENT, event);
  });
}
