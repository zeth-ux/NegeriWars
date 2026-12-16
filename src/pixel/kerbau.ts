// The Negeri Wars mascot: a chibi kerbau (water buffalo). Original pixel art, drawn here.
// Left half is hand-placed; the right half is mirrored so the face stays symmetric.
// 'B'/'b' are the bandana: swapped for the player's state colour at runtime.
import { fromRows, type Grid } from "./grid";

const LEFT = [
  "................",
  ".oo.............",
  "oHHo............",
  "oHHo............",
  "ohHHo...........",
  "ohHHHo.....ooooo",
  ".ohhHHHoooLLLLLL",
  "..ohhhHHHhGLLLLL",
  "...oohhhhGGGLLLL",
  "..ooooogGGGGGGGL",
  ".oNNnggoGGGGGGGG",
  "..oogggoGGGGGGGG",
  ".......oGGEEGGGG",
  ".......oGEWWEGGG",
  ".......oGEWEEGGG",
  ".......oGEEEEGGG",
  ".......oGGEEGGGG",
  ".......oPPGnnnnn",
  ".......oGGnNNNNN",
  ".......oGnNNNKKN",
  ".......oGnNNNNNN",
  ".......oGnNNNMNM",
  "...oooggognnnnnn",
  "..oGGGGGGGoooooo",
  ".oGLLGGGGBBBBBBB",
  ".oGLGGGGGbBBBBBB",
  ".oGGGGGGGGbBBBBB",
  ".oGGGGGGGGGbBBoo",
  ".oGGGGGGGGGGboYY",
  ".oGGGGGGGGGGGoyY",
  ".oGGGGGGGGGGGGoo",
  "..oooooooooooooo",
];

/** Overrides on the left half for other frames: [row, startCol, text]. */
type Patch = [number, number, string][];

const BLINK: Patch = [
  [12, 9, "GGGG"],
  [13, 9, "GGGG"],
  [14, 9, "oooo"],
  [15, 9, "GGGG"],
  [16, 9, "GGGG"],
];
const MOO: Patch = [
  [20, 13, "NoN"],
  [21, 13, "oMM"],
  [22, 13, "oTT"],
];
const HAPPY: Patch = [
  [12, 9, "GGGG"],
  [13, 9, "GooG"],
  [14, 9, "oGGo"],
  [15, 9, "GGGG"],
  [16, 9, "GGGG"],
];

// Gear, unlocked by badges. Patches on the left half like the frames, so they mirror too.
const HAT: Patch = [
  [0, 14, "oo"],
  [1, 12, "ooSS"],
  [2, 10, "ooSSsS"],
  [3, 8, "ooSsSSsS"],
  [4, 6, "ooRRRRRRRR"],
  [5, 3, "oooSSSSSSSSSS"],
  [6, 2, "oSSsSSsSSsSSSS"],
  [7, 3, "ooooooooooooo"],
];
const SHADES: Patch = [
  [11, 8, "oooooooo"],
  [12, 8, "oEEEEEoo"],
  [13, 8, "oEQEEEoG"],
  [14, 8, "oEEQEEoG"],
  [15, 8, "GoooooGG"],
];
const GARLAND: Patch = [
  [23, 2, "oFFyFFwwFFyFFw"],
  [24, 1, "oFFfyFFfwwFFfyF"],
  [25, 2, "offggffgffggff"],
];
const GEAR_PATCH = { hat: HAT, shades: SHADES, garland: GARLAND } as const;
export type KerbauGear = keyof typeof GEAR_PATCH;

export const KERBAU_PALETTE: Record<string, string> = {
  S: "#e8c170",
  s: "#b8893c",
  R: "#c2362f",
  Q: "#8fa3ff",
  F: "#ff8fb1",
  f: "#e0577f",
  w: "#fff6e0",
  o: "#2b2233",
  G: "#7f8ba6",
  L: "#a6b2c9",
  g: "#5d6782",
  H: "#f6ead0",
  h: "#c9b07f",
  N: "#f3c6bc",
  n: "#d69d98",
  E: "#1d1726",
  W: "#ffffff",
  P: "#f28aa0",
  K: "#8b4a55",
  M: "#6b2333",
  T: "#ef6f82",
  Y: "#ffd23f",
  y: "#c98f17",
  B: "#e8173f",
  b: "#a10f2b",
};

function build(patch: Patch): string[] {
  const rows = LEFT.map((r) => r.split(""));
  for (const [y, x, text] of patch) for (let i = 0; i < text.length; i++) rows[y][x + i] = text[i];
  return rows.map((r) => r.join("") + [...r].reverse().join(""));
}

export type KerbauFrame = "idle" | "blink" | "moo" | "happy";
const FRAME_PATCH: Record<KerbauFrame, Patch> = { idle: [], blink: BLINK, moo: MOO, happy: HAPPY };
const built = new Map<string, string[]>();

/** A kerbau frame with the bandana in the given colours, wearing any unlocked gear. */
export function kerbau(frame: KerbauFrame, bandana = "#e8173f", bandanaShade = "#a10f2b", gear: readonly KerbauGear[] = []): Grid {
  const key = frame + ":" + [...gear].sort().join(",");
  let rows = built.get(key);
  if (!rows) {
    rows = build([...FRAME_PATCH[frame], ...gear.flatMap((g) => GEAR_PATCH[g])]);
    built.set(key, rows);
  }
  return fromRows(rows, { ...KERBAU_PALETTE, B: bandana, b: bandanaShade });
}

export const KERBAU_SIZE = { w: 32, h: LEFT.length };
