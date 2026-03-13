import { AppError } from "./app-error";

function hasAny(text: string, patterns: string[]): boolean {
  return patterns.some((pattern) => text.includes(pattern));
}

function buildStderrDetail(stderrLines: string[]): string | undefined {
  const tail = stderrLines
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(-3);

  if (!tail.length) {
    return undefined;
  }

  const joined = tail.join(" | ");
  if (joined.length <= 280) {
    return joined;
  }
  return `${joined.slice(0, 277)}...`;
}

function withDetail(message: string, detail: string | undefined): string {
  return detail ? `${message} (stderr: ${detail})` : message;
}

export function mapProcessExitError(exitCode: number | null, stderrLines: string[]): AppError {
  const normalized = stderrLines.join("\n").toLowerCase();
  const detail = buildStderrDetail(stderrLines);

  if (normalized.includes("unknown model dir type")) {
    return new AppError(
      "INVALID_INPUT",
      withDetail(
        "Model directory type is not recognized. Use models-cunet, models-upconv_7_anime_style_art_rgb, or models-upconv_7_photo.",
        detail
      )
    );
  }

  if (normalized.includes("_wfopen") && hasAny(normalized, ["failed", "cannot", "error"])) {
    return new AppError(
      "INVALID_INPUT",
      withDetail(
        "Engine failed to open a required file path. Ensure project/input/output/model paths are accessible and ASCII-only.",
        detail
      )
    );
  }

  if (hasAny(normalized, ["permission denied", "access is denied"])) {
    return new AppError(
      "OUTPUT_WRITE_FAILED",
      withDetail("Engine cannot read or write required files due to permissions.", detail)
    );
  }

  if (hasAny(normalized, ["failed to open", "no such file or directory", "cannot find the file"])) {
    return new AppError(
      "INVALID_INPUT",
      withDetail("Engine could not find or open required input/model/output files. Verify all paths exist.", detail)
    );
  }

  if (
    normalized.includes("vkcreateinstance")
    || normalized.includes("no suitable physical device")
    || (normalized.includes("vulkan") && hasAny(normalized, ["failed", "error"]))
  ) {
    return new AppError(
      "PROCESS_EXIT_NON_ZERO",
      withDetail("Engine failed to initialize Vulkan/GPU runtime. Check graphics driver and Vulkan support.", detail)
    );
  }

  return new AppError(
    "PROCESS_EXIT_NON_ZERO",
    withDetail(`Engine exited with code ${exitCode ?? "unknown"}.`, detail)
  );
}