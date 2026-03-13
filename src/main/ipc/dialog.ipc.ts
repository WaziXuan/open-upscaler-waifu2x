import { dialog, ipcMain } from "electron";
import { CHANNELS } from "../../shared/constants/channels";

export function registerDialogIpc(): void {
  ipcMain.handle(CHANNELS.DIALOG_SELECT_INPUT_FILES, async () => {
    const result = await dialog.showOpenDialog({
      properties: ["openFile", "multiSelections"],
      filters: [
        {
          name: "Images",
          extensions: ["png", "jpg", "jpeg", "webp", "bmp"]
        }
      ]
    });
    if (result.canceled) {
      return [];
    }
    return result.filePaths;
  });

  ipcMain.handle(CHANNELS.DIALOG_SELECT_OUTPUT_DIR, async () => {
    const result = await dialog.showOpenDialog({
      properties: ["openDirectory", "createDirectory"]
    });
    if (result.canceled) {
      return null;
    }
    return result.filePaths[0] ?? null;
  });
}
