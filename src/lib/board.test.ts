import { describe, expect, it } from "vitest";
import { emptyBoard, gapAbove, rankBoard, toBoard } from "./board";

describe("toBoard", () => {
  it("fills all 16 codes and reads a flat Redis array", () => {
    const b = toBoard(["KTN", "37", "SBH", 5, "XXX", 999]);
    expect(Object.keys(b)).toHaveLength(16);
    expect(b.KTN).toBe(37);
    expect(b.SBH).toBe(5);
    expect(b.JHR).toBe(0);
    expect("XXX" in b).toBe(false);
  });
  it("reads an object and ignores junk", () => {
    const b = toBoard({ PLS: "12", KUL: "nope", PNG: -4 });
    expect(b.PLS).toBe(12);
    expect(b.KUL).toBe(0);
    expect(b.PNG).toBe(0);
  });
  it("handles null", () => {
    expect(toBoard(null)).toEqual(emptyBoard());
  });
});

describe("rankBoard", () => {
  it("sorts high to low and shares ranks on ties", () => {
    const rows = rankBoard({ ...emptyBoard(), KTN: 10, JHR: 10, SBH: 20 });
    expect(rows[0]).toEqual({ code: "SBH", total: 20, rank: 1 });
    expect(rows[1]).toEqual({ code: "JHR", total: 10, rank: 2 });
    expect(rows[2]).toEqual({ code: "KTN", total: 10, rank: 2 });
    expect(rows[3].rank).toBe(4);
    expect(rows).toHaveLength(16);
  });
});

describe("gapAbove", () => {
  it("is null for the leader", () => {
    const rows = rankBoard({ ...emptyBoard(), KTN: 10 });
    expect(gapAbove(rows, "KTN")).toBeNull();
  });
  it("counts taps needed to pass the state above", () => {
    const rows = rankBoard({ ...emptyBoard(), JHR: 50, KTN: 40 });
    expect(gapAbove(rows, "KTN")).toEqual({ above: "JHR", gap: 11 });
  });
  it("skips states tied with you", () => {
    const rows = rankBoard({ ...emptyBoard(), SBH: 30, JHR: 10, KTN: 10 });
    expect(gapAbove(rows, "KTN")).toEqual({ above: "SBH", gap: 21 });
  });
});
