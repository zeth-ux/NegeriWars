import { describe, expect, it } from "vitest";
import { STATE_CODES, type StateCode } from "@/config/states";
import { MAP_H, MAP_ROWS, MAP_W } from "@/config/mapGrid";
import { emptyBoard } from "./board";
import { LAMBDA, conquer, decodeRows, landShare, mapData, shares } from "./territory";

const idx = (c: StateCode) => STATE_CODES.indexOf(c);
const m = mapData();

function board(vals: Partial<Record<StateCode, number>>) {
  return { ...emptyBoard(), ...vals };
}

describe("territory map", () => {
  it("decodes the full grid with all 16 states on it", () => {
    const g = decodeRows(MAP_ROWS, MAP_W);
    expect(g.length).toBe(MAP_W * MAP_H);
    const seen = new Set([...g].filter((v) => v >= 0));
    expect(seen.size).toBe(16);
    expect(MAP_ROWS.every((r) => decodeRows([r], MAP_W).length === MAP_W)).toBe(true);
  });

  it("decodes run lengths", () => {
    expect([...decodeRows(["2.a3b"], 6)]).toEqual([-1, -1, 0, 1, 1, 1]);
  });

  it("keeps real borders when shares are equal or nobody tapped", () => {
    for (const b of [emptyBoard(), board(Object.fromEntries(STATE_CODES.map((c) => [c, 100])))]) {
      const own = conquer(m, shares(b, "total"));
      expect([...own]).toEqual([...m.home]);
    }
  });

  it("a dominant state spreads into its neighbours but not across the sea", () => {
    const own = conquer(m, shares(board({ PHG: 1000, TRG: 10, KTN: 10, JHR: 10, SBH: 10 }), "total"));
    const before = landShare(m, m.home)[idx("PHG")];
    const after = landShare(m, own)[idx("PHG")];
    expect(after).toBeGreaterThan(before * 1.5);
    // Borneo stays out of Pahang's reach at this margin
    for (let i = 0; i < own.length; i++) if (m.side[i] === 1) expect(own[i]).not.toBe(idx("PHG"));
  });

  it("push depth grows with the log of the share ratio", () => {
    expect(LAMBDA * Math.log(10)).toBeGreaterThan(LAMBDA * Math.log(2));
    const small = landShare(m, conquer(m, shares(board({ PRK: 200, KDH: 100 }), "total")))[idx("PRK")];
    const big = landShare(m, conquer(m, shares(board({ PRK: 2000, KDH: 100 }), "total")))[idx("PRK")];
    expect(big).toBeGreaterThan(small);
  });

  it("per-capita lets a small state win", () => {
    const b = board({ SGR: 7000, PLS: 2000 });
    expect(shares(b, "total")[idx("SGR")]).toBeGreaterThan(shares(b, "total")[idx("PLS")]);
    expect(shares(b, "capita")[idx("PLS")]).toBeGreaterThan(shares(b, "capita")[idx("SGR")]);
  });
});
