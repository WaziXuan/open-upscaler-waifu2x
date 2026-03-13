import type { ErrorCode } from "../../shared/constants/errors";

export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }
  if (error instanceof Error) {
    return new AppError("PROCESS_SPAWN_FAILED", error.message);
  }
  return new AppError("PROCESS_SPAWN_FAILED", String(error));
}
