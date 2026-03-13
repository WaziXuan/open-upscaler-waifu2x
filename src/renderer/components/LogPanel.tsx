interface LogPanelProps {
  lines: string[];
  onClear: () => void;
}

export function LogPanel({ lines, onClear }: LogPanelProps) {
  return (
    <section className="card">
      <div className="card-header">
        <h3>Logs</h3>
        <button className="btn-ghost" onClick={onClear}>Clear</button>
      </div>
      <pre className="log-panel">{lines.join("\n")}</pre>
    </section>
  );
}
