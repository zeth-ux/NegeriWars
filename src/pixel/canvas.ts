// Browser-only helpers to put Grids on canvases.
import type { Grid } from "./grid";

/** Size the canvas to the grid and paint it (1 canvas pixel = 1 art pixel; CSS scales it up). */
export function paint(canvas: HTMLCanvasElement, g: Grid) {
  if (canvas.width !== g.w) canvas.width = g.w;
  if (canvas.height !== g.h) canvas.height = g.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const img = new ImageData(new Uint8ClampedArray(g.data.buffer as ArrayBuffer, g.data.byteOffset, g.data.byteLength), g.w, g.h);
  ctx.putImageData(img, 0, 0);
}

/** Draw a grid onto a 2D context at (x, y) scaled by s with no smoothing. */
export function drawScaled(ctx: CanvasRenderingContext2D, g: Grid, x: number, y: number, s: number) {
  const c = document.createElement("canvas");
  paint(c, g);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(c, x, y, g.w * s, g.h * s);
}

export function reducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
