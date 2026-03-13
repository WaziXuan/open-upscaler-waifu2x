import type { EngineDefinition, EngineId } from "../../shared/types/engine";
import type { UpscaleJob } from "../../shared/types/job";
import { Waifu2xAdapter } from "./waifu2x/adapter";
import { AppError } from "../services/app-error";

export interface BuildCommandResult {
  command: string;
  args: string[];
  cwd?: string;
  env?: Record<string, string>;
}

export interface EngineAdapter {
  getDefinition(): EngineDefinition;
  validate(job: UpscaleJob): void;
  buildCommand(job: UpscaleJob): BuildCommandResult;
  parseLog?(line: string): { progress?: number; message?: string } | null;
}

export class EngineRegistry {
  private readonly adapters = new Map<EngineId, EngineAdapter>();

  constructor() {
    this.register(new Waifu2xAdapter());
  }

  register(adapter: EngineAdapter): void {
    this.adapters.set(adapter.getDefinition().id, adapter);
  }

  get(engineId: EngineId): EngineAdapter {
    const adapter = this.adapters.get(engineId);
    if (!adapter) {
      throw new AppError("ENGINE_NOT_FOUND", `Engine not registered: ${engineId}`);
    }
    return adapter;
  }

  listDefinitions(): EngineDefinition[] {
    return Array.from(this.adapters.values()).map((adapter) => adapter.getDefinition());
  }
}
