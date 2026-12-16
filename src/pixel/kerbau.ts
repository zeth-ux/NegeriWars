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

export const KERBAU_PALETTE: Record<string, string> = {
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
const FRAMES: Record<KerbauFrame, string[]> = {
  idle: build([]),
  blink: build(BLINK),
  moo: build(MOO),
  happy: build(HAPPY),
};

/** A kerbau frame with the bandana in the given colours. */
export function kerbau(frame: KerbauFrame, bandana = "#e8173f", bandanaShade = "#a10f2b"): Grid {
  return fromRows(FRAMES[frame], { ...KERBAU_PALETTE, B: bandana, b: bandanaShade });
}

export const KERBAU_SIZE = { w: 32, h: LEFT.length };
