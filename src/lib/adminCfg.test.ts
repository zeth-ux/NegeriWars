import { describe, expect, it } from "vitest";
import { CfgPatch, PRESETS, checkPatch, mergeCfg } from "./adminCfg";
import { DEFAULT_CONFIG } from "./gameConfig";

describe("admin config", () => {
  it("merges Redis strings over the defaults and ignores junk", () => {
    expect(mergeCfg({ flushMs: "8000", paused: "1", ipCap: "abc", other: "9" })).toEqual({ ...DEFAULT_CONFIG, flushMs: 8000, paused: 1 });
    expect(mergeCfg(null)).toEqual(DEFAULT_CONFIG);
  });

  it("only accepts known knobs inside their ranges", () => {
    expect(CfgPatch.safeParse({ paused: 1 }).success).toBe(true);
    expect(CfgPatch.safeParse({ paused: 2 }).success).toBe(false);
    expect(CfgPatch.safeParse({ flushMs: 10 }).success).toBe(false);
    expect(CfgPatch.safeParse({ flushMs: 2500.5 }).success).toBe(false);
    expect(CfgPatch.safeParse({ ttl: 5 }).success).toBe(false);
    expect(CfgPatch.safeParse({ deviceCap: "5000" }).success).toBe(false);
  });

  it("refuses a change that would turn every batch away", () => {
    expect(checkPatch(DEFAULT_CONFIG, { flushMs: 1000, minIntervalMs: 2000 })).toMatch(/minIntervalMs/);
    expect(checkPatch(DEFAULT_CONFIG, { flushMs: 8000, maxPerBatch: 160 })).toBeNull();
  });

  it("refuses a batch too small for the flush interval (fast taps would pile up)", () => {
    expect(checkPatch(DEFAULT_CONFIG, { flushMs: 15000 })).toMatch(/maxPerBatch mesti ≥ 180/);
    expect(checkPatch(DEFAULT_CONFIG, { maxPerBatch: 20 })).toMatch(/maxPerBatch/);
    expect(checkPatch(DEFAULT_CONFIG, { flushMs: 15000, maxPerBatch: 300 })).toBeNull();
  });

  it("presets are all valid", () => {
    for (const p of PRESETS) {
      expect(CfgPatch.safeParse(p.patch).success).toBe(true);
      expect(checkPatch(DEFAULT_CONFIG, p.patch)).toBeNull();
      // Room for 20 taps/s (the client's own limit) over a whole flush.
      expect(p.patch.maxPerBatch).toBeGreaterThanOrEqual(((p.patch.flushMs ?? 0) / 1000) * 20);
    }
  });
});
