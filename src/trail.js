// 走路的山走哪裡、每一步踩在哪裡。它每次都踩同樣的地方，所以森林替它留出空地
import * as THREE from 'three';
import { V } from './kit.js';
import { GLADE, VINE } from './land.js';

const WAY = [[470, -470], [400, -545], [270, -590], [120, -610], [-40, -600], [-180, -560], [-270, -490], [-220, -445], [-90, -490], [60, -515], [220, -500], [340, -450], [430, -410]]; // 繞著走的路 [x, z]
export const LEGS = [[27, 34, 0.25], [-27, 34, 0.75], [27, -36, 0], [-27, -36, 0.5]], BEAT = 9.5, DUTY = 0.78; // 左前、右前、左後、右後：位置和節拍；幾秒一輪、腳踩在地上的時間比例
const curve = new THREE.CatmullRomCurve3(WAY.map(([x, z]) => V(x, 0, z)), true, 'centripetal'); curve.arcLengthDivisions = 600;
const LEN = curve.getLength(), LAP = Math.round(LEN / (4.4 * BEAT)), ahead = V(), u0 = 0.075; export const PACE = LEN / LAP / BEAT; // 走一圈剛好是整數步
// 走了 s 公尺：人在哪裡、面向哪裡
export const way = (s, out) => { const u = (((s / LEN + u0) % 1) + 1) % 1; curve.getPointAt(u, out); curve.getPointAt((u + 0.012) % 1, ahead); return Math.atan2(ahead.x - out.x, ahead.z - out.z); };
let table = null; const shy = [];
export const steps = () => (table ??= LEGS.map(([lx, lz, off]) => Array.from({ length: LAP }, (_, k) => {
  if (!shy.length) { for (const p of VINE.pts) shy.push([p.x, p.z, 21]); shy.push([GLADE.at[0], GLADE.at[2], 34]); }
  const p = V(), a = way(PACE * BEAT * (k - off + 1 - DUTY / 2), p); p.x += Math.cos(a) * lx * 1.06 + Math.sin(a) * lz; p.z += -Math.sin(a) * lx * 1.06 + Math.cos(a) * lz;
  for (const [x, z, r] of shy) { const u = p.x - x, v = p.z - z, d = Math.hypot(u, v) || 1; if (d < r) { p.x = x + (u / d) * r; p.z = z + (v / d) * r; } } // 不踩到藤和林間小站
  return [p.x, p.z];
})));
export const step = (i, k) => steps()[i][((k % LAP) + LAP) % LAP];
// 這裡離最近的腳印夠不夠遠
let grid = null; const C = 24, key = (i, j) => i * 4096 + j;
export const offTrail = (x, z, r = 17) => { if (!grid) { grid = new Map(); for (const l of steps()) for (const p of l) { const k = key(Math.floor(p[0] / C), Math.floor(p[1] / C)); (grid.get(k) ?? grid.set(k, []).get(k)).push(p); } } const a = Math.floor(x / C), b = Math.floor(z / C); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of grid.get(key(a + i, b + j)) ?? []) if (Math.hypot(p[0] - x, p[1] - z) < r) return false; return true; };
export const LOOP = LAP * BEAT; // 走一圈幾秒
