// 長出來的設備：水槽是一顆大水莢，水桶是葫蘆，泵是一顆會跳的心，閥門是花，螢幕是葉子，樓梯是一片一片的葉子
// 大小和位置跟以前的機器一樣，房間的走路範圍不用改
import * as THREE from 'three';
import { PI, TAU, V, lerp, mixc, pick, rnd, sheet } from './kit.js';
import { limb } from './grown.js';
import { LEAF, leafy, plant } from './props.js';

const { sin, cos, abs, sign } = Math, H = PI / 2, SAP = ['#c99a62', '#b9844e', '#d8b07a', '#9a7048'], VINE = '#7f9f56', RIND = '#a9c46a';
const lp = (x, y, z, n) => (abs(x) ** n + abs(y) ** n + abs(z) ** n) ** (-1 / n);
// 圓圓方方的果實：n 越大越方
export const pod = (b, x, y, z, w, h, d, c, { n = 3.2, seg = 20, ...o } = {}) => { const g = new THREE.SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.6))), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const k = lp(P.getX(i), P.getY(i), P.getZ(i), n); P.setXYZ(i, (P.getX(i) * k * w) / 2, (P.getY(i) * k * h) / 2, (P.getZ(i) * k * d) / 2); } g.computeVertexNormals(); return b.add(g, c, x, y + h / 2, z, o); };
const roots = (b, x, y, z, rx, rz, n, h = 0.5, r = 0.11) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.35, s = sin(a), k = cos(a); limb(b, [[x + s * rx * 0.72, y + h, z + k * rz * 0.72], [x + s * rx * 0.95, y + h * 0.45, z + k * rz * 0.95], [x + s * rx * 1.1, y + 0.02, z + k * rz * 1.14]], r, r * 0.45, SAP[i % 2], { seg: 5, tube: 5 }); } };
const leavesAt = (b, x, y, z, n, len, up = 0.7, a0 = 0) => { const m = b.mt; b.use('green'); for (let i = 0; i < n; i++) leafy(b, x, y, z, a0 + (i / n) * TAU, up, len, len * 0.3, pick(LEAF), 0.6); b.use(m); };

// 大水槽：一顆躺著的水莢，外面是綠色的脈，底下幾條根托著
export const tank = (b, x, y, z, w, h, d, c = '#2fa6e0') => {
  const m = b.mt, n = 3.4, top = y + 0.2, ht = h * 0.96; pod(b.line(0.8).use('aqua'), x, top, z, w, ht, d, c, { n, seg: 26 }); b.use(m);
  const rib = (u, r, col) => { const q = lp(u, 0, 0, n) ? (1 - abs(u) ** n) ** (1 / n) : 1, P = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU, s = sin(a), k = cos(a), e = (abs(s) ** n + abs(k) ** n) ** (-1 / n) * q * 1.015; return [x + (u + 0.02 * sin(a * 2 + u * 5)) * (w / 2), top + ht / 2 + k * e * (ht / 2), z + s * e * (d / 2)]; }); b.line(0.5).tube(P, r, col, { closed: true, seg: 28, tube: 6 }); };
  const k = Math.max(3, Math.round(w / 1.3)); for (let i = 0; i < k; i++) { const u = k === 1 ? 0 : lerp(-0.86, 0.86, i / (k - 1)); rib(u, 0.055 + 0.03 * (1 - abs(u)), i % 2 ? VINE : '#94b45e'); }
  limb(b.line(0.5), [[x - w * 0.47, top + ht * 0.72, z], [x - w * 0.3, top + ht * 1.01, z], [x + w * 0.1, top + ht * 1.03, z], [x + w * 0.4, top + ht * 0.95, z], [x + w * 0.5, top + ht * 0.6, z]], 0.1, 0.07, SAP[1], { seg: 14, tube: 6 }); roots(b.line(0.5), x, y, z, w * 0.46, d * 0.44, 8, h * 0.34, 0.13);
  for (const s of [-1, 1]) leavesAt(b, x + s * w * 0.36, top + ht * 0.99, z, 5, Math.min(0.75, h * 0.3), 0.55, s);
};
// 葫蘆水桶
export const drum = (b, x, y, z, r, h, c = '#2fa6e0') => {
  const m = b.mt, P = [[0.5, 0.02], [0.92, 0.12], [1.05, 0.32], [0.98, 0.54], [0.72, 0.72], [0.66, 0.8], [0.5, 0.9]], at = (k) => P.map(([q, v]) => [q * r * k, v * h + 0.12]); b.line(0.8).use('aqua').lathe([[0, 0.1], ...at(1)], c, x, y, z, { seg: 20 }).use(m);
  b.line(0.6).lathe([[r * 0.7, 0], [r * 0.98, 0.1], [r * 1.05, 0.2 * h], [r * 0.99, 0.17 * h], [r * 0.6, 0.1]], SAP[1], x, y, z, { seg: 18 }).lathe([[r * 0.66, 0.86 * h + 0.12], [r * 0.7, 0.92 * h + 0.12], [r * 0.5, 1.02 * h + 0.14], [r * 0.16, 1.1 * h + 0.14], [0, 1.12 * h + 0.14]], RIND, x, y, z, { seg: 16 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; limb(b.line(0.4), at(1.03).map(([q, v], j) => [x + sin(a + j * 0.05) * q, y + v, z + cos(a + j * 0.05) * q]), 0.05, 0.035, i % 2 ? VINE : '#94b45e', { seg: 10, tube: 5 }); }
  limb(b.line(0.5), [[x, y + h * 1.1 + 0.1, z], [x + r * 0.1, y + h * 1.2 + 0.14, z], [x + r * 0.45, y + h * 1.26 + 0.16, z + r * 0.1]], 0.07, 0.035, SAP[3], { seg: 5, tube: 5 }); leavesAt(b, x, y + h * 1.06 + 0.12, z, 3, r * 0.9, 0.35, x);
};
// 泵：一顆藍色的心，兩邊一縮一放
export const pump = (b, x, y, z, s = 1, c = '#2f62c8') => b.at(x, y, z, 0, (b) => {
  const c2 = mixc(c, '#8fb8f0', 0.45), m = b.mt; b.line(0.6).lathe([[0, 0], [1.0, 0.02], [0.86, 0.16], [0.6, 0.3], [0.5, 0.5]], SAP[1], 0, 0, 0, { seg: 16, scale: [1.05, 1, 0.66] }); roots(b.line(0.4), 0, 0, 0, 0.9, 0.56, 6, 0.2, 0.09); pod(b.line(0.8), -0.42, 0.24, 0, 1.15, 1.0, 1.02, c, { n: 2.2, seg: 18 }); pod(b, 0.42, 0.42, 0.02, 0.98, 1.0, 0.92, c2, { n: 2.2, seg: 16, rz: -0.25 });
  for (const [a, q] of [[-0.9, 0.6], [-0.45, 0.68], [0, 0.7], [0.5, 0.64]]) limb(b.line(0.3), Array.from({ length: 7 }, (_, i) => { const t = -1.1 + (i / 6) * 2.2; return [lerp(-0.95, 0.9, (sin(a) + 1) / 2) + sin(t * 2 + a) * 0.06, 0.78 + sin(t) * 0.5, cos(t) * q * 0.79]; }), 0.045, 0.025, '#dfe8ff', { seg: 9, tube: 5 });
  limb(b.line(0.6), [[0.12, 1.1, 0], [0.06, 1.42, 0], [0.15, 1.72, 0]], 0.24, 0.17, mixc(c, '#ffffff', 0.2), { seg: 7, tube: 9 }); limb(b, [[-0.3, 1.1, 0], [-0.52, 1.4, 0.02], [-0.9, 1.34, 0.04], [-1.02, 0.95, 0.04]], 0.17, 0.12, mixc(c, '#ffffff', 0.3), { seg: 9, tube: 8 });
  b.use('glow').line(0); for (const [u, v] of [[-0.62, 0.62], [-0.3, 0.5], [0.5, 0.86]]) b.ball(0.06, '#a8e8ff', u, v, 0.5, { seg: 6 }); b.use(m); leavesAt(b, 0.5, 1.28, 0, 3, 0.42, 0.5, 1);
}, s);
// 花閥：轉一下花瓣，水就走了
export const wheel = (b, x, y, z, r = 0.34, c = '#e2622c') => { b.line(0.5); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; b.ball(r * 0.46, i % 2 ? c : mixc(c, '#ffffff', 0.18), x + cos(a) * r * 0.64, y + sin(a) * r * 0.64, z, { seg: 9, rz: a, scale: [1.1, 0.6, 0.3] }); } b.line(0.4).ball(r * 0.34, '#ffe08a', x, y, z + 0.04, { seg: 10, scale: [1, 1, 0.6] }); limb(b.line(0.4), [[x, y, z - 0.02], [x, y - r * 0.3, z - 0.14], [x, y - r * 0.9, z - 0.2]], 0.05, 0.07, VINE, { seg: 4, tube: 5 }); };
// 水管的節：像竹節，長兩片小葉子
export const flange = (b, x, y, z, r) => { b.line(0.5).ball(r * 1.55, '#8f9a54', x, y, z, { seg: 11, scale: [1, 0.55, 1] }); leavesAt(b, x, y + r * 0.3, z, 3, r * 2.4, 0.5, x + y); };
export const rail = (b, P, h = 0.95, c = SAP[1], posts = 1) => { b.line(0.5); for (const [k, r, q] of [[h, 0.055, c], [h * 0.56, 0.035, VINE]]) b.tube(P.flatMap(([x, y, z], i) => (i < P.length - 1 ? [[x, y + k, z], [lerp(x, P[i + 1][0], 0.5), lerp(y, P[i + 1][1], 0.5) + k - 0.05 - 0.03 * (i % 3), lerp(z, P[i + 1][2], 0.5)]] : [[x, y + k, z]])), r, q, { seg: Math.max(6, (P.length - 1) * 6), tube: 5 }); P.forEach(([x, y, z], i) => { if (i % posts) return; limb(b, [[x + 0.05, y, z], [x - 0.03, y + h * 0.5, z + 0.02], [x, y + h + 0.05, z]], 0.07, 0.045, SAP[i % 2], { seg: 4, tube: 5 }); leavesAt(b, x, y + h * 0.98, z, 2, 0.26, 0.6, i * 1.7); }); };
// 葉子螢幕
export const screen = (b, x, y, z, w = 1.1, h = 0.65, ry = 0, c = '#1d5f78', seedy = 0) => b.at(x, y, z, ry, (b) => {
  const m = b.mt; pod(b.line(0.6), 0, -0.02, 0, w + 0.08, h + 0.06, 0.1, '#6f9450', { n: 2.9, seg: 20 }); pod(b.line(0).use('glow'), 0, 0.04, 0.045, w - 0.1, h - 0.08, 0.03, c, { n: 2.9, seg: 18 }); for (let i = 0; i < 5; i++) b.box(w * (0.12 + ((i * 7 + seedy) % 5) * 0.05), 0.035, 0.01, i % 2 ? '#8ff0c8' : '#d8fbff', -w * 0.2 + (i % 2) * 0.06, 0.14 + i * (h - 0.28) * 0.2, 0.065); b.ring(h * 0.17, 0.02, '#ffd27a', w * 0.22, h * 0.5, 0.065, { seg: 14, tube: 4 }); b.use(m);
  limb(b.line(0.4), [[0, 0.04, -0.03], [0.03, -0.14, -0.06], [-0.02, -0.34, -0.08]], 0.05, 0.065, VINE, { seg: 4, tube: 5 }); b.line(0); leavesAt(b, w * 0.42, h * 0.84, 0, 2, 0.24, 0.9, 0.6);
});
// 育苗架：四根小樹幹，中間一層一層的苔床，光是掛著的莓果
export const rack = (b, x, y, z, w = 1.8, n = 4, ry = 0, glow = '#ffd0f0') => b.at(x, y, z, ry, (b) => {
  const h = n * 0.62 + 0.24; for (const s of [-1, 1]) for (const d of [-1, 1]) limb(b.line(0.4), [[s * (w / 2 + 0.05), 0, d * 0.3], [s * (w / 2 - 0.03), h * 0.5, d * 0.24], [s * (w / 2 + 0.02), h, d * 0.27]], 0.07, 0.035, SAP[(s + d) % 2 ? 0 : 1], { seg: 6, tube: 5 });
  for (let i = 0; i < n; i++) { const m = b.mt, q = 0.2 + i * 0.62; pod(b.line(0.5), 0, q, 0, w + 0.06, 0.15, 0.66, SAP[2], { n: 5, seg: 16 }); b.line(0); pod(b, 0, q + 0.07, 0, w - 0.08, 0.09, 0.52, '#5c6a2e', { n: 5, seg: 12 }); b.use('glow'); const g = Math.max(3, Math.round(w / 0.55)); for (let j = 0; j < g; j++) b.ball(0.05, glow, -w / 2 + ((j + 0.5) * w) / g, q + 0.5, 0.14, { seg: 5, scale: [1, 1.3, 1] }); b.use(m); const k = Math.round(w / 0.3); for (let j = 0; j < k; j++) plant(b, -w / 2 + ((j + 0.5) * w) / k, q + 0.14, rnd(-0.08, 0.08), 0.26, 6); }
});
// 工作檯：從地板長起來的矮樹幹，上面一塊磨平的木頭
export const counter = (b, x, y, z, w, ry = 0, top = SAP[2], c = SAP[1], d = 0.8) => b.at(x, y, z, ry, (b) => {
  const warm = mixc(SAP[2], '#fff6e4', 0.45); pod(b.line(0.8), 0, -0.06, 0, w - 0.2, 0.98, d * 0.78, SAP[1], { n: 6, seg: 20 }); pod(b, 0, 0.86, 0, w + 0.12, 0.13, d + 0.16, warm, { n: 7, seg: 22 }); const k = Math.max(2, Math.round(w / 0.8)); for (let i = 0; i < k; i++) { const q = lerp(-w / 2 + 0.2, w / 2 - 0.2, i / (k - 1)) + 0.05 * sin(i * 2.1); limb(b.line(0.4), [[q - 0.1, 0.84, d * 0.43], [q + 0.06, 0.45, d * 0.36], [q, 0.1, d * 0.45], [q + 0.1 * (i % 2 ? 1 : -1), -0.02, d * 0.66]], 0.1, 0.04, SAP[i % 2], { seg: 6, tube: 5 }); } void top; void c;
});
// 一段樓梯：一階是一片葉子，扶手是藤
export const flight = (b, x0, x1, y0, y1, z, w, c, n = 9) => {
  const at = (u) => [lerp(x0, x1, u), lerp(y0, y1, u)], run = abs(x1 - x0) / n, dir = sign(x1 - x0); for (let i = 0; i < n; i++) { const [x, y] = at((i + 0.5) / n), yy = y0 + ((i + 1) / n) * (y1 - y0), q = [LEAF[1], '#9fc25e', '#83b04c'][i % 3]; pod(b.line(0.4), x + dir * run * 0.05, yy - 0.13, z, run * 1.6, 0.14, w * 1.12, q, { n: 2.5, seg: 12 }); void y; }
  for (const s of [-1, 1]) limb(b.line(0.5), Array.from({ length: 6 }, (_, i) => { const u = i / 5, [x, y] = at(u); return [x, y - 0.16 + 0.05 * sin(i * 2 + s), z + s * w * 0.36]; }), 0.09, 0.075, SAP[s > 0 ? 0 : 3], { seg: 12, tube: 6 });
  limb(b.line(0.4), Array.from({ length: 7 }, (_, i) => { const [x, y] = at(i / 6); return [x, y + 0.98 + 0.04 * sin(i * 2.3), z + w * 0.5]; }), 0.05, 0.045, SAP[0], { seg: 14, tube: 5 }); for (let i = 0; i <= 3; i++) { const [x, y] = at(i / 3); limb(b.line(0.3), [[x, y - 0.06, z + w * 0.46], [x + 0.04, y + 0.5, z + w * 0.53], [x, y + 0.98, z + w * 0.5]], 0.035, 0.025, VINE, { seg: 4, tube: 4 }); if (i % 2) leavesAt(b, x, y + 0.9, z + w * 0.52, 2, 0.2, 0.5, i); } void c;
};
void V; void H;
// 顯微鏡：一朵低頭的鈴蘭，花心是一滴會放大的露水
export const scope = (b, x, y, z, s = 1, ry = 0) => b.at(x, y, z, ry, (b) => { const m = b.mt; pod(b.line(0.5), 0, 0, 0.02, 0.36, 0.08, 0.42, SAP[1], { n: 3, seg: 12 }); limb(b.line(0.5), [[0, 0.05, -0.13], [0.02, 0.36, -0.2], [0, 0.62, -0.12], [0, 0.66, 0.02], [0, 0.6, 0.07]], 0.05, 0.03, VINE, { seg: 10, tube: 6 }); b.line(0.5).lathe([[0.15, 0], [0.09, 0.1], [0.06, 0.2], [0.02, 0.24]], '#f0d8ec', 0, 0.38, 0.07, { seg: 12 }); b.use('glow').line(0).ball(0.055, '#a8f4ff', 0, 0.37, 0.07, { seg: 8 }); pod(b, 0, 0.1, 0.07, 0.2, 0.05, 0.2, '#d8ffe8', { n: 2.4, seg: 10 }); b.use(m); leavesAt(b, 0, 0.3, -0.19, 2, 0.24, 0.6, 1.2); }, s);
// 養東西的小葫蘆：每一顆裡面的顏色不一樣
export const flasks = (b, x, y, z, n = 4, gap = 0.24) => { for (let i = 0; i < n; i++) { const c = ['#7fe8c8', '#ffd06a', '#8fc8ff', '#f8a0b4', '#b8f080'][i % 5], q = x + (i - (n - 1) / 2) * gap, k = i % 2 ? 1 : 1.25; b.line(0.3).lathe([[0, 0], [0.06, 0.01], [0.09, 0.08], [0.06, 0.15 * k], [0.035, 0.19 * k], [0.045, 0.23 * k], [0, 0.25 * k]], c, q, y, z, { seg: 9 }); limb(b.line(0), [[q, y + 0.23 * k, z], [q + 0.02, y + 0.3 * k, z], [q + 0.07, y + 0.32 * k, z]], 0.016, 0.008, VINE, { seg: 3, tube: 4 }); } };
// 濾水的大仙人掌：水從一頭進去，一節一節變清
export const sieve = (b, x, y, z, w, r, c = '#c9985a') => { const m = b.mt, n = Math.round(w / 0.62); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, k = 1 - 0.28 * abs(u * 2 - 1) ** 2.4; pod(b.line(0.7), x + (u - 0.5) * w, y + r * 0.22 + r * (1 - k), z, (w / n) * 1.3, r * 1.9 * k, r * 1.9 * k, mixc(c, '#7fc0a0', u), { n: 2.4, seg: 18 }); } b.use('glow').line(0); for (let i = 0; i < 9; i++) b.ball(0.05, '#a8f4ff', x + lerp(-0.42, 0.42, i / 8) * w, y + r * (1.1 + 0.5 * sin(i * 2.3)), z + r * 0.92, { seg: 5 }); b.use(m); roots(b.line(0.4), x, y, z, w * 0.42, r * 0.8, 6, r * 0.5, 0.11); leavesAt(b, x, y + r * 2.05, z, 5, r * 0.55, 0.7); };
// 蜂巢種子庫：一格一顆，封在蜜裡
export const comb = (b, x, y, z, nx, ny, s = 0.26) => { const m = b.mt, W = nx * s * 1.74, H2 = ny * s * 1.52; pod(b.line(0.8), x, y, z, W + 0.35, H2 + 0.35, 0.5, '#c98f4a', { n: 5, seg: 22 }); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = x - W / 2 + (i + 0.5 + (j % 2 ? 0.25 : -0.25)) * s * 1.74, h = y + 0.24 + (j + 0.5) * s * 1.52, k = (i * 5 + j * 3) % 7; b.line(0).cyl(s * 0.9, s * 0.9, 0.06, k % 3 ? '#ffd98a' : '#ffe9b8', q, h, z + 0.24, { seg: 6, rx: H }); b.ball(s * 0.34, ['#8a5c3a', '#6f9a3e', '#d9704a', '#5f7fb0', '#b0708a', '#e8b23a', '#7a4a2a'][k], q, h, z + 0.31, { seg: 6, scale: [1, 1.35, 0.6] }); } b.use('glow'); for (let i = 0; i < 4; i++) b.ball(0.07, '#ffe7a0', x + (i - 1.5) * W * 0.28, y + H2 + 0.42, z + 0.16, { seg: 6 }); b.use(m); leavesAt(b, x - W * 0.45, y + H2 + 0.25, z + 0.1, 4, 0.45, 0.5); leavesAt(b, x + W * 0.45, y + H2 + 0.2, z + 0.1, 4, 0.4, 0.5, 2); };
// 掛在牆上的莢：裝東西的地方，打開一條縫
export const cupboard = (b, x, y, z, w, h = 0.55) => { const n = Math.max(2, Math.round(w / 0.8)); limb(b.line(0.5), [[x - w / 2 - 0.1, y + h + 0.05, z - 0.05], [x, y + h + 0.16, z - 0.05], [x + w / 2 + 0.1, y + h + 0.05, z - 0.05]], 0.06, 0.05, SAP[3], { seg: 10, tube: 5 }); for (let i = 0; i < n; i++) { const q = x - w / 2 + ((i + 0.5) * w) / n, c = ['#b9cf7a', '#d8b07a', '#9cc4a0'][i % 3]; pod(b.line(0.6), q, y, z, (w / n) * 0.9, h, 0.4, c, { n: 2.5, seg: 14 }); b.line(0); pod(b, q, y + h * 0.2, z + 0.15, 0.05, h * 0.6, 0.12, '#fff0c0', { n: 2, seg: 8 }); } leavesAt(b, x, y + h + 0.12, z, 4, 0.34, 0.6); };
