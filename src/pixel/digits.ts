// Blocky 5x7 pixel digits for big numbers (share card). Hand-made so every digit
// stays readable when scaled up: bold 2px strokes, open counters, no font smoothing.
import { grid, rgb, set, type Grid } from "./grid";

export const GLYPHS: Record<string, string[]> = {
  "0": [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["#####", "...#.", "..#..", "...#.", "....#", "#...#", ".###."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": ["..##.", ".#...", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "...#.", ".##.."],
  ",": ["..", "..", "..", "..", "..", ".#", "#."],
  ".": [".", ".", ".", ".", ".", ".", "#"],
  ":": [".", ".", "#", ".", ".", "#", "."],
  "%": ["##...", "##..#", "...#.", "..#..", ".#...", "#..##", "...##"],
  "+": [".....", ".....", "..#..", "..#..", "#####", "..#..", "..#.."],
  "#": [".#.#.", ".#.#.", "#####", ".#.#.", "#####", ".#.#.", ".#.#."],
  "x": [".....", ".....", "#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
  "/": ["....#", "...#.", "...#.", "..#..", ".#...", ".#...", "#...."],
};

const GAP = 2;

/** Bold version of a glyph: every lit pixel also lights the one to its right (2px vertical strokes). */
function bold(rows: string[]): boolean[][] {
  return rows.map((row) => {
    const out = Array.from({ length: row.length + 1 }, () => false);
    [...row].forEach((p, x) => {
      if (p === "#") out[x] = out[x + 1] = true;
    });
    return out;
  });
}

/**
 * Render a number string as a pixel grid: bold strokes in `fill`, bottom edges in `shade`,
 * and (optionally) an `ink` outline around the outside only. Best on a dark plate with no outline.
 */
export function pixelNumber(s: string, fill: string, shade: string, ink?: string): Grid {
  const glyphs = [...s].filter((ch) => GLYPHS[ch]).map((ch) => bold(GLYPHS[ch]));
  const textW = glyphs.reduce((a, g) => a + g[0].length, 0) + GAP * Math.max(0, glyphs.length - 1);
  const W = textW + 2;
  const H = 7 + 2;
  const g = grid(W, H);
  const on: boolean[] = new Array(W * H).fill(false);
  let x0 = 1;
  for (const gl of glyphs) {
    gl.forEach((row, y) => row.forEach((p, dx) => p && (on[(y + 1) * W + x0 + dx] = true)));
    x0 += gl[0].length + GAP;
  }
  // flood the outside from the border so only exterior pixels get the outline
  const outside = new Array(W * H).fill(false);
  const stack: number[] = [];
  for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
  while (stack.length) {
    const i = stack.pop()!;
    if (outside[i] || on[i]) continue;
    outside[i] = true;
    const x = i % W;
    const y = (i / W) | 0;
    if (x > 0) stack.push(i - 1);
    if (x < W - 1) stack.push(i + 1);
    if (y > 0) stack.push(i - W);
    if (y < H - 1) stack.push(i + W);
  }
  const F = rgb(fill);
  const S = rgb(shade);
  const K = ink ? rgb(ink) : 0;
  const lit = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && on[y * W + x];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (lit(x, y)) set(g, x, y, lit(x, y + 1) ? F : S);
      else if (K && outside[y * W + x] && (lit(x - 1, y) || lit(x + 1, y) || lit(x, y - 1) || lit(x, y + 1))) set(g, x, y, K);
    }
  }
  return g;
}
