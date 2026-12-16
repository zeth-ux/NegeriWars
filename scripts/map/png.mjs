// Minimal PNG writer for previewing Grids: node png.mjs is imported by preview scripts.
import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";

const CRC = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
const crc32 = (buf) => {
  let c = -1;
  for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};

/** Write grid (packed ABGR Uint32Array) scaled by s to a PNG, over a bg colour. */
export function writePng(file, g, s = 8, bg = [40, 44, 60]) {
  const W = g.w * s, H = g.h * s;
  const raw = Buffer.alloc((W * 4 + 1) * H);
  for (let y = 0; y < H; y++) {
    raw[y * (W * 4 + 1)] = 0;
    for (let x = 0; x < W; x++) {
      const c = g.data[Math.floor(y / s) * g.w + Math.floor(x / s)];
      const a = (c >>> 24) & 255;
      const o = y * (W * 4 + 1) + 1 + x * 4;
      const t = a / 255;
      raw[o] = Math.round((c & 255) * t + bg[0] * (1 - t));
      raw[o + 1] = Math.round(((c >>> 8) & 255) * t + bg[1] * (1 - t));
      raw[o + 2] = Math.round(((c >>> 16) & 255) * t + bg[2] * (1 - t));
      raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  writeFileSync(file, Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]));
}
