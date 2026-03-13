export function parseRealesrganLog(line: string): { progress?: number; message?: string } | null {
  const trimmed = line.trim();
  if (!trimmed) {
    return null;
  }
  return { message: trimmed };
}
