import { describe, expect, it } from "vitest";
import { makeSession, readSession, SESSION_TTL_MS } from "./session";
import { hashIp } from "./ip";

const SECRET = "x".repeat(32);

describe("session cookie", () => {
  it("round-trips", () => {
    const { token, payload } = makeSession(SECRET, "dev-1", 1000);
    expect(readSession(token, SECRET, 2000)).toEqual(payload);
  });
  it("rejects a tampered body", () => {
    const { token } = makeSession(SECRET, "dev-1", 1000);
    const [, mac] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ d: "dev-2", exp: 9e15 })).toString("base64url");
    expect(readSession(`${forged}.${mac}`, SECRET, 2000)).toBeNull();
  });
  it("rejects a different secret", () => {
    const { token } = makeSession(SECRET, "dev-1", 1000);
    expect(readSession(token, "y".repeat(32), 2000)).toBeNull();
  });
  it("expires", () => {
    const { token } = makeSession(SECRET, "dev-1", 0);
    expect(readSession(token, SECRET, SESSION_TTL_MS + 1)).toBeNull();
  });
  it("keeps the human-checked flag and refreshing preserves it", () => {
    const { token } = makeSession(SECRET, "dev-1", 1000, { h: 1 });
    const p = readSession(token, SECRET, 2000)!;
    expect(p.h).toBe(1);
    expect(readSession(makeSession(SECRET, p.d, 3000, { h: p.h }).token, SECRET, 4000)?.h).toBe(1);
    expect(readSession(makeSession(SECRET, "dev-1", 1000).token, SECRET, 2000)?.h).toBeUndefined();
  });
  it("can't be upgraded to human-checked without the secret", () => {
    const { token } = makeSession(SECRET, "dev-1", 1000);
    const [, mac] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ d: "dev-1", exp: 1000 + SESSION_TTL_MS, h: 1 })).toString("base64url");
    expect(readSession(`${forged}.${mac}`, SECRET, 2000)).toBeNull();
  });
  it("rejects junk", () => {
    expect(readSession(undefined, SECRET)).toBeNull();
    expect(readSession("abc", SECRET)).toBeNull();
    expect(readSession(".abc", SECRET)).toBeNull();
  });
});

describe("hashIp", () => {
  it("is stable, salted and doesn't contain the ip", () => {
    const h = hashIp("1.2.3.4", "salt");
    expect(h).toBe(hashIp("1.2.3.4", "salt"));
    expect(h).not.toBe(hashIp("1.2.3.4", "other"));
    expect(h).not.toContain("1.2.3.4");
  });
});
