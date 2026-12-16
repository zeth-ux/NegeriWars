// Territory ("Peta") view: who controls each pixel of the map this week.
//
// Every state attacks every land pixel with strength  ln(share) - distance / LAMBDA,
// where distance is from the nearest pixel of its own home land (0 on home soil) plus a
// sea penalty when it has to cross between the peninsula and Borneo. The strongest wins.
// Equal shares -> everyone holds exactly their real borders. A state with k times its
// neighbour's share pushes LAMBDA * ln(k) pixels into the neighbour's land.
import { STATES, STATE_CODES, type StateCode } from "@/config/states";
import { MAP_H, MAP_ROWS, MAP_W } from "@/config/mapGrid";
import type { Board } from "./board";

export const LAMBDA = 6; // pixels of push per e-fold of share advantage
export const SEA_PENALTY = 28; // extra pixels to cross between the peninsula and Borneo
const SMOOTH = 0.03; // every state keeps a little defence even with 0 taps
const BORNEO: ReadonlySet<StateCode> = new Set(["SBH", "SWK", "LBN"]);

export type TerritoryMode = "total" | "capita";

export type MapData = {
  w: number;
  h: number;
  /** Home state index per pixel, -1 = sea. */
  home: Int8Array;
  /** Per state: distance (px) from its home land to every pixel, sea penalty included later. */
  dist: Float32Array[];
  /** 1 if the pixel is on Borneo's side of the map (by its home state), else 0. */
  side: Uint8Array;
  land: number;
};

/** Decode the run-length rows ("170." / "3j") into a grid of state indexes. */
export function decodeRows(rows: readonly string[], w: number): Int8Array {
  const out = new Int8Array(rows.length * w).fill(-1);
  rows.forEach((row, y) => {
    let x = 0;
    for (const m of row.matchAll(/(\d*)([a-p.])/g)) {
      const n = m[1] ? Number(m[1]) : 1;
      const v = m[2] === "." ? -1 : m[2].charCodeAt(0) - 97;
      out.fill(v, y * w + x, y * w + x + n);
      x += n;
    }
  });
  return out;
}

/** Two-pass chamfer distance transform from the given source pixels. */
function distanceFrom(src: (i: number) => boolean, w: number, h: number): Float32Array {
  const d = new Float32Array(w * h).fill(1e6);
  for (let i = 0; i < w * h; i++) if (src(i)) d[i] = 0;
  const D = Math.SQRT2;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let v = d[i];
      if (x > 0) v = Math.min(v, d[i - 1] + 1);
      if (y > 0) {
        v = Math.min(v, d[i - w] + 1);
        if (x > 0) v = Math.min(v, d[i - w - 1] + D);
        if (x < w - 1) v = Math.min(v, d[i - w + 1] + D);
      }
      d[i] = v;
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      let v = d[i];
      if (x < w - 1) v = Math.min(v, d[i + 1] + 1);
      if (y < h - 1) {
        v = Math.min(v, d[i + w] + 1);
        if (x < w - 1) v = Math.min(v, d[i + w + 1] + D);
        if (x > 0) v = Math.min(v, d[i + w - 1] + D);
      }
      d[i] = v;
    }
  return d;
}

export function buildMap(rows: readonly string[] = MAP_ROWS, w = MAP_W, h = MAP_H): MapData {
  const home = decodeRows(rows, w);
  const dist = STATE_CODES.map((_, s) => distanceFrom((i) => home[i] === s, w, h));
  const side = new Uint8Array(w * h);
  let land = 0;
  for (let i = 0; i < w * h; i++) {
    if (home[i] < 0) continue;
    land++;
    side[i] = BORNEO.has(STATE_CODES[home[i]]) ? 1 : 0;
  }
  return { w, h, home, dist, side, land };
}

let cached: MapData | null = null;
export function mapData(): MapData {
  cached ??= buildMap();
  return cached;
}

/** Shares that sum to 1 (equal when nobody has tapped). Per-capita divides by population first. */
export function shares(board: Board, mode: TerritoryMode): number[] {
  const raw = STATE_CODES.map((c) => (mode === "capita" ? board[c] / STATES[c].population : board[c]));
  const sum = raw.reduce((a, b) => a + b, 0);
  return sum > 0 ? raw.map((v) => v / sum) : raw.map(() => 1 / raw.length);
}

/** Owner (state index) of every pixel, -1 for sea. */
export function conquer(m: MapData, share: number[]): Int8Array {
  const power = share.map((s) => Math.log(s + SMOOTH) * LAMBDA);
  const sideOf = STATE_CODES.map((c) => (BORNEO.has(c) ? 1 : 0));
  const owner = new Int8Array(m.w * m.h).fill(-1);
  for (let i = 0; i < owner.length; i++) {
    const h = m.home[i];
    if (h < 0) continue;
    let best = h;
    let bestV = power[h]; // home distance is 0
    for (let s = 0; s < power.length; s++) {
      if (s === h) continue;
      const v = power[s] - m.dist[s][i] - (sideOf[s] !== m.side[i] ? SEA_PENALTY : 0);
      if (v > bestV) {
        bestV = v;
        best = s;
      }
    }
    owner[i] = best;
  }
  return owner;
}

/** Fraction of the land each state controls. */
export function landShare(m: MapData, owner: Int8Array): number[] {
  const n = new Array<number>(STATE_CODES.length).fill(0);
  for (const o of owner) if (o >= 0) n[o]++;
  return n.map((v) => v / m.land);
}
