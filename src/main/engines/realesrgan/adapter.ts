import type { BuildCommandResult, EngineAdapter } from "../registry";
import type { UpscaleJob } from "../../../shared/types/job";
import { realesrganDefinition } from "./schema";
import { parseRealesrganLog } from "./parser";

export class RealesrganAdapter implements EngineAdapter {
  getDefinition() {
    return realesrganDefinition;
  }

  validate(_job: UpscaleJob): void {
    throw new Error("Real-ESRGAN adapter is reserved for V1.1.");
  }

  buildCommand(_job: UpscaleJob): BuildCommandResult {
    throw new Error("Real-ESRGAN adapter is reserved for V1.1.");
  }

  parseLog(line: string) {
    return parseRealesrganLog(line);
  }
}
