import { describe, expect, it } from "vitest";
import { parseWaifu2xLog } from "../../src/main/engines/waifu2x/parser";

describe("parseWaifu2xLog", () => {
  it("parses decimal percentage correctly", () => {
    const parsed = parseWaifu2xLog("12.34% 1/1");
    expect(parsed?.progress).toBe(12.34);
  });

  it("parses integer percentage correctly", () => {
    const parsed = parseWaifu2xLog("98% done");
    expect(parsed?.progress).toBe(98);
  });
});
