// Numbers drawn with the game's own 5x7 pixel digits (same glyphs as the share card), as one
// crisp SVG path. The UI font's digits are hard to tell apart (5 vs S, 1 vs 7); these aren't.
import { Fragment } from "react";
import { GLYPHS } from "@/pixel/digits";

const cache = new Map<string, { d: string; w: number }>();

function shape(text: string, bold: boolean): { d: string; w: number } {
  const key = `${bold ? 1 : 0}${text}`;
  const hit = cache.get(key);
  if (hit) return hit;
  let d = "";
  let x = 0;
  for (const ch of text) {
    const g = GLYPHS[ch];
    if (!g) {
      x += 3; // spaces and unknown characters
      continue;
    }
    const gw = g[0].length;
    g.forEach((row, y) => {
      let i = 0;
      while (i < gw) {
        if (row[i] !== "#") {
          i++;
          continue;
        }
        let run = 1;
        while (row[i + run] === "#") run++;
        d += `M${x + i} ${y}h${run + (bold ? 1 : 0)}v1h-${run + (bold ? 1 : 0)}z`;
        i += run;
      }
    });
    x += gw + (bold ? 2 : 1);
  }
  const out = { d, w: Math.max(1, x - (bold ? 1 : 0)) };
  if (cache.size > 400) cache.clear();
  cache.set(key, out);
  return out;
}

type Props = {
  /** Already formatted, e.g. "1,234" or "06:37". */
  text: string;
  /** CSS px per art pixel. 2 sits with 14-16px text. */
  px?: number;
  bold?: boolean;
  /** Dark drop shadow one art pixel down-right, for numbers on busy backgrounds. */
  shadow?: boolean;
  className?: string;
};

/** A pixel number. Screen readers get the plain text. */
export default function Num({ text, px = 2, bold = false, shadow = false, className }: Props) {
  const { d, w } = shape(text, bold);
  const sw = w + (shadow ? 1 : 0);
  const sh = 7 + (shadow ? 1 : 0);
  return (
    <span className={`inline-flex shrink-0 align-[-0.15em] ${className ?? ""}`}>
      <svg width={sw * px} height={sh * px} viewBox={`0 0 ${sw} ${sh}`} shapeRendering="crispEdges" aria-hidden="true">
        {shadow && <path d={d} fill="#2b2233" transform="translate(1 1)" />}
        <path d={d} fill="currentColor" />
      </svg>
      <span className="sr-only">{text}</span>
    </span>
  );
}

/** Text with every number run swapped for pixel digits: "4 hari 06:37" -> 4 + hari + 06:37. */
export function NumText({ text, px = 2, bold }: { text: string; px?: number; bold?: boolean }) {
  const parts = text.split(/([+#]?\d[\d,.:%/]*)/);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? <Num key={i} text={p} px={px} bold={bold} /> : <Fragment key={i}>{p}</Fragment>,
      )}
    </>
  );
}
