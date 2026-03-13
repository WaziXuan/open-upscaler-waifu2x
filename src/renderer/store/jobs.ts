import { create } from "zustand";
import type { JobEvent, UpscaleJob } from "@shared/types/job";

interface JobsState {
  jobs: UpscaleJob[];
  logs: string[];
  setJobs: (jobs: UpscaleJob[]) => void;
  applyJobEvent: (event: JobEvent) => void;
  clearLogs: () => void;
}

function upsert(jobs: UpscaleJob[], next: UpscaleJob): UpscaleJob[] {
  const index = jobs.findIndex((item) => item.id === next.id);
  if (index === -1) {
    return [next, ...jobs];
  }

  const copied = [...jobs];
  copied[index] = next;
  return copied.sort((a, b) => b.createdAt - a.createdAt);
}

function removeById(jobs: UpscaleJob[], id: string): UpscaleJob[] {
  return jobs.filter((item) => item.id !== id);
}

export const useJobsStore = create<JobsState>((set) => ({
  jobs: [],
  logs: [],
  setJobs: (jobs) => set({ jobs: jobs.sort((a, b) => b.createdAt - a.createdAt) }),
  applyJobEvent: (event) =>
    set((state) => ({
      jobs: event.type === "removed" ? removeById(state.jobs, event.job.id) : upsert(state.jobs, event.job),
      logs: event.message ? [...state.logs, `[${event.job.id}] ${event.message}`] : state.logs
    })),
  clearLogs: () => set({ logs: [] })
}));
