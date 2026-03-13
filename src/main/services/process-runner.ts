import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";

export interface ProcessSpec {
  command: string;
  args: string[];
  cwd?: string;
  env?: Record<string, string>;
}

export function runProcess(spec: ProcessSpec): ChildProcessWithoutNullStreams {
  return spawn(spec.command, spec.args, {
    cwd: spec.cwd,
    env: { ...process.env, ...spec.env },
    windowsHide: true
  });
}
