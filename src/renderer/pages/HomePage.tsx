import { useEffect, useState } from "react";
import type { EngineDefinition, EngineId } from "@shared/types/engine";
import type { CreateJobPayload, InputFileItem } from "@shared/types/job";
import type { Waifu2xModelDir } from "@shared/constants/waifu2x";
import { InputPanel } from "@renderer/components/InputPanel";
import { EnginePanel } from "@renderer/components/EnginePanel";
import { OutputPanel } from "@renderer/components/OutputPanel";
import { JobQueue } from "@renderer/components/JobQueue";
import { LogPanel } from "@renderer/components/LogPanel";
import { PreviewPanel } from "@renderer/components/PreviewPanel";
import { useJobsStore } from "@renderer/store/jobs";
import { useSettingsStore } from "@renderer/store/settings";
import { useUiStore } from "@renderer/store/ui";

function fileNameFromPath(filePath: string): string {
  const normalized = filePath.replace(/\\/g, "/");
  const parts = normalized.split("/");
  return parts[parts.length - 1] ?? filePath;
}

function toInputItem(filePath: string, index: number): InputFileItem {
  return {
    id: `${filePath}-${index}-${Date.now()}`,
    path: filePath,
    name: fileNameFromPath(filePath),
    size: 0
  };
}

export function HomePage() {
  const [engines, setEngines] = useState<EngineDefinition[]>([]);
  const [inputs, setInputs] = useState<InputFileItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [uiError, setUiError] = useState<string | null>(null);
  const jobs = useJobsStore((state) => state.jobs);
  const logs = useJobsStore((state) => state.logs);
  const setJobs = useJobsStore((state) => state.setJobs);
  const applyJobEvent = useJobsStore((state) => state.applyJobEvent);
  const clearLogs = useJobsStore((state) => state.clearLogs);

  const engineId = useSettingsStore((state) => state.engineId);
  const model = useSettingsStore((state) => state.model);
  const scale = useSettingsStore((state) => state.scale);
  const noise = useSettingsStore((state) => state.noise);
  const outputDir = useSettingsStore((state) => state.outputDir);
  const outputFormat = useSettingsStore((state) => state.outputFormat);
  const suffix = useSettingsStore((state) => state.suffix);
  const tileSize = useSettingsStore((state) => state.tileSize);
  const gpuId = useSettingsStore((state) => state.gpuId);
  const tta = useSettingsStore((state) => state.tta);
  const hydrated = useSettingsStore((state) => state.hydrated);
  const setEngineId = useSettingsStore((state) => state.setEngineId);
  const setModel = useSettingsStore((state) => state.setModel);
  const setScale = useSettingsStore((state) => state.setScale);
  const setNoise = useSettingsStore((state) => state.setNoise);
  const setOutputDir = useSettingsStore((state) => state.setOutputDir);
  const setOutputFormat = useSettingsStore((state) => state.setOutputFormat);
  const setSuffix = useSettingsStore((state) => state.setSuffix);
  const setTileSize = useSettingsStore((state) => state.setTileSize);
  const setGpuId = useSettingsStore((state) => state.setGpuId);
  const setTta = useSettingsStore((state) => state.setTta);
  const hydrateFromConfig = useSettingsStore((state) => state.hydrateFromConfig);

  const advanced = useUiStore((state) => state.advanced);
  const setAdvanced = useUiStore((state) => state.setAdvanced);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const [loadedEngines, loadedJobs, loadedSettings] = await Promise.all([
          window.api.listEngines(),
          window.api.listJobs(),
          window.api.getSettings()
        ]);
        if (!mounted) {
          return;
        }

        setEngines(loadedEngines);
        setJobs(loadedJobs);
        hydrateFromConfig(loadedSettings);

        if (loadedEngines.length > 0 && !loadedEngines.some((engine) => engine.id === loadedSettings.defaultEngine)) {
          setEngineId(loadedEngines[0].id);
        }
      } catch (error) {
        if (mounted) {
          setUiError(error instanceof Error ? error.message : String(error));
        }
      }
    })();

    const unsubscribe = window.api.onJobEvent((event) => {
      applyJobEvent(event);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [applyJobEvent, hydrateFromConfig, setEngineId, setJobs]);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    const timer = window.setTimeout(() => {
      void window.api.updateSettings({
        defaultEngine: engineId,
        defaultModel: model,
        defaultScale: scale,
        defaultNoise: noise,
        defaultOutputDir: outputDir,
        defaultOutputFormat: outputFormat,
        defaultSuffix: suffix,
        defaultTileSize: tileSize,
        defaultGpuId: gpuId,
        defaultTta: tta
      }).catch((error) => {
        setUiError(error instanceof Error ? error.message : String(error));
      });
    }, 250);

    return () => {
      window.clearTimeout(timer);
    };
  }, [engineId, gpuId, hydrated, model, noise, outputDir, outputFormat, scale, suffix, tileSize, tta]);

  async function handleSelectInputFiles(): Promise<void> {
    setUiError(null);
    try {
      const selected = await window.api.selectInputFiles();
      const next = selected.map(toInputItem);
      setInputs(next);
    } catch (error) {
      setUiError(error instanceof Error ? error.message : String(error));
    }
  }

  function handleRemoveFile(id: string): void {
    setInputs((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleSelectOutputDir(): Promise<void> {
    setUiError(null);
    try {
      const selected = await window.api.selectOutputDir();
      if (!selected) {
        return;
      }
      setOutputDir(selected);
    } catch (error) {
      setUiError(error instanceof Error ? error.message : String(error));
    }
  }

  async function handleCreateAndStartJob(): Promise<void> {
    setUiError(null);
    if (busy) {
      return;
    }
    if (!inputs.length) {
      alert("Please select input files.");
      return;
    }
    if (!outputDir) {
      alert("Please select output directory.");
      return;
    }

    setBusy(true);
    try {
      const payload: CreateJobPayload = {
        engineId: engineId as EngineId,
        inputs,
        output: {
          dir: outputDir,
          format: outputFormat,
          overwrite: false,
          suffix
        },
        params: {
          model,
          scale,
          noise,
          tileSize,
          gpuId,
          tta
        }
      };

      const { jobId } = await window.api.createJob(payload);
      await window.api.startJob(jobId);
    } catch (error) {
      setUiError(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  async function handleStartJob(jobId: string): Promise<void> {
    setUiError(null);
    try {
      await window.api.startJob(jobId);
    } catch (error) {
      setUiError(error instanceof Error ? error.message : String(error));
    }
  }

  async function handleCancelJob(jobId: string): Promise<void> {
    setUiError(null);
    try {
      await window.api.cancelJob(jobId);
    } catch (error) {
      setUiError(error instanceof Error ? error.message : String(error));
    }
  }

  async function handleRetryJob(jobId: string): Promise<void> {
    setUiError(null);
    try {
      await window.api.retryJob(jobId);
      await window.api.startJob(jobId);
    } catch (error) {
      setUiError(error instanceof Error ? error.message : String(error));
    }
  }

  async function handleRemoveJob(jobId: string): Promise<void> {
    setUiError(null);
    try {
      await window.api.removeJob(jobId);
    } catch (error) {
      setUiError(error instanceof Error ? error.message : String(error));
    }
  }

  async function handleOpenOutput(jobId: string): Promise<void> {
    setUiError(null);
    try {
      await window.api.openOutputDir(jobId);
    } catch (error) {
      setUiError(error instanceof Error ? error.message : String(error));
    }
  }

  return (
    <main className="page">
      <header className="page-header">
        <h1>OpenUpscaler</h1>
        <button className="btn-primary" onClick={() => void handleCreateAndStartJob()} disabled={busy}>
          Create + Start Job
        </button>
      </header>
      {uiError ? <div className="error-banner">{uiError}</div> : null}

      <section className="top-grid">
        <InputPanel inputs={inputs} onSelectFiles={handleSelectInputFiles} onRemoveFile={handleRemoveFile} />
        <EnginePanel
          engines={engines}
          selectedEngineId={engineId}
          params={{ model, scale, noise, tileSize, gpuId, tta }}
          advanced={advanced}
          onSelectEngine={(value) => setEngineId(value as EngineId)}
          onChangeModel={(value) => setModel(value as Waifu2xModelDir)}
          onChangeScale={setScale}
          onChangeNoise={setNoise}
          onToggleAdvanced={setAdvanced}
          onChangeTileSize={setTileSize}
          onChangeGpuId={setGpuId}
          onChangeTta={setTta}
        />
        <OutputPanel
          output={{ dir: outputDir, format: outputFormat, overwrite: false, suffix }}
          onSelectOutputDir={handleSelectOutputDir}
          onOutputFormatChange={setOutputFormat}
          onSuffixChange={setSuffix}
        />
      </section>

      <section className="bottom-grid">
        <JobQueue
          jobs={jobs}
          onStart={handleStartJob}
          onCancel={handleCancelJob}
          onRetry={handleRetryJob}
          onRemove={handleRemoveJob}
          onOpenOutput={handleOpenOutput}
        />
        <LogPanel lines={logs} onClear={clearLogs} />
        <PreviewPanel />
      </section>
    </main>
  );
}
