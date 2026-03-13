import type { OutputConfig } from "@shared/types/job";

interface OutputPanelProps {
  output: OutputConfig;
  onSelectOutputDir: () => Promise<void>;
  onOutputFormatChange: (format: OutputConfig["format"]) => void;
  onSuffixChange: (suffix: string) => void;
}

export function OutputPanel({
  output,
  onSelectOutputDir,
  onOutputFormatChange,
  onSuffixChange
}: OutputPanelProps) {
  return (
    <section className="card">
      <h3>Output</h3>
      <label>
        Directory
        <div className="row">
          <input value={output.dir} readOnly />
          <button className="btn-tonal" onClick={() => void onSelectOutputDir()}>Choose</button>
        </div>
      </label>

      <label>
        Format
        <select value={output.format} onChange={(event) => onOutputFormatChange(event.target.value as OutputConfig["format"])}>
          <option value="same">Same as input</option>
          <option value="png">PNG</option>
          <option value="jpg">JPG</option>
          <option value="webp">WEBP</option>
        </select>
      </label>

      <label>
        Suffix
        <input value={output.suffix} onChange={(event) => onSuffixChange(event.target.value)} />
      </label>
    </section>
  );
}
