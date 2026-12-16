import { beforeEach, describe, expect, it } from "vitest";
import { parseTapReply } from "@/lib/api";
import { FakeRedis } from "./fakeRedis";

const WEEK = "2026-12-14";
const K = { cfg: "nw:cfg", dev: "nw:dev:d1", ip: "nw:ip:i1", week: `nw:week:${WEEK}`, pl: "nw:pl:d1" };
const KEYS = [K.cfg, K.dev, K.ip, K.week, K.pl];

let r: FakeRedis;
let now: number;

function tap(state: string, n: number, keys = KEYS, admin = false) {
  const raw = r.eval("tap", keys, [state, String(n), String(now), "93600", "777600", admin ? "1" : "0"]);
  return parseTapReply(raw, WEEK);
}

beforeEach(() => {
  r = new FakeRedis();
  now = 1_000_000;
});

describe("tap.lua", () => {
  it("sets TTLs only when keys are born, and keeps counting after", () => {
    tap("KTN", 5);
    expect(r.ttl.get(K.ip)).toBe(93600);
    // pretend time passed: TTLs drop, a second batch must not reset them (saves billed commands)
    for (const k of [K.dev, K.ip, K.week, K.pl]) r.ttl.set(k, 10);
    now += 2000;
    const res = tap("KTN", 4);
    expect(res).toMatchObject({ status: "ok", accepted: 4, myWeek: 9 });
    expect(res.board.KTN).toBe(9);
    for (const k of [K.dev, K.ip, K.week, K.pl]) expect(r.ttl.get(k)).toBe(10);
    // a state's first taps this week still refresh the week key's TTL
    now += 2000;
    expect(r.eval("tap", [K.cfg, "nw:dev:d2", K.ip, K.week, "nw:pl:d2"], ["JHR", "3", String(now), "93600", "777600", "0"])).toBeTruthy();
    expect(r.ttl.get(K.week)).toBe(777600);
  });


  it("counts a batch and returns the board", () => {
    const res = tap("KTN", 37);
    expect(res).toMatchObject({ status: "ok", accepted: 37, myWeek: 37, myState: "KTN", flushMs: 3000, pollMs: 3000 });
    expect(res.board.KTN).toBe(37);
    expect(res.board.JHR).toBe(0);
    expect(r.ttl.get(K.week)).toBe(777600);
    expect(r.ttl.get(K.pl)).toBe(777600);
    expect(r.ttl.get(K.dev)).toBe(93600);
  });

  it("clamps to maxPerBatch", () => {
    expect(tap("KTN", 500).accepted).toBe(50);
  });

  it("rejects batches closer than minIntervalMs", () => {
    tap("KTN", 5);
    now += 500;
    expect(tap("KTN", 5)).toMatchObject({ status: "slow", accepted: 0, myWeek: 5 });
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
    expect(tap("SBH", 50, [K.cfg, "nw:dev:d2", K.ip, K.week, "nw:pl:d2"]).accepted).toBe(20);
  });

  it("pauses with the kill switch", () => {
    r.call("HSET", [K.cfg, "paused", "1"]);
    expect(tap("KTN", 5)).toMatchObject({ status: "paused", accepted: 0 });
    expect(r.data.has(K.week)).toBe(false);
  });

  it("allows one switch a week, restarts the personal count, keeps the cap count", () => {
    r.call("HSET", [K.cfg, "deviceCap", "70"]);
    tap("KTN", 50);
    now += 1000;
    const sw = tap("SBH", 50);
    expect(sw).toMatchObject({ status: "ok", accepted: 20, myWeek: 20, myState: "SBH" });
    expect(sw.board).toMatchObject({ KTN: 50, SBH: 20 });
    now += 1000;
    expect(tap("JHR", 5)).toMatchObject({ status: "switch_denied", accepted: 0, myState: "SBH" });
  });

  it("keeps the weekly count when a new day starts the daily cap over", () => {
    r.call("HSET", [K.cfg, "deviceCap", "50"]);
    tap("KTN", 50);
    now += 1000;
    expect(tap("KTN", 5).status).toBe("capped");
    // Next day: fresh device/ip keys, same week + player keys.
    now += 1000;
    const next = tap("KTN", 30, [K.cfg, "nw:dev:d1:day2", "nw:ip:i1:day2", K.week, K.pl]);
    expect(next).toMatchObject({ status: "ok", accepted: 30, myWeek: 80 });
    expect(next.board.KTN).toBe(80);
  });

  it("lets the admin switch as often as they like", () => {
    for (const st of ["SBH", "JHR", "KTN", "SBH"]) {
      now += 2000;
      expect(tap(st, 3, KEYS, true)).toMatchObject({ status: "ok", myState: st, myWeek: 3 });
    }
    expect(r.call("HGET", [K.pl, "switches"])).toBe("3");
    // the daily cap still applies to the admin
    expect(r.call("HGET", [K.dev, "n"])).toBe("12");
  });

  it("still allows only one switch on a later day of the week", () => {
    tap("KTN", 5);
    now += 1000;
    tap("SBH", 5);
    now += 1000;
    expect(tap("JHR", 5, [K.cfg, "nw:dev:d1:day2", "nw:ip:i1:day2", K.week, K.pl]).status).toBe("switch_denied");
  });

  it("uses live config knobs", () => {
    r.call("HSET", [K.cfg, "flushMs", "4000", "pollMs", "8000"]);
    expect(tap("KTN", 1)).toMatchObject({ flushMs: 4000, pollMs: 8000, maxPerBatch: 50 });
  });

  it("tells the client the live batch size and takes a bigger batch when it's raised", () => {
    r.call("HSET", [K.cfg, "flushMs", "15000", "maxPerBatch", "300"]);
    const res = tap("KTN", 250);
    expect(res).toMatchObject({ status: "ok", accepted: 250, maxPerBatch: 300 });
  });
});

describe("board.lua", () => {
  const LAST = "2026-12-07";
  const BK = [K.week, K.cfg, `nw:week:${LAST}`, "nw:hist"];
  const board = () => r.eval("board", BK, [LAST]) as unknown[];

  it("returns the week hash and config", () => {
    r.call("HSET", [K.week, "KTN", "9"]);
    r.call("HSET", [K.cfg, "pollMs", "5000"]);
    expect(board().slice(0, 3)).toEqual([["KTN", "9"], "5000", null]);
  });

  it("freezes last week's winner into history, once", () => {
    r.call("HSET", [BK[2], "JHR", "500", "SBH", "900", "KDH", "10"]);
    expect(board()[3]).toBe("SBH:900");
    expect(r.call("HGET", ["nw:hist", LAST])).toBe("SBH:900");
    // later changes to the old week can't move the crown
    r.call("HSET", [BK[2], "JHR", "99999"]);
    expect(board()[3]).toBe("SBH:900");
  });

  it("breaks ties by code", () => {
    r.call("HSET", [BK[2], "SBH", "50", "JHR", "50"]);
    expect(board()[3]).toBe("JHR:50");
  });

  it("records an empty week as no winner", () => {
    expect(board()[3]).toBe("-:0");
  });
});
