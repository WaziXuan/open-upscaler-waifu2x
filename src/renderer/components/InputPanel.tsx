import type { InputFileItem } from "@shared/types/job";

interface InputPanelProps {
  inputs: InputFileItem[];
  onSelectFiles: () => Promise<void>;
  onRemoveFile: (id: string) => void;
}

export function InputPanel({ inputs, onSelectFiles, onRemoveFile }: InputPanelProps) {
  return (
    <section className="card">
      <div className="card-header">
        <h3>Input</h3>
        <button className="btn-tonal" onClick={() => void onSelectFiles()}>Add Files</button>
      </div>
      <div className="file-list">
        {inputs.length === 0 ? <p className="muted">No files selected.</p> : null}
        {inputs.map((file) => (
          <div key={file.id} className="file-item">
            <span className="file-name" title={file.name}>{file.name}</span>
            <button className="btn-close" aria-label="Remove file" title="Remove file" onClick={() => onRemoveFile(file.id)}>
              ×
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
