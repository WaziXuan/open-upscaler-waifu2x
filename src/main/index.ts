import path from "node:path";
import { app, BrowserWindow } from "electron";
import { EngineRegistry } from "./engines/registry";
import { JobManager } from "./services/job-manager";
import { registerAppIpc } from "./ipc/app.ipc";
import { registerDialogIpc } from "./ipc/dialog.ipc";
import { registerEnginesIpc } from "./ipc/engines.ipc";
import { registerJobsIpc } from "./ipc/jobs.ipc";
import { ConfigService } from "./services/config-service";

let mainWindow: BrowserWindow | null = null;

function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 980,
    minHeight: 700,
    title: "OpenUpscaler",
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  if (devServerUrl) {
    void win.loadURL(devServerUrl);
    win.webContents.openDevTools();
  } else {
    void win.loadFile(path.join(__dirname, "../renderer/index.html"));
  }

  return win;
}

async function bootstrap(): Promise<void> {
  await app.whenReady();

  const engines = new EngineRegistry();
  const config = new ConfigService();
  const jobManager = new JobManager(engines);

  registerAppIpc(config);
  registerDialogIpc();
  registerEnginesIpc(engines);
  registerJobsIpc(jobManager, () => mainWindow);

  mainWindow = createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createWindow();
    }
  });
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

void bootstrap();
