import { app, ipcMain } from "electron";
import { CHANNELS } from "../../shared/constants/channels";
import { ConfigService } from "../services/config-service";
import type { AppSettings } from "../../shared/types/settings";

export function registerAppIpc(config: ConfigService): void {
  ipcMain.handle(CHANNELS.APP_GET_INFO, async () => {
    return {
      version: app.getVersion(),
      platform: process.platform
    };
  });

  ipcMain.handle(CHANNELS.APP_SETTINGS_GET, async () => {
    return config.getSettings();
  });

  ipcMain.handle(CHANNELS.APP_SETTINGS_UPDATE, async (_, patch: Partial<AppSettings>) => {
    return config.update(patch);
  });
}
