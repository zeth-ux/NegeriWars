// Builds the link preview (public/og.png, 1200x630) and the app icons from the game's own
// pixel art. Run: node --import ./scripts/og/reg.mjs --experimental-strip-types scripts/og/make.mjs
import { grid, mix, rect, rgb } from "@/pixel/grid";
import { STATE_CODES, STATES } from "@/config/states";
import { mkdirSync } from "node:fs";
import { makeScene } from "@/pixel/scene";
import { kerbau } from "@/pixel/kerbau";
import { GLYPHS } from "@/pixel/digits";
import { LETTERS } from "./font.mjs";
import { writePng } from "./png.mjs";

const INK = rgb("#2b2233");
const LIME = rgb("#e4f84a");
const GOLD = rgb("#ffd23f");
const GOLD_D = rgb("#c98f17");
const PARCH = rgb("#f7e6c0");
const PARCH_D = rgb("#e9cf9a");
const WOOD = rgb("#a8693a");
const WOOD_D = rgb("#7a4a28");

const glyph = (ch) => LETTERS[ch] ?? GLYPHS[ch] ?? null;

/** Lit pixels of a text line, as [x, y] in glyph units, plus its width. Bold doubles strokes. */
function layout(text, bold) {
  const px = [];
  let x = 0;
  for (const ch of text) {
    const g = glyph(ch);
    if (!g) {
      x += 3;
      continue;
    }
    g.forEach((row, y) => [...row].forEach((p, dx) => {
      if (p === "#") {
        px.push([x + dx, y]);
        if (bold) px.push([x + dx + 1, y]);
      }
    }));
    x += g[0].length + (bold ? 2 : 1);
  }
  return { px, w: x - 1 };
}

/** Text with an ink outline and a drop shadow, s art pixels per glyph pixel. */
function text(g, str, x, y, s, fill, { bold = false, shadow = true, outline = true } = {}) {
  const { px, w } = layout(str, bold);
  const stamp = (ox, oy, c) => px.forEach(([a, b]) => rect(g, x + a * s + ox, y + b * s + oy, s, s, c));
  if (shadow) stamp(Math.max(1, s >> 1) + 1, Math.max(1, s >> 1) + 1, INK);
  if (outline) for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) stamp(ox, oy, INK);
  stamp(0, 0, fill);
  return w * s;
}
const width = (str, s, bold = false) => layout(str, bold).w * s;

/** A parchment panel with ink edge, wood frame and the game's notched corners. */
function panel(g, x, y, w, h, fill = PARCH, shade = PARCH_D) {
  rect(g, x + 1, y, w - 2, h, INK);
  rect(g, x, y + 1, w, h - 2, INK);
  rect(g, x + 1, y + 1, w - 2, h - 2, WOOD_D);
  rect(g, x + 2, y + 2, w - 4, h - 4, WOOD);
  rect(g, x + 3, y + 3, w - 6, h - 6, fill);
  rect(g, x + 3, y + h - 5, w - 6, 2, shade);
}

function sprite(g, sp, x, y, s) {
  for (let j = 0; j < sp.h; j++)
    for (let i = 0; i < sp.w; i++) {
      const c = sp.data[j * sp.w + i];
      if (c >>> 24) rect(g, x + i * s, y + j * s, s, s, c);
    }
}

// --- link preview: 240x126 art pixels at 5x = 1200x630 ---
{
  const W = 240, H = 126;
  // Render the scene wider and keep the left part: its kite flies at 86% across, which would
  // land on the kerbau's hat.
  const wide = makeScene(W + 50, H, "day", 0.4).frame(1234);
  const g = grid(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g.data[y * W + x] = wide.data[y * (W + 50) + x];
  // kerbau, big, standing in the field with its straw hat
  sprite(g, kerbau("happy", "#e8173f", "#a10f2b", ["hat"]), 146, 26, 3);
  // title
  text(g, "NEGERI", 10, 9, 3, LIME, { bold: true });
  text(g, "WARS", 10, 36, 3, LIME, { bold: true });
  // tagline plate
  panel(g, 8, 66, 128, 30);
  text(g, "TARIK TALI UNTUK", 15, 72, 1, INK, { shadow: false, outline: false });
  text(g, "NEGERI KAU!", 15, 82, 1, rgb("#c2362f"), { shadow: false, outline: false });
  // call to action, like the game's MULA button
  const cta = "TEKAN KERBAU · 16 NEGERI";
  const cw = width(cta, 1) + 14;
  panel(g, 8, 102, cw, 17, GOLD, GOLD_D);
  text(g, cta, 15, 107, 1, INK, { shadow: false, outline: false });
  writePng("public/og.png", g, 5, [0, 0, 0]);
  console.log("public/og.png", W * 5, "x", H * 5);
}

// --- one preview per state for the invite links (/n/KDH) ---
{
  const sharp = (await import("sharp")).default; // ships with Next; rasterises the real flag SVGs
  mkdirSync("public/og", { recursive: true });
  const W = 240, H = 126;
  for (const code of STATE_CODES) {
    const st = STATES[code];
    const wide = makeScene(W + 50, H, "day", 0.4).frame(1234);
    const g = grid(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g.data[y * W + x] = wide.data[y * (W + 50) + x];
    // the state's flag on a pole behind the kerbau, drawn as 40x20 pixel art
    const FW = 40, FH = 20, fx = 196, fy = 3;
    const px = await sharp(`public/flags/${code}.svg`, { density: 72 }).resize(FW, FH, { fit: "fill" }).ensureAlpha().raw().toBuffer();
    rect(g, fx - 3, fy, 2, 44, rgb("#5a3a22"));
    rect(g, fx - 1, fy - 1, FW + 2, FH + 2, INK);
    for (let y = 0; y < FH; y++)
      for (let x = 0; x < FW; x++) {
        const i = (y * FW + x) * 4;
        // packed ABGR, like the rest of the pixel engine
        g.data[(fy + y) * W + fx + x] = ((255 << 24) | (px[i + 2] << 16) | (px[i + 1] << 8) | px[i]) >>> 0;
      }
    const band = rgb(st.colour);
    const bandD = mix(band, rgb("#000000"), 0.32);
    const hex = (c) => "#" + [c & 255, (c >>> 8) & 255, (c >>> 16) & 255].map((v) => v.toString(16).padStart(2, "0")).join("");
    sprite(g, kerbau("happy", st.colour, hex(bandD), ["hat"]), 146, 26, 3);
    // GENG <STATE>: the biggest size that fits left of the kerbau
    text(g, "GENG", 10, 9, 3, LIME, { bold: true });
    const name = st.short.toUpperCase();
    const fits = [[3, true], [2, true], [2, false], [1, true]].find(([s, b]) => width(name, s, b) <= 132);
    const [ns, nb] = fits;
    text(g, name, 10, 36 + (3 - ns) * 4, ns, LIME, { bold: nb });
    panel(g, 8, 66, 128, 30);
    text(g, "PANGGIL KAU!", 15, 72, 1, rgb("#c2362f"), { shadow: false, outline: false });
    text(g, "JOM TARIK TALI", 15, 82, 1, INK, { shadow: false, outline: false });
    const cta = "TEKAN KERBAU · NEGERI WARS";
    panel(g, 8, 102, width(cta, 1) + 14, 17, GOLD, GOLD_D);
    text(g, cta, 15, 107, 1, INK, { shadow: false, outline: false });
    writePng(`public/og/${code}.png`, g, 5, [0, 0, 0]);
  }
  console.log("public/og/*.png", STATE_CODES.length);
}

// --- icons: the kerbau's face on parchment ---
function icon(file, size, s) {
  const n = Math.round(size / s);
  const g = grid(n, n);
  rect(g, 0, 0, n, n, rgb("#8fd3ff"));
  rect(g, 0, Math.round(n * 0.62), n, n, rgb("#6fbf4a"));
  const k = kerbau("idle", "#e8173f", "#a10f2b", ["hat"]);
  sprite(g, k, Math.round((n - k.w) / 2), Math.round((n - k.h) / 2) + 1, 1);
  writePng(file, g, s, [0, 0, 0]);
  console.log(file, n * s);
}
icon("src/app/apple-icon.png", 180, 5);
icon("src/app/icon.png", 64, 2);
