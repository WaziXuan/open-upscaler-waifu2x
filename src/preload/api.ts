import { ipcRenderer } from "electron";
import { CHANNELS } from "../shared/constants/channels";
import type { AppApi } from "../shared/types/ipc";
import type { CreateJobPayload, JobEvent } from "../shared/types/job";

export const api: AppApi = {
  getAppInfo: () => ipcRenderer.invoke(CHANNELS.APP_GET_INFO),
  getSettings: () => ipcRenderer.invoke(CHANNELS.APP_SETTINGS_GET),
  updateSettings: (patch) => ipcRenderer.invoke(CHANNELS.APP_SETTINGS_UPDATE, patch),
  listEngines: () => ipcRenderer.invoke(CHANNELS.ENGINES_LIST),
  selectInputFiles: () => ipcRenderer.invoke(CHANNELS.DIALOG_SELECT_INPUT_FILES),
  selectOutputDir: () => ipcRenderer.invoke(CHANNELS.DIALOG_SELECT_OUTPUT_DIR),
  createJob: (payload: CreateJobPayload) => ipcRenderer.invoke(CHANNELS.JOBS_CREATE, payload),
  startJob: (jobId: string) => ipcRenderer.invoke(CHANNELS.JOBS_START, jobId),
  cancelJob: (jobId: string) => ipcRenderer.invoke(CHANNELS.JOBS_CANCEL, jobId),
  retryJob: (jobId: string) => ipcRenderer.invoke(CHANNELS.JOBS_RETRY, jobId),
  removeJob: (jobId: string) => ipcRenderer.invoke(CHANNELS.JOBS_REMOVE, jobId),
  listJobs: () => ipcRenderer.invoke(CHANNELS.JOBS_LIST),
  openOutputDir: (jobId: string) => ipcRenderer.invoke(CHANNELS.JOBS_OPEN_OUTPUT_DIR, jobId),
  onJobEvent: (cb: (event: JobEvent) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, payload: JobEvent) => cb(payload);
    ipcRenderer.on(CHANNELS.JOBS_EVENT, handler);
    return () => {
      ipcRenderer.off(CHANNELS.JOBS_EVENT, handler);
    };
  }
};
