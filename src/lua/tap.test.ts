import { beforeEach, describe, expect, it } from "vitest";
import { parseTapReply } from "@/lib/api";
import { FakeRedis } from "./fakeRedis";

const DAY = "2026-12-16";
const K = { cfg: "nw:cfg", dev: "nw:dev:d1", ip: "nw:ip:i1", day: `nw:day:${DAY}` };
const KEYS = [K.cfg, K.dev, K.ip, K.day];

let r: FakeRedis;
let now: number;

function tap(state: string, n: number, keys = KEYS) {
  const raw = r.eval("tap", keys, [state, String(n), String(now), "93600", "259200"]);
  return parseTapReply(raw, DAY);
}

beforeEach(() => {
  r = new FakeRedis();
  now = 1_000_000;
});

describe("tap.lua", () => {
  it("counts a batch and returns the board", () => {
    const res = tap("KTN", 37);
    expect(res).toMatchObject({ status: "ok", accepted: 37, myToday: 37, myState: "KTN", flushMs: 2000, pollMs: 3000 });
    expect(res.board.KTN).toBe(37);
    expect(res.board.JHR).toBe(0);
    expect(r.ttl.get(K.day)).toBe(259200);
    expect(r.ttl.get(K.dev)).toBe(93600);
  });

  it("clamps to maxPerBatch", () => {
    expect(tap("KTN", 500).accepted).toBe(50);
  });

  it("rejects batches closer than minIntervalMs", () => {
    tap("KTN", 5);
    now += 500;
    expect(tap("KTN", 5)).toMatchObject({ status: "slow", accepted: 0, myToday: 5 });
    now += 600;
    expect(tap("KTN", 5).status).toBe("ok");
  });

  it("caps per device", () => {
    r.call("HSET", [K.cfg, "deviceCap", "60"]);
    expect(tap("KTN", 50).accepted).toBe(50);
    now += 1000;
    expect(tap("KTN", 50).accepted).toBe(10);
    now += 1000;
    expect(tap("KTN", 50)).toMatchObject({ status: "capped", accepted: 0 });
  });

  it("caps per IP across devices", () => {
    r.call("HSET", [K.cfg, "ipCap", "70"]);
    expect(tap("KTN", 50).accepted).toBe(50);
    expect(tap("SBH", 50, [K.cfg, "nw:dev:d2", K.ip, K.day]).accepted).toBe(20);
  });

  it("pauses with the kill switch", () => {
    r.call("HSET", [K.cfg, "paused", "1"]);
    expect(tap("KTN", 5)).toMatchObject({ status: "paused", accepted: 0 });
    expect(r.data.has(K.day)).toBe(false);
  });

  it("allows one switch a day, restarts the personal count, keeps the cap count", () => {
    r.call("HSET", [K.cfg, "deviceCap", "70"]);
    tap("KTN", 50);
    now += 1000;
    const sw = tap("SBH", 50);
    expect(sw).toMatchObject({ status: "ok", accepted: 20, myToday: 20, myState: "SBH" });
    expect(sw.board).toMatchObject({ KTN: 50, SBH: 20 });
    now += 1000;
    expect(tap("JHR", 5)).toMatchObject({ status: "switch_denied", accepted: 0, myState: "SBH" });
  });

  it("uses live config knobs", () => {
    r.call("HSET", [K.cfg, "flushMs", "4000", "pollMs", "8000"]);
    expect(tap("KTN", 1)).toMatchObject({ flushMs: 4000, pollMs: 8000 });
  });
});

describe("board.lua", () => {
  it("returns the day hash and config", () => {
    r.call("HSET", [K.day, "KTN", "9"]);
    r.call("HSET", [K.cfg, "pollMs", "5000"]);
    expect(r.eval("board", [K.day, K.cfg], [])).toEqual([["KTN", "9"], "5000", null]);
  });
});
