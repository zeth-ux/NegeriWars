import { describe, expect, it } from "vitest";
import { formatCountdown, msUntilMytMidnight, mytDay, mytYesterday } from "./mytDay";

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
