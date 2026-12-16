import { describe, expect, it } from "vitest";
import {
  formatCountdown,
  formatWeekCountdown,
  msUntilMytMidnight,
  msUntilWeekReset,
  mytDay,
  mytLastWeek,
  mytWeek,
  mytYesterday,
} from "./mytDay";

describe("mytDay", () => {
  it("is still the same MYT day one second before 16:00 UTC", () => {
    expect(mytDay(new Date("2026-12-16T15:59:59Z"))).toBe("2026-12-16");
  });
  it("rolls over at 16:00 UTC (00:00 MYT)", () => {
    expect(mytDay(new Date("2026-12-16T16:00:00Z"))).toBe("2026-12-17");
  });
  it("differs from the UTC date in the early MYT morning", () => {
    const d = new Date("2026-12-31T17:30:00Z"); // 01:30 MYT on 1 Jan
    expect(d.toISOString().slice(0, 10)).toBe("2026-12-31");
    expect(mytDay(d)).toBe("2027-01-01");
  });
  it("gives yesterday in MYT", () => {
    expect(mytYesterday(new Date("2027-03-01T01:00:00Z"))).toBe("2027-02-28");
  });
});

describe("msUntilMytMidnight", () => {
  it("is one second before midnight MYT", () => {
    expect(msUntilMytMidnight(new Date("2026-12-16T15:59:59Z"))).toBe(1000);
  });
  it("is a full day exactly at midnight MYT", () => {
    expect(msUntilMytMidnight(new Date("2026-12-16T16:00:00Z"))).toBe(24 * 3600 * 1000);
  });
  it("is 16h at 00:00 UTC (08:00 MYT)", () => {
    expect(msUntilMytMidnight(new Date("2026-12-16T00:00:00Z"))).toBe(16 * 3600 * 1000);
  });
});

describe("formatCountdown", () => {
  it("pads", () => {
    expect(formatCountdown((6 * 3600 + 12 * 60 + 44) * 1000 + 500)).toBe("06:12:44");
  });
  it("never goes negative", () => {
    expect(formatCountdown(-5)).toBe("00:00:00");
  });
});

describe("mytWeek", () => {
  it("starts on Monday 00:00 MYT", () => {
    // Mon 21 Dec 2026 00:00 MYT = Sun 20 Dec 16:00 UTC
    expect(mytWeek(new Date("2026-12-20T15:59:59Z"))).toBe("2026-12-14");
    expect(mytWeek(new Date("2026-12-20T16:00:00Z"))).toBe("2026-12-21");
  });
  it("is the same id all week", () => {
    expect(mytWeek(new Date("2026-12-16T04:00:00Z"))).toBe("2026-12-14"); // Wed
    expect(mytWeek(new Date("2026-12-14T00:00:00Z"))).toBe("2026-12-14"); // Mon 08:00 MYT
  });
  it("crosses the year", () => {
    expect(mytWeek(new Date("2027-01-01T04:00:00Z"))).toBe("2026-12-28");
    expect(mytLastWeek(new Date("2027-01-01T04:00:00Z"))).toBe("2026-12-21");
  });
  it("counts down to Monday 00:00 MYT", () => {
    expect(msUntilWeekReset(new Date("2026-12-20T15:59:59Z"))).toBe(1000);
    expect(msUntilWeekReset(new Date("2026-12-20T16:00:00Z"))).toBe(7 * 24 * 3600 * 1000);
  });
  it("formats days then hours", () => {
    expect(formatWeekCountdown((3 * 24 * 3600 + 4 * 3600 + 12 * 60 + 9) * 1000)).toBe("3 hari 04:12");
    expect(formatWeekCountdown((5 * 3600 + 1) * 1000)).toBe("05:00:01");
  });
});
