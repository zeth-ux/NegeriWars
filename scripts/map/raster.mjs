// Usage: node scripts/map/raster.mjs <geoBoundaries-MYS-ADM1_simplified.geojson> <out.json>
// Then turn out.json into src/config/mapGrid.ts (W, H, RLE rows). Writes map.png as a preview.
// Trace the geoBoundaries (OSM, ODbL) state shapes into a small pixel grid for Negeri Wars.
import fs from "node:fs";
import { writePng } from "./png.mjs";
const SRC = process.argv[2], OUT = process.argv[3];
const geo = JSON.parse(fs.readFileSync(SRC, "utf8"));
const CODES = ["JHR","KDH","KTN","MLK","NSN","PHG","PRK","PLS","PNG","SBH","SWK","SGR","TRG","KUL","LBN","PJY"];
const NAME = { Selangor:"SGR", Johor:"JHR", "Kuala Lumpur":"KUL", Malacca:"MLK", "Negeri Sembilan":"NSN", Sabah:"SBH", Sarawak:"SWK", Kelantan:"KTN", Putrajaya:"PJY", Terengganu:"TRG", Pahang:"PHG", Kedah:"KDH", Perlis:"PLS", Perak:"PRK", Penang:"PNG", Labuan:"LBN" };
const BORNEO = new Set(["SBH","SWK","LBN"]);
// Two frames: the peninsula drawn bigger (bottom-left), Borneo smaller (top-right), like an inset.
const W = 170, H = 182;
const FR = {
  pen: { res: 0.045, lon0: 99.55, lat0: 6.80, x0: 0,  y0: 60 },
  bor: { res: 0.090, lon0: 109.45, lat0: 7.45, x0: 61, y0: 0 },
};
const frameOf = (code) => (BORNEO.has(code) ? FR.bor : FR.pen);
const shapes = geo.features.map(f => {
  const code = NAME[f.properties.shapeName];
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  const rings = polys.flat();
  const bb = rings.map(r => { let q=[1e9,1e9,-1e9,-1e9]; for (const [x,y] of r){q[0]=Math.min(q[0],x);q[1]=Math.min(q[1],y);q[2]=Math.max(q[2],x);q[3]=Math.max(q[3],y);} return q; });
  return { code, rings, bb, fr: frameOf(code) };
});
const inside = (ring, x, y) => { let c=false; for (let i=0,j=ring.length-1;i<ring.length;j=i++){const [xi,yi]=ring[i],[xj,yj]=ring[j]; if(((yi>y)!==(yj>y)) && x < (xj-xi)*(y-yi)/(yj-yi)+xi) c=!c;} return c; };
const grid = new Int8Array(W*H).fill(-1);
for (let py=0; py<H; py++) for (let px=0; px<W; px++) {
  for (const s of shapes) {
    const fr = s.fr, x = fr.lon0 + (px - fr.x0 + 0.5)*fr.res, y = fr.lat0 - (py - fr.y0 + 0.5)*fr.res;
    let c=false;
    s.rings.forEach((r,k)=>{const b=s.bb[k]; if (x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3]&&inside(r,x,y)) c=!c;});
    if (c) { if (grid[py*W+px] >= 0) console.log("overlap at", px, py, s.code); grid[py*W+px] = CODES.indexOf(s.code); break; }
  }
}
const toPx = (code,[lon,lat]) => { const fr=frameOf(code); return [Math.floor((lon-fr.lon0)/fr.res)+fr.x0, Math.floor((fr.lat0-lat)/fr.res)+fr.y0]; };
const stamp = (code, ll, r) => { const [cx,cy]=toPx(code,ll); for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++) if(x*x+y*y<=r*r+1){grid[(cy+y)*W+cx+x]=CODES.indexOf(code);} };
stamp("KUL",[101.69,3.15],2);
stamp("PJY",[101.70,2.90],1);
stamp("LBN",[115.22,5.31],1);
const counts = {}; for (const v of grid) if (v>=0) counts[CODES[v]]=(counts[CODES[v]]||0)+1;
console.log("size", W, "x", H, counts);
// RLE rows: chars a..p = CODES index, "." = sea
const rows = [];
for (let y=0;y<H;y++){ let s="",prev=null,n=0; const flush=()=>{ if(n) s += (n>1?n:"")+prev; };
  for (let x=0;x<W;x++){ const v=grid[y*W+x]; const ch=v<0?".":String.fromCharCode(97+v); if(ch===prev) n++; else { flush(); prev=ch; n=1; } } flush(); rows.push(s); }
fs.writeFileSync(OUT, JSON.stringify({W,H,rows}));
// preview
const COL = {JHR:"#1E3A8A",KDH:"#84CC16",KTN:"#E11D48",MLK:"#B45309",NSN:"#FACC15",PHG:"#15803D",PRK:"#94A3B8",PLS:"#F59E0B",PNG:"#38BDF8",SBH:"#0D9488",SWK:"#EA580C",SGR:"#7F1D1D",TRG:"#0F172A",KUL:"#8B5CF6",LBN:"#2563EB",PJY:"#EC4899"};
const rgb=h=>{const n=parseInt(h.slice(1),16);return (255<<24)|((n&255)<<16)|(((n>>8)&255)<<8)|((n>>16)&255);};
const data = new Uint32Array(W*H); for (let i=0;i<W*H;i++) data[i]= grid[i]<0 ? rgb("#3f86d8") : rgb(COL[CODES[grid[i]]]);
writePng("map.png", {w:W,h:H,data}, 4, [0,0,0]);
