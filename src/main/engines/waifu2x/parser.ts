export function parseWaifu2xLog(line: string): { progress?: number; message?: string } | null {
  const progressMatch = line.match(/(\d{1,3}(?:\.\d+)?)%/);
  if (progressMatch) {
    const parsed = Number(progressMatch[1]);
    if (!Number.isNaN(parsed)) {
      return { progress: Math.min(100, Math.max(0, parsed)), message: line.trim() };
    }
  }

  const trimmed = line.trim();
  if (!trimmed) {
    return null;
  }

  return { message: trimmed };
}
