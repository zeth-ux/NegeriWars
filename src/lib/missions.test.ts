import { describe, expect, it } from "vitest";
import { ALL_MISSIONS, checkMissions, dayBefore, missionsFor, parseMissions, rollDay } from "./missions";

describe("daily missions", () => {
  it("picks one tap, one combo and one extra goal, the same all day", () => {
    const m = missionsFor("2026-12-16");
    expect(m).toHaveLength(3);
    expect(m[0].id).toMatch(/^tap/);
    expect(m[1].id).toMatch(/^c\d/);
    expect(["share", "map50", "potong"]).toContain(m[2].id);
    expect(missionsFor("2026-12-16")).toEqual(m);
    // the set changes from day to day (not always the same three)
    const sets = new Set(Array.from({ length: 14 }, (_, i) => missionsFor(`2026-12-${String(i + 1).padStart(2, "0")}`).map((x) => x.id).join()));
    expect(sets.size).toBeGreaterThan(3);
  });

  it("counts days back across months and years", () => {
    expect(dayBefore("2026-12-01")).toBe("2026-11-30");
    expect(dayBefore("2027-01-01")).toBe("2026-12-31");
  });

  it("finishes missions once and builds a streak over back-to-back days", () => {
    const day1 = "2026-12-16";
    const s = parseMissions(null, day1);
    s.counts = { taps: 5000, combo: 500, shares: 1, mapTaps: 100, potong: 1 };
    const r1 = checkMissions(s, false);
    expect(r1.finished).toHaveLength(3);
    expect(r1.full).toBe(true);
    expect(s.streak).toBe(1);
    expect(checkMissions(s, false).finished).toHaveLength(0);

    const s2 = rollDay(s, "2026-12-17");
    expect(s2.done).toEqual([]);
    s2.counts = { taps: 5000, combo: 500, shares: 1, mapTaps: 100, potong: 1 };
    checkMissions(s2, false);
    expect(s2.streak).toBe(2);

    // skipping a day loses the streak
    expect(rollDay(s2, "2026-12-19").streak).toBe(0);
  });

  it("the potong mission also counts while your state is #1", () => {
    const potong = ALL_MISSIONS.find((m) => m.id === "potong")!;
    expect(potong.have({ taps: 0, combo: 0, shares: 0, mapTaps: 0, potong: 0 }, true)).toBe(1);
  });

  it("survives junk in storage", () => {
    const s = parseMissions('{"day":"x","counts":{"taps":-5},"streak":"9"}', "2026-12-16");
    expect(s).toEqual({ day: "2026-12-16", counts: { taps: 0, combo: 0, shares: 0, mapTaps: 0, potong: 0 }, done: [], streak: 0, lastFull: "" });
    expect(parseMissions("not json", "2026-12-16").day).toBe("2026-12-16");
  });
});
