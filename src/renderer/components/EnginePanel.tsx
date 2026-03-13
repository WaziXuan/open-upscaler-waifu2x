import type { EngineDefinition } from "@shared/types/engine";
import type { EngineParams } from "@shared/types/job";
import { WAIFU2X_MODEL_DIRS, type Waifu2xModelDir } from "@shared/constants/waifu2x";

interface EnginePanelProps {
  engines: EngineDefinition[];
  selectedEngineId: string;
  params: EngineParams;
  advanced: boolean;
  onSelectEngine: (engineId: string) => void;
  onChangeModel: (model: Waifu2xModelDir) => void;
  onChangeScale: (scale: 1 | 2 | 4 | 8) => void;
  onChangeNoise: (noise: -1 | 0 | 1 | 2 | 3) => void;
  onToggleAdvanced: (advanced: boolean) => void;
  onChangeTileSize: (tileSize: number | undefined) => void;
  onChangeGpuId: (gpuId: number | undefined) => void;
  onChangeTta: (tta: boolean) => void;
}

export function EnginePanel({
  engines,
  selectedEngineId,
  params,
  advanced,
  onSelectEngine,
  onChangeModel,
  onChangeScale,
  onChangeNoise,
  onToggleAdvanced,
  onChangeTileSize,
  onChangeGpuId,
  onChangeTta
}: EnginePanelProps) {
  return (
    <section className="card">
      <h3>Engine</h3>
      <label>
        Engine
        <select value={selectedEngineId} onChange={(event) => onSelectEngine(event.target.value)}>
          {engines.map((engine) => (
            <option value={engine.id} key={engine.id}>
              {engine.displayName}
            </option>
          ))}
        </select>
      </label>

      <label>
        Scale
        <select value={params.scale} onChange={(event) => onChangeScale(Number(event.target.value) as 1 | 2 | 4 | 8)}>
          <option value={1}>1x</option>
          <option value={2}>2x</option>
          <option value={4}>4x</option>
          <option value={8}>8x</option>
        </select>
      </label>

      <label>
        Noise
        <select
          value={params.noise ?? -1}
          onChange={(event) => onChangeNoise(Number(event.target.value) as -1 | 0 | 1 | 2 | 3)}
        >
          <option value={-1}>-1</option>
          <option value={0}>0</option>
          <option value={1}>1</option>
          <option value={2}>2</option>
          <option value={3}>3</option>
        </select>
      </label>

      <label className="inline">
        <input checked={advanced} type="checkbox" onChange={(event) => onToggleAdvanced(event.target.checked)} />
        Show advanced
      </label>

      {advanced ? (
        <div className="advanced-grid">
          <label>
            Model
            <select
              value={typeof params.model === "string" && params.model ? params.model : "models-cunet"}
              onChange={(event) => onChangeModel(event.target.value as Waifu2xModelDir)}
            >
              {WAIFU2X_MODEL_DIRS.map((model) => (
                <option value={model} key={model}>
                  {model}
                </option>
              ))}
            </select>
          </label>

          <label>
            Tile Size
            <input
              type="number"
              value={params.tileSize ?? ""}
              onChange={(event) => onChangeTileSize(event.target.value ? Number(event.target.value) : undefined)}
            />
          </label>

          <label>
            GPU ID
            <input
              type="number"
              value={params.gpuId ?? ""}
              onChange={(event) => onChangeGpuId(event.target.value ? Number(event.target.value) : undefined)}
            />
          </label>

          <label className="inline">
            <input checked={Boolean(params.tta)} type="checkbox" onChange={(event) => onChangeTta(event.target.checked)} />
            TTA
          </label>
        </div>
      ) : null}
    </section>
  );
}
