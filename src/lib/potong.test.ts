import { describe, expect, it } from "vitest";
import { toBoard } from "./board";
import { potong, potongLine } from "./potong";

const b = (...kv: (string | number)[]) => toBoard(kv.map(String));

describe("potong", () => {
  it("sees my state passing another", () => {
    expect(potong(b("KDH", 90, "SBH", 100), b("KDH", 120, "SBH", 110), "KDH")).toEqual({ kind: "gain", other: "SBH" });
  });
  it("sees another state passing mine", () => {
    expect(potong(b("KDH", 100, "SBH", 90), b("KDH", 110, "SBH", 130), "KDH")).toEqual({ kind: "lost", other: "SBH" });
  });
  it("ignores the first board and states on zero", () => {
    expect(potong(null, b("KDH", 5), "KDH")).toBeNull();
    expect(potong(b(), b("KDH", 5), "KDH")).toBeNull();
    // first real read after the empty placeholder board: no fake overtakes
    expect(potong(b(), b("KDH", 50, "SBH", 900, "PHG", 10), "KDH")).toBeNull();
  });
  it("does not count a state that was already behind", () => {
    expect(potong(b("KDH", 200, "SBH", 100), b("KDH", 300, "SBH", 150), "KDH")).toBeNull();
  });
  it("reports the biggest state passed, and a gain over a loss", () => {
    const prev = b("KDH", 100, "SBH", 120, "PHG", 150, "JHR", 90);
    const now = b("KDH", 200, "SBH", 130, "PHG", 160, "JHR", 210);
    expect(potong(prev, now, "KDH")).toEqual({ kind: "gain", other: "PHG" });
  });
  it("words the brag line", () => {
    expect(potongLine("Kedah", "Sabah", 3)).toBe("Kedah potong Sabah, naik ke #3! 🔥");
    expect(potongLine("Kedah", "Sabah", 1)).toContain("#1");
  });
});
