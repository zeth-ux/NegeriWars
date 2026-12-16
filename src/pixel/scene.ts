// The kampung world behind every screen. Procedural pixel art, deterministic per size,
// with ordered dithering for texture. Sky and lighting follow the real MYT clock.
import { blit, CLEAR, clone, dither, ellipse, fromRows, grid, hash01, line, mix, outline, rect, rgb, set, type Grid } from "./grid";

export type Phase = "dawn" | "day" | "dusk" | "night";

/** MYT hour (0..24, fractional) for a date. */
export function mytHour(d: Date = new Date()): number {
  const ms = (d.getTime() + 8 * 3600_000) % 86_400_000;
  return ms / 3_600_000;
}

export function phaseAt(hour: number): Phase {
  if (hour >= 5.5 && hour < 7) return "dawn";
  if (hour >= 7 && hour < 17.5) return "day";
  if (hour >= 17.5 && hour < 19.75) return "dusk";
  return "night";
}

type Look = { sky: string[]; tint: string; tintAmt: number; cloud: [string, string]; star: boolean; sun: "sun" | "low" | "moon" };

const LOOKS: Record<Phase, Look> = {
  dawn: { sky: ["#3b4f9a", "#7b6fb4", "#e99aa6", "#ffc49a", "#ffe6b8"], tint: "#ffb38a", tintAmt: 0.18, cloud: ["#ffe4dc", "#e7a9b4"], star: false, sun: "low" },
  day: { sky: ["#3f86d8", "#5aa2e6", "#7fbff0", "#a9dbf5", "#dff3f1"], tint: "#ffffff", tintAmt: 0, cloud: ["#ffffff", "#cfe0ee"], star: false, sun: "sun" },
  dusk: { sky: ["#2a2f6e", "#6a4b9a", "#d7708c", "#ff9e6a", "#ffd08a"], tint: "#ff8a5c", tintAmt: 0.22, cloud: ["#ffd2c2", "#c27a98"], star: false, sun: "low" },
  night: { sky: ["#070b24", "#0e1840", "#18265a", "#243670", "#33477f"], tint: "#1a2458", tintAmt: 0.55, cloud: ["#3d4f86", "#283868"], star: true, sun: "moon" },
};

// ---------- sprites ----------

const BIRD = [
  fromRows(["o...o", ".o.o.", "..o.."], { o: "#2b2233" }),
  fromRows([".....", "ooooo", "..o.."], { o: "#2b2233" }),
];

/** A wau bulan, Kelantan-style moon kite: red body, gold wings. */
const WAU = fromRows(
  [
    "....oo.....",
    "...oRRo....",
    ".ooRRRRoo..",
    "oYYoRRoYYo.",
    "oYYYooYYYo.",
    ".oYYRRYYo..",
    "..ooRRoo...",
    "...oRRo....",
    "..oYYYYo...",
    ".oYYooYYo..",
    ".oo....oo..",
  ],
  { o: "#2b2233", R: "#e8173f", Y: "#ffc93c" },
);

const FIREFLY = rgb("#fff59a");

function coconutTree(h: number, lean: number, seed: number): Grid {
  const g = grid(26, h + 8);
  const trunk = rgb("#8a5a33");
  const ring = rgb("#6a4224");
  const topX = 13 + lean;
  for (let y = 6; y < h + 8; y++) {
    const t = (y - 6) / (h + 2);
    const x = Math.round(topX - lean * t * t);
    set(g, x, y, trunk);
    set(g, x + 1, y, y % 3 === 0 ? ring : trunk);
  }
  const dark = rgb("#2f6b2e");
  const mid = rgb("#4f9a3a");
  const light = rgb("#86c95a");
  const fronds = [-2.6, -1.9, -1.1, -0.35, 0.35, 1.1, 1.9, 2.6];
  fronds.forEach((a, i) => {
    const len = 9 + Math.round(hash01(seed, i) * 3);
    for (let s = 0; s <= len; s++) {
      const fx = topX + Math.sin(a) * s;
      const fy = 6 - Math.cos(a) * s * 0.55 + (s * s) / 14;
      set(g, fx, fy, s < 3 ? dark : s % 2 ? mid : light);
      if (s > 2 && s < len - 1) set(g, fx, fy + 1, dark);
    }
  });
  const nut = rgb("#6b4a1f");
  set(g, topX - 1, 7, nut);
  set(g, topX + 2, 7, nut);
  set(g, topX, 8, nut);
  outline(g, rgb("#1f2a1c"));
  return g;
}

function house(lit: boolean): Grid {
  const g = grid(40, 34);
  const plank = rgb("#b98250");
  const plankD = rgb("#93603a");
  const post = rgb("#6e4528");
  const roof = rgb("#8a4f2b");
  const roofL = rgb("#b8703c");
  const win = rgb(lit ? "#ffd86b" : "#3a2a3a");
  const winL = rgb(lit ? "#fff3b8" : "#5a4458");
  // stilts
  for (const x of [6, 14, 25, 33]) rect(g, x, 24, 2, 9, post);
  // floor + walls
  rect(g, 4, 22, 32, 2, plankD);
  for (let y = 12; y < 22; y++) rect(g, 5, y, 30, 1, y % 2 ? plank : plankD);
  // roof (atap): a big triangle with stripes
  for (let y = 0; y < 13; y++) {
    const half = 3 + Math.round(y * 1.55);
    for (let x = 20 - half; x < 20 + half; x++) set(g, x, y, (x + y) % 4 === 0 ? roofL : roof);
  }
  // windows + door
  for (const x of [8, 27]) {
    rect(g, x, 14, 5, 5, win);
    set(g, x + 1, 15, winL);
    set(g, x + 2, 14, post);
    set(g, x + 2, 15, post);
    set(g, x + 2, 16, post);
    set(g, x + 2, 17, post);
    set(g, x + 2, 18, post);
  }
  rect(g, 17, 14, 6, 8, post);
  rect(g, 18, 15, 4, 7, rgb(lit ? "#e0a84a" : "#4e3326"));
  // stairs
  for (let s = 0; s < 4; s++) rect(g, 16 - s, 24 + s * 2, 8, 1, post);
  outline(g, rgb("#2b2233"));
  return g;
}

function cloudSprite(w: number, seed: number, light: number, shade: number): Grid {
  const g = grid(w + 4, 16);
  const n = 3 + Math.floor(hash01(seed, 1) * 3);
  for (let i = 0; i < n; i++) {
    const cx = 4 + (i + 0.5) * ((w - 4) / n);
    const r = 3 + hash01(seed, i + 9) * 4;
    ellipse(g, cx, 11 - r * 0.6, r + 1, r, light);
  }
  rect(g, 3, 10, w - 2, 4, light);
  // shade the bottom rows with dithering
  for (let y = 9; y < 16; y++)
    for (let x = 0; x < g.w; x++) if (g.data[y * g.w + x] !== CLEAR && (y > 12 || dither(x, y, (y - 9) / 5))) g.data[y * g.w + x] = shade;
  return g;
}

// ---------- the scene ----------

export type Scene = {
  w: number;
  h: number;
  /** Render the frame for time t (ms) into the returned grid (reused between calls). */
  frame: (t: number) => Grid;
};

/** groundY is where the meadow starts, as a fraction of height. */
export function makeScene(w: number, h: number, phase: Phase, groundFrac = 0.42): Scene {
  const look = LOOKS[phase];
  const tint = rgb(look.tint);
  const tone = (hex: string) => mix(rgb(hex), tint, look.tintAmt);
  const groundY = Math.round(h * groundFrac);
  const base = grid(w, h);

  // Sky: 5 colour bands, dithered into each other.
  const bands = look.sky.map(rgb);
  const skyH = groundY + 4;
  for (let y = 0; y < skyH; y++) {
    const f = (y / skyH) * (bands.length - 1);
    const i = Math.min(bands.length - 2, Math.floor(f));
    const t = f - i;
    for (let x = 0; x < w; x++) base.data[y * w + x] = dither(x, y, t) ? bands[i + 1] : bands[i];
  }

  // Sun / moon with a dithered halo.
  const sx = Math.round(w * 0.74);
  const sy = look.sun === "low" ? Math.round(groundY * 0.72) : Math.round(groundY * 0.22);
  const halo = rgb(look.sun === "moon" ? "#5a6aa8" : look.sun === "low" ? "#ffd59a" : "#f4fbff");
  for (let y = sy - 16; y <= sy + 16; y++)
    for (let x = sx - 16; x <= sx + 16; x++) {
      const d = Math.hypot(x - sx, y - sy);
      if (d < 16 && d > 7 && dither(x, y, (1 - (d - 7) / 9) * 0.5)) set(base, x, y, halo);
    }
  if (look.sun === "moon") {
    ellipse(base, sx, sy, 6, 6, rgb("#f4f1d8"));
    ellipse(base, sx + 3, sy - 2, 5, 5, bands[0]);
  } else {
    ellipse(base, sx, sy, 7, 7, rgb(look.sun === "low" ? "#ffb04a" : "#fff6c8"));
    ellipse(base, sx - 1, sy - 1, 4, 4, rgb(look.sun === "low" ? "#ffd27a" : "#ffffff"));
  }

  // Far mountains (a jagged range with one tall peak), dithered into haze at the base.
  const mtn = tone(phase === "night" ? "#2b3a6a" : "#6f8fb6");
  const mtnL = tone(phase === "night" ? "#3a4a7c" : "#93b0cf");
  const haze = bands[bands.length - 1];
  const peakX = w * 0.3;
  for (let x = 0; x < w; x++) {
    const ridge =
      groundY -
      10 -
      Math.max(0, 26 - Math.abs(x - peakX) * 0.55) -
      6 * Math.sin(x * 0.09) -
      3 * Math.sin(x * 0.31 + 1) -
      Math.round(hash01(x, 7) * 1.5);
    for (let y = Math.round(ridge); y < groundY + 2; y++) {
      const lit = x < peakX ? (x - (peakX - 40)) / 40 > 0.5 : false;
      const t = (y - ridge) / (groundY + 2 - ridge);
      base.data[y * w + x] = dither(x, y, t * 0.8 - 0.1) ? haze : lit && y < ridge + 6 ? mtnL : mtn;
    }
  }

  // Rolling hills, two layers, with tiny tree dots.
  const hills = [
    { y: groundY - 6, amp: 5, f: 0.05, c: tone("#5e9a5a"), d: tone("#4b8450") },
    { y: groundY + 2, amp: 4, f: 0.07, c: tone("#6fb35a"), d: tone("#5a9c4c") },
  ];
  hills.forEach((hl, k) => {
    for (let x = 0; x < w; x++) {
      const top = Math.round(hl.y - hl.amp * (1 + Math.sin(x * hl.f + k * 2)) - 2 * Math.sin(x * 0.21 + k));
      for (let y = top; y < h; y++) base.data[y * w + x] = dither(x, y, (y - top) / 14) ? hl.d : hl.c;
      if (hash01(x, k + 3) < 0.08) {
        set(base, x, top - 1, hl.d);
        set(base, x, top - 2, hl.d);
        set(base, x + 1, top - 1, hl.d);
      }
    }
  });

  // Padi terraces: stripes of green/gold with dithered edges.
  const field = [tone("#8fd05a"), tone("#7cc24e"), tone("#c9d76a"), tone("#a8cf5c")];
  const fieldTop = groundY + 8;
  const fieldBot = Math.round(h * 0.6);
  for (let y = fieldTop; y < fieldBot; y++) {
    const row = Math.floor((y - fieldTop) / 5);
    const c = field[row % field.length];
    const c2 = field[(row + 1) % field.length];
    for (let x = 0; x < w; x++) {
      const curve = Math.round(Math.sin(x * 0.03 + row) * 2);
      const yy = y + curve;
      if (yy < fieldTop || yy >= fieldBot) continue;
      base.data[yy * w + x] = dither(x, y, ((y - fieldTop) % 5) / 6) ? c2 : c;
      if ((x + row * 3) % 4 === 0 && (y - fieldTop) % 5 === 1) base.data[yy * w + x] = tone("#5e9a3c"); // rice tufts
    }
  }

  // Meadow: the play area. Bright grass, dithered lighter patches, wildflowers.
  const grass = tone("#6fbf4a");
  const grassL = tone("#8ad25c");
  const grassD = tone("#58a23c");
  for (let y = fieldBot; y < h; y++)
    for (let x = 0; x < w; x++) {
      const n = Math.sin(x * 0.08 + y * 0.05) + Math.sin(x * 0.023 - y * 0.11) * 0.8;
      base.data[y * w + x] = dither(x, y, n * 0.25 + 0.3) ? grassL : dither(x + 2, y + 1, -n * 0.25) ? grassD : grass;
    }
  const flowerCols = ["#ff8fb1", "#ffd84a", "#ffffff", "#b99cff", "#ff6b5e"].map(tone);
  const flowerCount = Math.round((w * (h - fieldBot)) / 260);
  for (let i = 0; i < flowerCount; i++) {
    const x = Math.floor(hash01(i, 11) * w);
    const y = fieldBot + 3 + Math.floor(hash01(i, 12) * (h - fieldBot - 3));
    const c = flowerCols[i % flowerCols.length];
    set(base, x, y, c);
    set(base, x - 1, y, c);
    set(base, x + 1, y, c);
    set(base, x, y - 1, c);
    set(base, x, y, tone("#ffe680"));
    set(base, x, y + 1, grassD);
  }
  // Dirt path winding down from the house.
  const dirt = tone("#c79a62");
  const dirtD = tone("#a97c4a");
  for (let y = fieldTop + 10; y < h; y++) {
    const cx = w * 0.2 + Math.sin(y * 0.04) * 10 + (y - fieldTop) * 0.25;
    const half = 3 + (y - fieldTop) * 0.06;
    for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++)
      set(base, x, y, dither(x, y, Math.abs(x - cx) / half) ? dirtD : dirt);
  }

  // Pond (bottom right), with lily pads.
  const pondX = Math.round(w * 0.82);
  const pondY = Math.round(h * 0.9);
  ellipse(base, pondX, pondY, 20, 7, tone("#3c7d9a"));
  ellipse(base, pondX, pondY - 1, 18, 5, tone("#4f9fbd"));
  ellipse(base, pondX - 8, pondY, 2.5, 1.5, tone("#3f8a3a"));
  ellipse(base, pondX + 6, pondY + 1, 2, 1.2, tone("#3f8a3a"));

  // Kampung house + coconut trees + fence on the hill.
  const lit = phase === "night" || phase === "dusk";
  const hs = house(lit);
  const houseX = Math.round(w * 0.06);
  blit(base, hs, houseX, fieldTop - 20);
  const trees = [
    { x: Math.round(w * 0.55), h: 22, lean: 3, s: 1 },
    { x: Math.round(w * 0.68), h: 28, lean: -2, s: 2 },
    { x: Math.round(w * 0.9), h: 24, lean: 4, s: 3 },
  ];
  for (const t of trees) {
    const tr = coconutTree(t.h, t.lean, t.s);
    if (look.tintAmt) recolorAll(tr, (c) => mix(c, tint, look.tintAmt));
    blit(base, tr, t.x - 13, fieldTop - t.h + 2);
  }
  const fenceC = tone("#a0703f");
  for (let x = Math.round(w * 0.45); x < w; x++) {
    if (x % 6 === 0) rect(base, x, fieldTop + 2, 1, 5, fenceC);
    set(base, x, fieldTop + 3, fenceC);
    set(base, x, fieldTop + 5, fenceC);
  }

  // Stars (night only, fixed positions; twinkle per frame).
  const stars: { x: number; y: number; p: number }[] = [];
  if (look.star) for (let i = 0; i < Math.round(w / 3); i++) stars.push({ x: Math.floor(hash01(i, 21) * w), y: Math.floor(hash01(i, 22) * groundY * 0.8), p: hash01(i, 23) * 6.28 });

  const clouds = [0, 1, 2, 3].map((i) => ({
    g: cloudSprite(22 + Math.round(hash01(i, 31) * 20), i + 40, rgb(look.cloud[0]), rgb(look.cloud[1])),
    x: hash01(i, 32) * w,
    y: 6 + Math.round(hash01(i, 33) * groundY * 0.5),
    v: 0.6 + hash01(i, 34) * 0.8,
  }));

  // Grass tufts that sway in the foreground.
  const tufts = Array.from({ length: Math.round(w / 9) }, (_, i) => ({
    x: Math.floor(hash01(i, 51) * w),
    y: fieldBot + 6 + Math.floor(hash01(i, 52) * (h - fieldBot - 6)),
    p: hash01(i, 53) * 6.28,
  }));
  const tuftC = tone("#3f8a32");
  const firefly = Array.from({ length: phase === "night" ? 14 : 0 }, (_, i) => ({ x: hash01(i, 61) * w, y: fieldTop + hash01(i, 62) * (h - fieldTop), p: hash01(i, 63) * 6.28 }));

  const out = clone(base);
  const water = tone("#9fe0f0");

  return {
    w,
    h,
    frame(t: number) {
      out.data.set(base.data);
      const s = t / 1000;
      for (const st of stars) if (Math.sin(s * 2 + st.p) > -0.2) set(out, st.x, st.y, rgb(Math.sin(s * 2 + st.p) > 0.7 ? "#ffffff" : "#aab6e8"));
      for (const c of clouds) {
        const x = ((c.x + s * c.v * 2) % (w + c.g.w)) - c.g.w;
        blit(out, c.g, x, c.y);
      }
      // birds
      if (phase !== "night") {
        const bx = w - ((s * 9) % (w + 40));
        const f = Math.floor(s * 4) % 2;
        blit(out, BIRD[f], bx, groundY * 0.35);
        blit(out, BIRD[1 - f], bx + 8, groundY * 0.35 + 4);
      }
      // wau kite bobbing over the hills, string to the ground
      const kx = Math.round(w * 0.86 + Math.sin(s * 0.7) * 3);
      const ky = Math.round(groundY * 0.42 + Math.sin(s * 1.1) * 3);
      line(out, kx + 5, ky + 10, Math.round(w * 0.62), fieldTop + 4, rgb("#f5f1e6"));
      blit(out, WAU, kx, ky);
      for (let i = 0; i < 5; i++) set(out, kx + 5 + Math.round(Math.sin(s * 3 + i) * 1.5), ky + 11 + i, rgb(i % 2 ? "#e8173f" : "#ffc93c"));
      // pond shimmer
      for (let i = 0; i < 6; i++) {
        const xx = pondX - 14 + ((i * 5 + Math.floor(s * 3)) % 28);
        set(out, xx, pondY - 2 + (i % 3), water);
        set(out, xx + 1, pondY - 2 + (i % 3), water);
      }
      // swaying tufts
      for (const tf of tufts) {
        const sway = Math.round(Math.sin(s * 2.2 + tf.p));
        set(out, tf.x, tf.y, tuftC);
        set(out, tf.x + sway, tf.y - 1, tuftC);
        set(out, tf.x + sway, tf.y - 2, tuftC);
        set(out, tf.x + 2, tf.y, tuftC);
        set(out, tf.x + 2 + sway, tf.y - 1, tuftC);
      }
      for (const ff of firefly) {
        const fx = ff.x + Math.sin(s * 0.8 + ff.p) * 6;
        const fy = ff.y + Math.cos(s * 0.6 + ff.p) * 4;
        if (Math.sin(s * 3 + ff.p) > 0) set(out, fx, fy, FIREFLY);
      }
      return out;
    },
  };
}

function recolorAll(g: Grid, fn: (c: number) => number) {
  for (let i = 0; i < g.data.length; i++) if (g.data[i] !== CLEAR) g.data[i] = fn(g.data[i]);
}
