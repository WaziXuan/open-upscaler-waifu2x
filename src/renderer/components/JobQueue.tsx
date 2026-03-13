import type { UpscaleJob } from "@shared/types/job";
import { JobRow } from "./JobRow";

interface JobQueueProps {
  jobs: UpscaleJob[];
  onStart: (jobId: string) => Promise<void>;
  onCancel: (jobId: string) => Promise<void>;
  onRetry: (jobId: string) => Promise<void>;
  onRemove: (jobId: string) => Promise<void>;
  onOpenOutput: (jobId: string) => Promise<void>;
}

export function JobQueue({ jobs, onStart, onCancel, onRetry, onRemove, onOpenOutput }: JobQueueProps) {
  return (
    <section className="card">
      <div className="card-header">
        <h3>Jobs</h3>
      </div>
      <div className="queue">
        {jobs.length === 0 ? <p className="muted">No jobs yet.</p> : null}
        {jobs.map((job) => (
          <JobRow
            key={job.id}
            job={job}
            onStart={onStart}
            onCancel={onCancel}
            onRetry={onRetry}
            onRemove={onRemove}
            onOpenOutput={onOpenOutput}
          />
        ))}
      </div>
    </section>
  );
}
