import { describe, expect, it } from "vitest";
import { rankBoard, toBoard } from "./board";
import { crownTally, parseHist, weekLabel } from "./hist";
import { parseRallyCode, rallyText } from "./rally";

describe("rally links", () => {
  it("parses state codes from the path", () => {
    expect(parseRallyCode("kdh")).toBe("KDH");
    expect(parseRallyCode("KUL")).toBe("KUL");
    expect(parseRallyCode("xyz")).toBeNull();
    expect(parseRallyCode("%3Cscript")).toBeNull();
  });

  it("writes a message that fits the state's spot on the board", () => {
    const rows = rankBoard(toBoard(["PHG", "500", "KDH", "300", "SBH", "350"]));
    expect(rallyText("KDH", rows)).toContain("#3");
    expect(rallyText("KDH", rows)).toContain("51 tap lagi potong Sabah");
    expect(rallyText("PHG", rows)).toContain("nombor 1");
    expect(rallyText("PHG", rows)).toContain("150 tap");
    expect(rallyText("JHR", rows)).toContain("belum start");
  });
});

describe("hall of champions", () => {
  const raw = ["2026-11-30", "SGR:900", "2026-12-07", "PHG:1200", "2026-11-23", "-:0", "2026-11-16", "SGR:50", "junk", "X:1"];
  it("parses history newest first and skips empty weeks", () => {
    expect(parseHist(raw).map((c) => c.week)).toEqual(["2026-12-07", "2026-11-30", "2026-11-16"]);
    expect(parseHist(null)).toEqual([]);
  });
  it("counts crowns per state", () => {
    expect(crownTally(parseHist(raw))).toEqual([
      { state: "SGR", crowns: 2, last: "2026-11-30" },
      { state: "PHG", crowns: 1, last: "2026-12-07" },
    ]);
  });
  it("labels weeks in Malay", () => {
    expect(weekLabel("2026-12-07")).toBe("7–13 Dis 2026");
    expect(weekLabel("2026-11-30")).toBe("30 Nov – 6 Dis 2026");
    expect(weekLabel("2026-12-28")).toBe("28 Dis 2026 – 3 Jan 2027");
  });
});
