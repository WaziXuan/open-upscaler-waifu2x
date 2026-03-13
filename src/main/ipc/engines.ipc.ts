import { ipcMain } from "electron";
import { CHANNELS } from "../../shared/constants/channels";
import type { EngineRegistry } from "../engines/registry";

export function registerEnginesIpc(engineRegistry: EngineRegistry): void {
  ipcMain.handle(CHANNELS.ENGINES_LIST, async () => {
    return engineRegistry.listDefinitions();
  });
}
