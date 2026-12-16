// Tiny pixel-art toolkit. A Grid is a w*h buffer of packed RGBA (ImageData byte order),
// so it can be blitted to a canvas with zero conversion. Pure: runs in the browser and in Node.

export type Grid = { w: number; h: number; data: Uint32Array };

/** "#rrggbb" or "#rrggbbaa" -> packed colour (little-endian ABGR, ImageData order). */
export function rgb(hex: string): number {
  const v = hex.replace("#", "");
  const r = parseInt(v.slice(0, 2), 16);
  const g = parseInt(v.slice(2, 4), 16);
  const b = parseInt(v.slice(4, 6), 16);
  const a = v.length >= 8 ? parseInt(v.slice(6, 8), 16) : 255;
  return ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

export const CLEAR = 0;

export function grid(w: number, h: number): Grid {
  return { w, h, data: new Uint32Array(w * h) };
}

export function clone(g: Grid): Grid {
  return { w: g.w, h: g.h, data: g.data.slice() };
}

export function set(g: Grid, x: number, y: number, c: number) {
  x |= 0;
  y |= 0;
  if (x < 0 || y < 0 || x >= g.w || y >= g.h) return;
  g.data[y * g.w + x] = c;
}

export function get(g: Grid, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= g.w || y >= g.h) return CLEAR;
  return g.data[y * g.w + x];
}

export function rect(g: Grid, x: number, y: number, w: number, h: number, c: number) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(g, x + i, y + j, c);
}

/** Filled ellipse centred on (cx, cy) with radii rx, ry (pixel-centre sampling). */
export function ellipse(g: Grid, cx: number, cy: number, rx: number, ry: number, c: number) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) set(g, x, y, c);
    }
  }
}

/** Bresenham line. */
export function line(g: Grid, x0: number, y0: number, x1: number, y1: number, c: number) {
  x0 |= 0;
  y0 |= 0;
  x1 |= 0;
  y1 |= 0;
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    set(g, x0, y0, c);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y0 += sy;
    }
  }
}

/** Draw a 1px outline around every non-clear pixel (4-neighbour), in colour c. */
export function outline(g: Grid, c: number) {
  const src = g.data.slice();
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= g.w || y >= g.h ? CLEAR : src[y * g.w + x]);
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      if (at(x, y) !== CLEAR) continue;
      if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) g.data[y * g.w + x] = c;
    }
  }
}

/** Replace colour a with b. */
export function recolor(g: Grid, a: number, b: number) {
  for (let i = 0; i < g.data.length; i++) if (g.data[i] === a) g.data[i] = b;
}

/** Copy src onto dst at (x, y), skipping clear pixels. flip mirrors horizontally. */
export function blit(dst: Grid, src: Grid, x: number, y: number, flip = false) {
  x |= 0;
  y |= 0;
  for (let j = 0; j < src.h; j++) {
    const ty = y + j;
    if (ty < 0 || ty >= dst.h) continue;
    for (let i = 0; i < src.w; i++) {
      const c = src.data[j * src.w + (flip ? src.w - 1 - i : i)];
      if (c === CLEAR) continue;
      const tx = x + i;
      if (tx < 0 || tx >= dst.w) continue;
      dst.data[ty * dst.w + tx] = c;
    }
  }
}

/** Build a sprite from rows of palette characters ('.' = clear). */
export function fromRows(rows: string[], palette: Record<string, string>): Grid {
  const w = Math.max(...rows.map((r) => r.length));
  const g = grid(w, rows.length);
  const cache: Record<string, number> = {};
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === "." || ch === " ") continue;
      const hex = palette[ch];
      if (!hex) throw new Error(`no colour for '${ch}'`);
      cache[ch] ??= rgb(hex);
      g.data[y * w + x] = cache[ch];
    }
  });
  return g;
}

/** 4x4 Bayer matrix (0..15) for ordered dithering. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** True when an ordered-dither of coverage t (0..1) should paint pixel (x, y). */
export function dither(x: number, y: number, t: number): boolean {
  return t * 16 > BAYER[(y & 3) * 4 + (x & 3)];
}

/** Deterministic pseudo-random in [0, 1) from integers (for stable scenes). */
export function hash01(a: number, b = 0): number {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Mix two packed colours. */
export function mix(a: number, b: number, t: number): number {
  const ch = (c: number, s: number) => (c >>> s) & 255;
  const m = (s: number) => Math.round(ch(a, s) + (ch(b, s) - ch(a, s)) * t) & 255;
  return ((255 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)) >>> 0;
}
