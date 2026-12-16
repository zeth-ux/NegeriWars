// Share card: a 1080x1350 PNG drawn on a canvas in the browser (no server, no services).
import { rallyPath } from "./rally";
import { STATES, type StateCode } from "@/config/states";
import { drawScaled } from "@/pixel/canvas";
import { mix, rgb } from "@/pixel/grid";
import { pixelNumber } from "@/pixel/digits";
import { kerbau } from "@/pixel/kerbau";
import { makeScene, mytHour, phaseAt } from "@/pixel/scene";

const W = 1080;
const H = 1350;
const nf = new Intl.NumberFormat("en-MY");

type CardInput = { state: StateCode; myWeek: number; rank: number };

function hexShade(hex: string): string {
  const c = mix(rgb(hex), rgb("#000000"), 0.32);
  return `#${[c & 255, (c >>> 8) & 255, (c >>> 16) & 255].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = fail;
    img.src = src;
  });
}

/** Chunky pixel panel: dark outline, wood frame, parchment fill, notched corners. */
function panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, u = 6) {
  const fill = (c: string, i: number) => {
    ctx.fillStyle = c;
    ctx.fillRect(x + i * u + u, y + i * u, w - 2 * (i * u + u), h - 2 * i * u);
    ctx.fillRect(x + i * u, y + i * u + u, w - 2 * i * u, h - 2 * (i * u + u));
  };
  fill("#2b2233", 0);
  fill("#a8693a", 1);
  fill("#7a4a28", 2);
  fill("#f7e6c0", 3);
}

function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color: string, font: string, shadow = "#2b2233") {
  ctx.font = `700 ${size}px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = shadow;
  const o = Math.max(3, Math.round(size * 0.05));
  ctx.fillText(s, x + o, y + o);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

export async function makeShareCard({ state, myWeek, rank }: CardInput): Promise<Blob> {
  await document.fonts.ready;
  const font = getComputedStyle(document.documentElement).getPropertyValue("--font-pixel").trim() || "monospace";
  const st = STATES[state];
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;

  // world
  const scene = makeScene(180, 225, phaseAt(mytHour()), 0.36);
  drawScaled(ctx, scene.frame(2500), 0, 0, 6);

  // title
  text(ctx, "NEGERI WARS", W / 2, 120, 92, "#e4f84a", font);

  // card panel
  panel(ctx, 90, 170, 900, 760, 8);
  const flag = await loadImage(`/flags/${state}.svg`).catch(() => null);
  if (flag) {
    ctx.fillStyle = "#2b2233";
    ctx.fillRect(W / 2 - 168, 222, 336, 176);
    ctx.drawImage(flag, W / 2 - 160, 230, 320, 160);
  }
  text(ctx, "Aku dah tekan", W / 2, 478, 56, "#5b3a1e", font, "#e9cf9a");
  // Big number in hand-made pixel digits: always crisp, gold on ink, whatever the state colour.
  const num = pixelNumber(nf.format(myWeek), "#ffd23f", "#d99a1e");
  const scale = Math.max(6, Math.min(15, Math.floor(760 / num.w)));
  const nw = num.w * scale;
  const nh = num.h * scale;
  const nx = Math.round(W / 2 - nw / 2);
  const ny = Math.round(588 - nh / 2);
  // dark plate with a state-colour rim, so the gold digits always pop
  ctx.fillStyle = st.colour;
  ctx.fillRect(nx - 30, ny - 14, nw + 60, nh + 28);
  ctx.fillStyle = "#2b2233";
  ctx.fillRect(nx - 22, ny - 6, nw + 44, nh + 12);
  drawScaled(ctx, num, nx, ny, scale);
  text(ctx, `tap untuk ${st.short.toUpperCase()}!`, W / 2, 732, 56, "#2b2233", font, "#e9cf9a");
  const rankLine = rank > 0 ? `${st.short} #${rank} minggu ni` : "Minggu baru, jom tarik!";
  ctx.fillStyle = "#2b2233";
  ctx.fillRect(W / 2 - 300, 760, 600, 104);
  ctx.fillStyle = "#e4f84a";
  ctx.fillRect(W / 2 - 292, 768, 584, 88);
  text(ctx, rankLine, W / 2, 830, 50, "#2b2233", font, "#e4f84a");

  // kerbau on the grass
  drawScaled(ctx, kerbau("happy", st.colour, hexShade(st.colour)), W / 2 - 160, 945, 10);

  // footer
  const host = typeof location !== "undefined" ? location.host : "negeri-wars.vercel.app";
  panel(ctx, 140, 1262, 800, 72, 5);
  text(ctx, `Jom tarik tali: ${host}`, W / 2, 1312, 36, "#2b2233", font, "#e9cf9a");

  return new Promise((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error("toBlob failed"))), "image/png"));
}

/** Share via the phone's share sheet when it takes files; otherwise download the PNG. */
export async function shareCard(input: CardInput): Promise<"shared" | "downloaded" | "cancelled"> {
  const blob = await makeShareCard(input);
  const file = new File([blob], `negeri-wars-${input.state.toLowerCase()}.png`, { type: "image/png" });
  const st = STATES[input.state];
  const data = { files: [file], text: `Aku dah tekan ${nf.format(input.myWeek)} kali untuk ${st.name}! Jom tarik tali 👉 ${location.origin}${rallyPath(input.state)}` };
  if (navigator.canShare?.(data)) {
    try {
      await navigator.share(data);
      return "shared";
    } catch {
      return "cancelled";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return "downloaded";
}
