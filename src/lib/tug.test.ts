import { describe, expect, it } from "vitest";
import { emptyBoard } from "./board";
import { decayMomentum, emptyMomentum, knotTarget, leaningTo, pulls, ringAngle, updateMomentum } from "./tug";

describe("tug ring", () => {
  it("keeps the knot centred when nobody has tapped", () => {
    const k = knotTarget(pulls(emptyBoard(), emptyMomentum()));
    expect(Math.hypot(k.x, k.y)).toBeCloseTo(0);
  });

  it("pulls toward a state that is far ahead", () => {
    const b = { ...emptyBoard(), PLS: 1000 }; // PLS stake is at the top (angle 0)
    const ps = pulls(b, emptyMomentum());
    const k = knotTarget(ps);
    expect(k.y).toBeLessThan(-0.5);
    expect(Math.abs(k.x)).toBeLessThan(1e-9);
    expect(leaningTo(ps, k)).toBe("PLS");
  });

  it("never leaves the ring", () => {
    const k = knotTarget(pulls({ ...emptyBoard(), SBH: 9e9 }, emptyMomentum()));
    expect(Math.hypot(k.x, k.y)).toBeLessThanOrEqual(0.78 + 1e-9);
  });

  it("lets a surge pull against a bigger total", () => {
    const b = { ...emptyBoard(), PLS: 1000, SGR: 1000 };
    let m = emptyMomentum();
    m = updateMomentum(m, b, { ...b, SGR: 1300 }, 3);
    expect(m.SGR).toBeGreaterThan(0);
    const k = knotTarget(pulls({ ...b, SGR: 1300 }, m));
    const toSgr = Math.sin(ringAngle("SGR")) * k.x - Math.cos(ringAngle("SGR")) * k.y;
    expect(toSgr).toBeGreaterThan(0);
  });

  it("decays momentum", () => {
    const m = { ...emptyMomentum(), KTN: 10 };
    expect(decayMomentum(m, 15).KTN).toBeCloseTo(10 / Math.E);
  });
});
