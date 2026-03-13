import { appendFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { app } from "electron";

export class LogService {
  private readonly logFilePath: string;

  constructor() {
    const logDir = path.join(app.getPath("userData"), "logs");
    mkdirSync(logDir, { recursive: true });
    this.logFilePath = path.join(logDir, "main.log");
  }

  write(message: string): void {
    const line = `[${new Date().toISOString()}] ${message}\n`;
    appendFileSync(this.logFilePath, line, "utf8");
  }
}
