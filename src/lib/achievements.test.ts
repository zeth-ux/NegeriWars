import { describe, expect, it } from "vitest";
import { addDay, emptyStats, evaluate, gearUnlocked, milestoneLevel, parseStats, type Ctx } from "./achievements";

const ctx: Ctx = { rank: 5, mapShare: 0.05, hour: 14, msToReset: 3 * 86_400_000 };

describe("achievements", () => {
  it("unlocks tap badges once, in order", () => {
    const s = emptyStats();
    s.taps = 1;
    expect(evaluate(s, ctx).map((b) => b.id)).toEqual(["first"]);
    expect(evaluate(s, ctx)).toEqual([]);
    s.taps = 1_000;
    expect(evaluate(s, ctx).map((b) => b.id)).toEqual(["t100", "t1k"]);
    expect(gearUnlocked(s)).toEqual(["hat"]);
  });

  it("unlocks situational badges from the context", () => {
    const s = emptyStats();
    const ids = evaluate(s, { rank: 1, mapShare: 0.3, hour: 2, msToReset: 60_000 }).map((b) => b.id);
    expect(ids).toEqual(["top1", "map25", "night", "last"]);
    expect(gearUnlocked(s)).toEqual(["garland"]);
  });

  it("counts each day once and keeps the newest 60", () => {
    const s = emptyStats();
    expect(addDay(s, "2026-12-01")).toBe(true);
    expect(addDay(s, "2026-12-01")).toBe(false);
    for (let i = 0; i < 70; i++) addDay(s, `2027-01-${String(i).padStart(2, "0")}`);
    expect(s.days.length).toBe(60);
  });

  it("parses stored stats and ignores junk", () => {
    expect(parseStats("not json")).toEqual(emptyStats());
    const s = parseStats(JSON.stringify({ taps: 12.7, bestCombo: -3, days: ["2026-12-16", "bad"], unlocked: { first: 5, fake: 1 } }));
    expect(s.taps).toBe(12);
    expect(s.bestCombo).toBe(0);
    expect(s.days).toEqual(["2026-12-16"]);
    expect(s.unlocked).toEqual({ first: 5 });
  });

  it("finds milestone levels", () => {
    expect(milestoneLevel(0)).toBe(0);
    expect(milestoneLevel(999)).toBe(0);
    expect(milestoneLevel(1_000)).toBe(1);
    expect(milestoneLevel(10_500)).toBe(3);
    expect(milestoneLevel(1e12)).toBe(10);
  });
});
