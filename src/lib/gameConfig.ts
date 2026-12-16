// Defaults for the tunable knobs. The live values sit in the Redis hash `nw:cfg`
// and override these without a deploy. Keep in sync with the defaults in src/lua/tap.lua.

export type GameConfig = {
  flushMs: number;
  pollMs: number;
  maxPerBatch: number;
  minIntervalMs: number;
  deviceCap: number;
  ipCap: number;
  paused: number;
};

export const DEFAULT_CONFIG: GameConfig = {
  flushMs: 3000,
  pollMs: 3000,
  maxPerBatch: 50,
  minIntervalMs: 1000,
  deviceCap: 5000,
  // High on purpose: Malaysian mobile networks share one public IP across many phones (CGNAT).
  ipCap: 250000,
  paused: 0,
};

/** Client ignores taps beyond this many per second. */
export const CLIENT_MAX_TAPS_PER_SEC = 20;
