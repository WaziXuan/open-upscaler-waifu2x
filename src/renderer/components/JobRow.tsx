import type { UpscaleJob } from "@shared/types/job";

interface JobRowProps {
  job: UpscaleJob;
  onStart: (jobId: string) => Promise<void>;
  onCancel: (jobId: string) => Promise<void>;
  onRetry: (jobId: string) => Promise<void>;
  onRemove: (jobId: string) => Promise<void>;
  onOpenOutput: (jobId: string) => Promise<void>;
}

export function JobRow({ job, onStart, onCancel, onRetry, onRemove, onOpenOutput }: JobRowProps) {
  const currentFileProgress = typeof job.currentFileProgress === "number"
    ? Math.min(100, Math.max(0, Math.round(job.currentFileProgress)))
    : job.status === "completed"
      ? 100
      : 0;

  return (
    <div className="job-row">
      <div className="job-main">
        <strong>{job.id.slice(0, 8)}</strong>
        <div className="muted">{job.currentFile ?? `${job.inputs.length} file(s)`}</div>
        {job.status === "failed" ? (
          <div className="error-text">
            {job.errorCode ? `[${job.errorCode}] ` : ""}
            {job.errorMessage ?? "Unknown error"}
          </div>
        ) : null}

        <div className="progress-block">
          <div className="progress-label-row">
            <span className="muted">Overall</span>
            <strong>{job.progress}%</strong>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${job.progress}%` }} />
          </div>
        </div>

        <div className="progress-block">
          <div className="progress-label-row">
            <span className="muted">Current file</span>
            <strong>{currentFileProgress}%</strong>
          </div>
          <div className="progress-track">
            <div className="progress-fill file-progress-fill" style={{ width: `${currentFileProgress}%` }} />
          </div>
        </div>
      </div>

      <div className="job-side">
        <div className={`status-chip status-${job.status}`}>{job.status}</div>
      </div>

      <div className="job-actions">
        <button className="btn-tonal" onClick={() => void onStart(job.id)} disabled={job.status === "running"}>
          Start
        </button>
        <button className="btn-danger" onClick={() => void onCancel(job.id)} disabled={job.status !== "running" && job.status !== "queued"}>
          Cancel
        </button>
        <button className="btn-tonal" onClick={() => void onRetry(job.id)} disabled={job.status !== "failed" && job.status !== "cancelled"}>
          Retry
        </button>
        <button className="btn-ghost" onClick={() => void onOpenOutput(job.id)}>
          Open Output
        </button>
        <button
          className="btn-close"
          aria-label="Remove job"
          title="Remove job"
          onClick={() => void onRemove(job.id)}
          disabled={job.status === "running"}
        >
          ×
        </button>
      </div>
    </div>
  );
}
