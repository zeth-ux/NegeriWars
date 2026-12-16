import "server-only";

// Free first line against tap spam: remember when each device last sent a batch on this
// function instance and refuse a second one too soon, before any Redis command is billed.
// Not global (each instance has its own memory); the Lua script stays the real limit.
const last = new Map<string, number>();
const MAX_KEYS = 20_000;

export function tooSoon(key: string, minMs: number, now = Date.now()): boolean {
  const prev = last.get(key);
  if (prev !== undefined && now - prev < minMs) return true;
  last.delete(key); // re-insert so the Map stays roughly oldest-first
  last.set(key, now);
  if (last.size > MAX_KEYS) {
    let drop = MAX_KEYS / 2;
    for (const k of last.keys()) {
      last.delete(k);
      if (--drop <= 0) break;
    }
  }
  return false;
}
