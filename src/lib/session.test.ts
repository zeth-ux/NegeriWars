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
