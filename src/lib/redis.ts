import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { Redis } from "@upstash/redis";

let client: Redis | null = null;

export class NotConfiguredError extends Error {}

export function redis(): Redis {
  if (client) return client;
  // Vercel's Upstash Marketplace integration injects KV_REST_API_*; a manual setup uses UPSTASH_REDIS_REST_*.
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw new NotConfiguredError("UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN missing");
  // Raw strings back; we parse numbers ourselves.
  client = new Redis({ url, token, automaticDeserialization: false });
  return client;
}

const prefix = () => process.env.NW_KEY_PREFIX ?? "dev:";

export const keys = {
  cfg: () => `${prefix()}nw:cfg`,
  week: (week: string) => `${prefix()}nw:week:${week}`,
  /** lastWeek -> "CODE:total", kept forever (tiny). */
  hist: () => `${prefix()}nw:hist`,
  player: (week: string, deviceId: string) => `${prefix()}nw:pl:${week}:${deviceId}`,
  dev: (day: string, deviceId: string) => `${prefix()}nw:dev:${day}:${deviceId}`,
  ip: (day: string, ipHash: string) => `${prefix()}nw:ip:${day}:${ipHash}`,
};

export const TTL = {
  device: 26 * 60 * 60,
  week: 9 * 24 * 60 * 60, // a week plus slack for the late finalize cron
};

// Lua sources ship with the functions via outputFileTracingIncludes in next.config.ts.
const luaCache = new Map<string, string>();
export function lua(name: "tap" | "board"): string {
  let src = luaCache.get(name);
  if (!src) {
    src = readFileSync(path.join(process.cwd(), "src", "lua", `${name}.lua`), "utf8");
    luaCache.set(name, src);
  }
  return src;
}
