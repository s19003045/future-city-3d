// 三圈城環：中間是住人的標準模組（16 格一樣的），下面是花園環，上面還在蓋，最後一段由兩隻甲蟲船吊著
import * as THREE from 'three';
import { B, V, PI, TAU, clamp, lerp, ease, rnd, seed, sheet, dark, mixc, AIR } from './kit.js';
import { MID, TOP, LOW, BAY, FLOOR, N, prof, on, wide, GAP, LOWGAP, DECKW, state } from './plan.js';
import { Field, place, CITY } from './skin.js';
import { limb } from './grown.js';
import { CREAM, PALE, GREY, IRON, ORANGE, WOOD, OAK, STEEL, CYAN, AMBER, BLUE, LEAF as P_LEAF, plant, palm, tree, rail, pipe, flange, leafy, bed8 } from './props.js';

const DECK = '#e6d8c4', H = PI / 2, { sin } = Math;
const A = (o, dy) => Math.asin(clamp(Math.sign(dy) * Math.abs(dy / o.h) ** (N / 2), -1, 1)), AR = (o, dr) => Math.acos(clamp((Math.abs(dr) / o.w) ** (N / 2), 0, 1)); // 高度、離中線的距離 → 斷面上的角度
const sweep = (b, P, len, c, seg = 8) => b.add(new THREE.LatheGeometry(P.map(([r, y]) => new THREE.Vector2(r, y)), seg, -len / 2, len), c); // 沿著環轉一段
const belt = (b, o, a0, a1, off, len, c, n = 2, seg = 8) => sweep(b, Array.from({ length: n + 1 }, (_, i) => prof(o, lerp(a0, a1, i / n), off)), len, c, seg);
export const grid = (b, f, nu, nv, c) => { const P = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(...f(i / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, d = a + nu + 1; I.push(a, a + 1, d + 1, a, d + 1, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return b.add(g, c); };
// 肋骨：凸出外殼的一條深灰色框
const rib = (b, o, phi, w, off, a0, a1, c = IRON, n = 14) => { const q = (s, d) => (u, v) => on(o, phi + (s * w) / o.R, lerp(a0, a1, v), d(u)); grid(b, (u, v) => on(o, phi + (lerp(-w, w, u)) / o.R, lerp(a0, a1, v), off), 1, n, c); grid(b, q(1, (u) => lerp(off, -0.3, u)), 1, n, dark(c, 0.8)); grid(b, q(-1, (u) => lerp(-0.3, off, u)), 1, n, dark(c, 0.8)); };
const arcRail = (b, r, y, len, c = ORANGE, n = 6, h = 1.05) => rail(b, Array.from({ length: n + 1 }, (_, i) => { const a = lerp(-len / 2, len / 2, i / n); return [Math.sin(a) * r, y, Math.cos(a) * r]; }), h, c);
const polar = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r];

// ---- 中間那圈的一格：陶瓷板、窗帶、肋骨、太陽能板、光條、肚子上的水管 ----
const WIN = FLOOR.map((f, i) => (i < 4 ? [f - MID.y + 0.95, f - MID.y + 3.25] : [f - MID.y + 1.0, f - MID.y + 2.6]));
const LEAFEND = ['#8fc06a', '#a6cf7c', '#7fb35c'], BARK = ['#cdb08a', '#b9976c'];
// 外殼像一層一層的鱗片：每扇窗是一片葉子的形狀，上下兩層錯開，窗上一片往外翻的葉瓣擋雨遮陽
const EYES = 3, eye = (f, u) => Math.max(0, (Math.abs(Math.sin(PI * (u * EYES + (f % 2) * 0.5))) - 0.1) / 0.9) ** 0.62;
const edges = (f, u) => { const w0 = WIN[f][0] - 0.24, w1 = WIN[f][1] + 0.2, c = (w0 + w1) / 2 + 0.1, k = eye(f, u); return [lerp(c, w0, k), lerp(c, w1, k)]; };
function scales(b, s, top) { // s：0 外側，1 內側（對著能量光束）
  const o = MID, L = BAY, nu = s ? 12 : 24, side = (a) => (s ? PI - a : a), phi = (u) => ((s ? 1 - u : u) - 0.5) * L, U = (u) => (s ? 1 - u : u), p = (u, dy, off) => on(o, phi(u), side(A(o, dy)), off);
  b.line(0).use('pane'); for (let f = 0; f < 5; f++) { const a0 = A(o, WIN[f][0] - 0.3), a1 = A(o, WIN[f][1] + 0.26); belt(b, o, s ? PI - a1 : a0, s ? PI - a0 : a1, -0.22, L, '#8fc8e8', 2); }
  b.use('shell'); const skin = (lo, hi, nv) => grid(b, (u, v) => on(o, phi(u), side(lerp(lo(U(u)), hi(U(u)), v)), 0), nu, nv, CREAM);
  skin(() => -H, (u) => A(o, edges(4, u)[0]), 5); for (let f = 4; f > 0; f--) skin((u) => A(o, edges(f, u)[1]), (u) => A(o, edges(f - 1, u)[0]), 2); skin((u) => A(o, edges(0, u)[1]), () => top, 4);
  b.use('tshell'); for (let f = 0; f < 5; f++) for (const k of [0, 1]) grid(b, (u, v) => p(u, edges(f, U(u))[k], k ? lerp(-0.26, 0.1, v) : lerp(0.1, -0.26, v)), nu, 1, k ? '#e6cda4' : '#d9b98c');
  if (s) return; // 內側離人遠，不加葉瓣
  for (let f = 0; f < 5; f++) for (let i = 0; i < EYES; i++) {
    const c = (i + (f % 2 ? 0 : 0.5)) / EYES; if (f % 2 && i === 0) continue; const w = 0.47 / EYES, deep = f === 4 ? 0.6 : 1.05; b.line(0.5);
    sheet(b, (x, v) => { const q = x * 2 - 1, u = c + q * w, k = Math.max(0, 1 - Math.abs(q) ** 2.2); return p(clamp(u, -0.02, 1.02), edges(f, u)[1] + 0.5 * k * (1 - v) + 0.06 - 0.16 * v * v * k, 0.03 + deep * k * v ** 0.8); }, 8, 2, LEAFEND[(f + i) % 3], 0.1);
    if ((f + i) % 2) for (const q of [-0.4, 0.3]) plant(b, ...p(c + q * w, WIN[f][1] + 0.42, 0.5), 0.75, 7);
  }
}
// 樹根一樣的骨架，順著外殼往下抱住整圈
function root(b, phi, a0, a1, r, c, wob, n = 16) { limb(b, Array.from({ length: n + 1 }, (_, i) => on(MID, phi + (Math.sin(i * 1.15 + wob) * 0.42) / MID.R, lerp(a0, a1, i / n), 0.12 + r * 0.3)), r, r * 0.7, c, { seg: 26, tube: 6 }); }
function midBay(hatch) {
  seed(71); const b = B(), o = MID, L = BAY; b.out = true; const eave = A(o, 10.35), top = AR(o, DECKW[1]), topIn = PI - AR(o, DECKW[0]);
  scales(b, 0, top); scales(b, 1, PI - topIn);
  b.use('tshell').line(0.8); root(b, -L / 2, top, -H - 0.2, 0.62, BARK[0], 0.4); root(b, -L / 2, topIn, PI + H + 0.2, 0.5, BARK[0], 1.2); b.line(0.6); root(b, -L / 2 + 0.014, top, -H * 0.8, 0.34, BARK[1], 3.4); root(b, -L / 2 - 0.016, eave, -H * 0.7, 0.26, '#8f9f5c', 5);
  b.line(0).use('glowS'); for (const s of [0, 1]) { const f = (a0, a1) => (s ? [PI - a1, PI - a0] : [a0, a1]), q = A(o, -7.15), [a0, a1] = f(eave - 0.022, eave + 0.012), [c0, c1] = f(q - 0.02, q + 0.02); belt(b, o, a0, a1, 0.14, L, CYAN, 1); if (s) belt(b, o, c0, c1, 0.1, L, AMBER, 1); }
  // 屋頂的弧面：收光的葉片，一片疊一片，尖端朝外
  b.use('solar').line(0.5); for (const [row, n] of [[1, 5], [0, 5]]) for (let i = 0; i < n; i++) { const pc = ((i + (row ? 0.5 : 0)) / n - 0.5) * L + (row ? 0 : 0.5 * L) / n, a0 = lerp(eave, top, row ? 0.98 : 0.6), a1 = lerp(eave, top, row ? 0.38 : -0.06); sheet(b, (u, v) => { const q = u * 2 - 1, w = 0.58 * Math.sin(PI * (0.3 + 0.7 * v)) ** 0.7; return on(o, pc - q * w * (L / n), lerp(a0, a1, v) , 0.16 + 0.34 * v - q * q * 0.12); }, 4, 4, ['#2f8a78', '#58a86a', '#3c9a86'][(i * 2 + row) % 3], 0.09); }
  // 屋頂街區的地面
  const [r0, r1] = DECKW.map((d) => o.R + d), y = o.y + o.h, y1 = o.y + o.h * Math.sin(top) ** (2 / N) - 0.1, y0 = o.y + o.h * Math.sin(PI - topIn) ** (2 / N) - 0.1; b.use('shell'); sweep(b, [[r1, y1], [r1, y]], L, PALE); sweep(b, [[r1, y], [r0, y]], L, DECK); sweep(b, [[r0, y], [r0, y0]], L, PALE);
  b.use('city').line(0.5); sweep(b, [[r1 + 0.12, y - 0.3], [r1 + 0.12, y + 0.16], [r1 - 0.4, y + 0.16], [r1 - 0.4, y]], L, PALE); sweep(b, [[r0 + 0.4, y], [r0 + 0.4, y + 0.16], [r0 - 0.12, y + 0.16], [r0 - 0.12, y - 0.3]], L, PALE); arcRail(b, r1 - 0.14, y + 0.16, L, ORANGE, 7); arcRail(b, r0 + 0.14, y + 0.16, L, ORANGE, 5);
  // 肚子：發光水管和灰色支架
  const pp = Array.from({ length: 7 }, (_, i) => on(o, lerp(-L / 2, L / 2, i / 6), -1.3, 1.15)); pipe(b, pp, 0.42, CYAN, 'flow', 12); b.use('city'); for (const u of [-0.28, 0.28]) { const p = on(o, u * L, -1.3, 1.15), q = on(o, u * L, -1.3, -0.1); b.line(0.6).tube([q, p], 0.2, GREY, { seg: 1, tube: 6 }).add(new THREE.TorusGeometry(0.52, 0.13, 6, 14), GREY, ...p, { ry: u * L + H }); }
  { const a = A(o, -10.95), p = on(o, 0, a, 0.02), rx = -Math.asin(clamp((p[1] - on(o, 0, a, 1)[1]) / -1, -1, 1)); void rx; }
  // 檢修口：一格打開，露出藍色管線和掛著的工作平台
  { const p = on(o, 0.06, A(o, -7.9), 0.08), t = 0.32; b.at(p[0], p[1], p[2], 0.06, (b) => { if (!hatch) b.use('dark').line(0.7).box(1.9, 1.3, 0.2, PALE, 0, -0.65, 0, { r: 0.12, rx: t }).box(1.55, 0.95, 0.24, CREAM, 0, -0.48, 0.02, { r: 0.1, rx: t }).box(0.4, 0.08, 0.1, ORANGE, 0, -0.35, 0.22, { r: 0.03 });
    else { b.use('city').line(0.8).box(3, 2.3, 0.3, PALE, 0, -1.15, 0.0, { r: 0.12, rx: t }).box(2.5, 1.8, 0.34, '#2b3440', 0, -0.9, 0.03, { r: 0.05, rx: t }); for (let i = 0; i < 4; i++) b.tube([[-0.9 + i * 0.6, 0.8, 0.45], [-0.9 + i * 0.6, 0, 0.35], [-0.7 + i * 0.5, -0.8, 0.0]], 0.1, i % 2 ? CYAN : BLUE, { seg: 6, tube: 6 }); b.box(2.6, 1.9, 0.12, CREAM, 2.75, -0.7, 0.75, { r: 0.1, ry: -0.9 }); const Y = -2.6; b.box(4.6, 0.16, 2.2, ORANGE, 0, Y, 1.2, { r: 0.04 }); rail(b, [[-2.2, Y + 0.16, 0.3], [-2.2, Y + 0.16, 2.2], [0, Y + 0.16, 2.2], [2.2, Y + 0.16, 2.2], [2.2, Y + 0.16, 0.3]], 1.05, ORANGE); for (const s of [-1, 1]) b.tube([[s * 2.2, Y + 1.2, 0.4], [s * 2.2, 2.6, 0.9]], 0.04, IRON, { seg: 1, tube: 4 }); } }); }
  return b;
}

// ---- 城環上的花園（塔樓之間）、花園環、還在蓋的上層環 ----
const planter = (b, x, y, z, w, d, n, s = 0.7) => { b.use('city').line(0.7).box(w, 0.5, d, PALE, x, y, z, { r: 0.1 }).line(0).box(w - 0.25, 0.05, d - 0.25, '#5c3b22', x, y + 0.47, z); for (let i = 0; i < n; i++) plant(b, x - w / 2 + ((i + 0.5) / n) * w, y + 0.45, z + rnd(-0.2, 0.2) * d, s * rnd(0.8, 1.2), 11); };
const bench = (b, x, y, z, ry = 0) => b.at(x, y, z, ry, (b) => { b.use('city').line(0.6).box(2.2, 0.12, 0.6, WOOD, 0, 0.5, 0, { r: 0.04 }).box(2.2, 0.5, 0.1, WOOD, 0, 0.66, -0.3, { r: 0.04, rx: -0.12 }); for (const s of [-1, 1]) b.box(0.12, 0.5, 0.5, GREY, s * 0.85, 0, 0); });
const light = (b, x, y, z) => b.use('city').line(0.5).cyl(0.06, 0.1, 2.9, GREY, x, y, z, { seg: 7 }).line(0).use('glow').ball(0.24, '#ffdf9a', x, y + 3.05, z, { seg: 9 }).use('city');
function garden() { seed(83); const b = B(), y = MID.y + MID.h, R = MID.R; b.out = true; b.use('city').line(0); sweep(b, [[R + 6.9, y + 0.02], [R + 3.6, y + 0.02]], BAY * 1.1, '#d3bfa2'); sweep(b, [[R - 3.4, y + 0.03], [R - 9.9, y + 0.03]], 0.1, WOOD, 2); b.use('city'); planter(b, 0, y, R + 1.2, 3.2, 1.5, 4, 0.8); tree(b, 0, y + 0.4, R + 1.2, 1.35, ['#5aa838', '#78bc42', '#93cb4c'], true); planter(b, 0, y, R - 8.7, 2.6, 1.1, 4, 0.7); for (const s of [-1, 1]) { bench(b, s * 2.9, y, R + 1.2, s > 0 ? -H : H); light(b, s * 2.6, y, R - 2.4); } return b; }
function glasshouse(b, y, r, L = 13, R = 2.5) { const n = 7, half = (x, k, rr = R) => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * PI; return [x, y + Math.sin(a) * rr * k, r - Math.cos(a) * rr]; }); b.use('dome').line(0); grid(b, (u, v) => [lerp(-L / 2, L / 2, u), y + Math.sin(v * PI) * R * 1.12, r - Math.cos(v * PI) * R], 6, 10, '#c8f0ff'); b.use('city'); for (let i = 0; i <= n; i++) b.line(0.4).tube(half(-L / 2 + (i / n) * L, 1.12), 0.07, PALE, { seg: 12, tube: 5 }); for (const s of [-1, 1]) b.box(L, 0.3, 0.2, PALE, 0, y, r + s * R); b.box(L, 0.14, 0.14, PALE, 0, y + R * 1.12 - 0.05, r); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) bed8(b, -L / 3 + (i * L) / 3, y + 0.55, r + s * 1.55, L / 3 - 0.5, 0.9, 7); for (const s of [-1, 1]) b.line(0.3).box(L - 0.6, 0.5, 0.1, STEEL, 0, y + 0.05, r + s * 1.55); }
function topSide(b, o, L, open) { // 鋼架側面：深色內殼、窗、灰色斜撐、青光條
  const calyx = (x, y) => mixc('#6f9a4e', '#c8dc9a', clamp((y - o.y + 4) / 4)); b.line(0).use('dark'); belt(b, o, -H, A(o, -2.7), -0.5, L, calyx, 4); belt(b, o, PI - A(o, -2.7), PI + H, -0.5, L, calyx, 4); for (const s of [0, 1]) { const f = (y0, y1) => (s ? [PI - A(o, y1), PI - A(o, y0)] : [A(o, y0), A(o, y1)]); let [a0, a1] = f(-2.7, 1); b.use('pane'); belt(b, o, a0, a1, -0.5, L, '#8fc8e8', 3); [a0, a1] = f(1, 3.3); b.use('dark'); belt(b, o, a0, a1, -0.5, L, '#c8dc9a', 2); [a0, a1] = f(2.55, 2.75); b.use('glowS'); belt(b, o, a0, a1, 0.02, L, CYAN, 1); }
  b.use('city'); const n = 5; for (const s of [0, 1]) { const at = (u, dy, off = 0.05) => on(o, lerp(-L / 2, L / 2, u), s ? PI - A(o, dy) : A(o, dy), off), line = (dy, r, c) => b.line(0.8).tube(Array.from({ length: 7 }, (_, i) => at(i / 6, dy)), r, c, { seg: 12, tube: 6 }); line(2.2, 0.26, PALE); line(-2.9, 0.26, GREY); for (let i = 0; i < n; i++) { b.line(0.5).tube([at(i / n, -2.9), at((i + 0.5) / n, 2.2)], 0.15, STEEL, { seg: 1, tube: 5 }).tube([at((i + 0.5) / n, 2.2), at((i + 1) / n, -2.9)], 0.15, STEEL, { seg: 1, tube: 5 }); b.tube([at(i / n, -2.9), on(o, lerp(-L / 2, L / 2, i / n), -H, 0.1)], 0.14, GREY, { seg: 1, tube: 5 }); if (open) b.box(0.5, 0.5, 0.5, ORANGE, ...at((i + 0.5) / n, 2.2).map((v, j) => v - (j === 1 ? 0.25 : 0)), { r: 0.08 }); } }
}
function deckTop(b, o, L, c, half = 6.6) { const y = o.y + o.h, e = wide(o, y - 0.9) + 0.1; b.use('shell').line(0); sweep(b, [[o.R + e, y - 0.9], [o.R + half, y]], L, CREAM); sweep(b, [[o.R - half, y], [o.R - e, y - 0.9]], L, CREAM); b.use('city'); sweep(b, [[o.R + half, y], [o.R - half, y]], L, c); arcRail(b, o.R + half - 0.25, y, L, ORANGE, 6); arcRail(b, o.R - half + 0.25, y, L, ORANGE, 5); return y; }
const planks = (b, o, L, y) => { for (let i = -5; i <= 5; i++) sweep(b, [[o.R + i * 1.18 + 0.03, y + 0.012], [o.R + i * 1.18 - 0.03, y + 0.012]], L, dark(OAK, 0.8), 6); };
function topBay(L, kind) { seed(kind ? 97 : 96); const b = B(), o = TOP; b.out = true; topSide(b, o, L, false); const y = deckTop(b, o, L, WOOD); planks(b, o, L, y); if (kind) glasshouse(b, y, o.R - 2.4, 14); else { for (const x of [-5.4, 0, 5.4]) { planter(b, x, y, o.R - 3.4, 2.4, 1.5, 3, 0.8); palm(b, x, y + 0.4, o.R - 3.4, 1.35); } bench(b, -2.7, y, o.R - 3.2); bench(b, 2.7, y, o.R - 3.2); } for (const x of [-6, 6]) light(b, x, y, o.R + 5.2); planter(b, 0, y, o.R + 5.5, 5, 0.9, 6, 0.6); return b; }
// 花園環：彎彎的小路和一條小溪，高的樹、開花的灌木、蕨和草一層一層，不是一片平的草地
const LANE = (u) => 1.5 * sin(TAU * u), CREEK = (u) => -3.5 + 0.75 * sin(TAU * u + 2.2); // 每一格頭尾接得起來
const PETALS = ['#f0b0d0', '#ffd86a', '#fff4e0', '#c9a0e8', '#ff9fa8'];
// 垂著頭的鈴蘭燈
export const bell = (b, x, y, z, a, h = 3.1) => { const d = (k) => [x + sin(a) * k, z + Math.cos(a) * k], p = (k, q) => [d(k)[0], y + q, d(k)[1]]; b.use('tshell').line(0.5); limb(b, [p(0, -0.1), p(-0.1, h * 0.55), p(0.25, h * 0.95), p(0.9, h), p(1.25, h * 0.84)], 0.11, 0.045, '#8fb45e', { seg: 11, tube: 5 }); b.line(0.5).lathe([[0.05, 0.42], [0.2, 0.34], [0.27, 0.12], [0.36, 0]], '#fff4e4', ...p(1.25, h * 0.84 - 0.42), { seg: 9 }).line(0).use('glow').ball(0.16, '#ffdf9a', ...p(1.25, h * 0.84 - 0.36), { seg: 7 }); for (const s of [-1, 1]) leafy(b.use('tleaf'), x, y, z, a + s * 1.3, 0.9, 1.3, 0.26, '#6cb23c', 0.5); b.use('city'); };
const bush = (b, x, y, z, s, flower) => { b.use('tleaf').line(0); for (let i = 0; i < 4; i++) { const a = i * 2.1 + x; b.add(new THREE.IcosahedronGeometry(s * rnd(0.5, 0.72), 1), ['#5a9a3c', '#6cae44', '#7fb850', '#4f8c38'][i], x + sin(a) * s * 0.5 * (i > 0), y + s * (0.42 + 0.14 * (i % 2)), z + Math.cos(a) * s * 0.5 * (i > 0), { scale: [1, 0.82, 1] }); } if (flower) for (let i = 0; i < 11; i++) { const a = i * 2.4, q = s * (0.35 + 0.55 * (i / 11)); b.add(new THREE.IcosahedronGeometry(s * 0.1, 0), flower, x + sin(a) * q, y + s * (1.02 - 0.5 * (i / 11) ** 2), z + Math.cos(a) * q); } b.use('city'); };
function lowBay(L, kind) {
  seed(kind + 60); const b = B(), o = LOW, n = 6; b.out = true; b.line(0).use('shell');
  for (const s of [0, 1]) { const f = (a0, a1) => (s ? [PI - a1, PI - a0] : [a0, a1]), w0 = A(o, 0.1), w1 = A(o, 2.2), t = A(o, 2.75); let q = f(-H, w0); b.use('shell'); belt(b, o, ...q, 0, L, CREAM, n); q = f(w0, w1); b.use('pane'); belt(b, o, ...q, -0.16, L, '#8fc8e8', 2); q = f(w1, t); b.use('shell'); belt(b, o, ...q, 0, L, CREAM, 1); b.use('tshell').line(0.8); { const [c0, c1] = f(-1.4, t); limb(b, Array.from({ length: 11 }, (_, i) => on(o, -L / 2 + (Math.sin(i * 1.3 + kind) * 0.3) / o.R, lerp(c0, c1, i / 10), 0.16)), 0.42, 0.34, BARK[kind % 2], { seg: 16, tube: 6 }); } b.line(0).use('glowS'); q = f(A(o, -1.3), A(o, -1.12)); belt(b, o, ...q, 0.06, L, s ? CYAN : AMBER, 1); }
  const y = deckTop(b, o, L, '#8fb25c', 6.6), P = (u, r, h = 0) => polar(o.R + r, lerp(-L / 2, L / 2, u), y + h), ry = (u) => lerp(-L / 2, L / 2, u);
  // 起伏的草地：小路和溪邊低，兩側高
  const hill = (u, r) => 0.5 * clamp((Math.abs(r - LANE(u)) - 1.2) / 2) * clamp((Math.abs(r - CREEK(u)) - 0.5) / 1.1) * clamp((6.3 - Math.abs(r)) / 1.2) * (0.6 + 0.4 * sin(u * TAU * 2 + r));
  b.use('tshell').line(0); grid(b, (u, v) => { const r = lerp(6.35, -6.35, v); return P(u, r, 0.03 + hill(u, r)); }, 26, 20, (x, h, z) => mixc(mixc('#6f9a44', '#a8c866', clamp(0.5 + 0.5 * sin(x * 1.1 + z * 0.7))), '#c8d486', clamp((h - y) * 1.3)));
  const strip = (f, w, h, c, m, seg = 26) => { b.use(m).line(0); grid(b, (u, v) => P(u, f(u) + lerp(w, -w, v), h), seg, 2, c); };
  strip(LANE, 1.12, 0.07, '#cdb78e', 'city'); strip(LANE, 0.92, 0.085, '#e2cfa6', 'city'); strip(CREEK, 0.62, 0.05, '#a8a088', 'city'); strip(CREEK, 0.42, 0.075, '#5cc4e8', 'aqua'); b.use('city');
  for (let i = 0; i < 20; i++) { const u = rnd(), s = i % 2 ? 1 : -1; b.line(0.2).add(new THREE.IcosahedronGeometry(rnd(0.14, 0.3), 0), ['#b8b09c', '#9c9686', '#cfc6b0'][i % 3], ...P(u, CREEK(u) + s * rnd(0.5, 0.72), 0.08), { scale: [1, 0.6, 1] }); }
  // 小路跨過溪的踏腳石、坐的木頭
  const seat = (u, r) => { const [x, , z] = P(u, r); b.at(x, y + 0.05, z, ry(u) + (r > 0 ? PI : 0), (b) => { b.use('tshell').line(0.6).cyl(0.34, 0.38, 2.3, '#b98a55', 0, 0.34 - 1.15, 0, { rz: H, seg: 9 }).line(0); for (const s of [-1, 1]) b.cyl(0.3, 0.3, 0.03, '#e6c998', s * 1.16, 0.33, 0, { rz: H, seg: 9 }); }); b.use('city'); };
  const fern = (u, r, s) => plant(b, ...P(u, r, hill(u, r)), s, 9, ['#5a9a3c', '#7fb850', '#98c460']);
  if (kind) { // 野花和水邊：一棵開花的大樹，灌木一叢一叢
    tree(b, ...P(0.3, 4.3, 0.1), 1.9, ['#f0b8c8', '#e8a0b8', '#f6ccd8'], true); tree(b, ...P(0.84, -5.2, 0.1), 1.25, undefined, true); palm(b, ...P(0.08, -5.4, 0.1), 1.25);
    bush(b, ...P(0.62, 4.6, 0.2), 1.25, '#ffd86a'); bush(b, ...P(0.78, 5.2, 0.1), 0.95); bush(b, ...P(0.45, -5.5, 0.1), 1.05, '#c9a0e8'); bush(b, ...P(0.03, 5.0, 0.1), 1.1, '#fff4e0'); bell(b, ...P(0.14, LANE(0.14) + 1.5), ry(0.14) + PI); seat(0.66, LANE(0.66) + 1.9);
  } else { // 果園：三棵高低不同的果樹，樹下種菜和香草
    for (const [u, r, s, c] of [[0.2, 4.6, 1.75, '#f08a3a'], [0.56, 5.0, 1.35, '#e8564a'], [0.72, -5.3, 1.5, '#f0c040']]) { const [x, h, z] = P(u, r, 0.1); tree(b, x, h, z, s, undefined, true); b.use('tshell').line(0.3); for (let i = 0; i < 9; i++) { const a = i * 2.4, k = 0.92 * s; b.ball(0.13 * s, c, x + sin(a) * k, h + (2.15 + 0.35 * sin(i * 1.7)) * s, z + Math.cos(a) * k, { seg: 7 }); } b.use('city'); }
    bush(b, ...P(0.38, 5.4, 0.1), 0.95, '#ff9fa8'); bush(b, ...P(0.9, 4.9, 0.1), 1.2, '#f0b0d0'); bush(b, ...P(0.3, -5.5, 0.1), 1.0); bell(b, ...P(0.84, LANE(0.84) + 1.5), ry(0.84) + PI); seat(0.34, LANE(0.34) - 2.0);
    // 花藤彎成的門，從小路上跨過去
    const arch = (u, k) => Array.from({ length: 9 }, (_, i) => { const a = PI - (i / 8) * PI; return P(u + 0.004 * k * sin(i), LANE(u) + Math.cos(a) * (1.9 + 0.12 * k), Math.sin(a) ** 0.7 * (3.1 + 0.16 * k) - 0.1); }); b.use('tshell').line(0.5).tube(arch(0.5, 0), 0.13, '#a9784a', { seg: 18, tube: 6 }).tube(arch(0.5, 1), 0.08, '#8fb45e', { seg: 18, tube: 5 });
    for (let i = 1; i < 16; i++) { const a = PI - (i / 16) * PI, [x, h, z] = P(0.5, LANE(0.5) + Math.cos(a) * 1.95, Math.sin(a) ** 0.7 * 3.15); for (let j = 0; j < 3; j++) leafy(b.use('tleaf').line(0), x, h, z, i + j * 2.1, -0.8, 0.5, 0.13, j ? P_LEAF[(i + j) % 4] : PETALS[i % 5], 0.7); } b.use('city');
  }
  for (let i = 0; i < 15; i++) { const u = (i + rnd(0.2, 0.8)) / 15, s = i % 2 ? 1 : -1; fern(u, LANE(u) + s * rnd(1.45, 2.0), rnd(0.45, 0.75)); }
  for (let i = 0; i < 16; i++) { const u = (i + 0.5) / 16, r = i % 3 ? rnd(3.2, 6) : rnd(-6, -4.7); plant(b, ...P(u, r, hill(u, r) * 0.9), rnd(0.5, 0.9), 7, i % 2 ? [PETALS[i % 5], PETALS[(i + 1) % 5], '#7fb850'] : undefined); }
  return b;
}

// 斷面的形狀，off 往外多寬
const section = (o, k = 1) => { const S = new THREE.Shape(); for (let i = 0; i < 40; i++) { const [r, y] = prof(o, (i / 40) * TAU); const x = (r - o.R) * k, h = (y - o.y) * k; i ? S.lineTo(x, h) : S.moveTo(x, h); } return S; };
const at = (o, i, n, k = 1) => { const [r, y] = prof(o, (i / n) * TAU); return [(r - o.R) * k, (y - o.y) * k]; };
// 接頭：白色卡榫、黃色斜撐、定位銷、青色密封圈、藍橘水管接頭。s 是朝哪一邊
export function connector(b, o, phi, s) {
  b.at(...polar(o.R, phi, o.y), phi, (b) => { b.use('city').line(0).add(new THREE.ShapeGeometry(section(o, 0.93)), '#4a4038', -s * 0.5, 0, 0, { ry: (s * PI) / 2 }); const X = s * 0.05, z = (v) => -s * v;
    b.line(0.8); for (let i = -2; i < 2; i++) b.tube([[X - s * 0.2, -2.6, z(i * 3 + 0.4)], [X - s * 0.2, 2.6, z(i * 3 + 2.6)]], 0.2, ORANGE, { seg: 1, tube: 6 }).tube([[X - s * 0.35, 2.6, z(i * 3 + 0.4)], [X - s * 0.35, -2.6, z(i * 3 + 2.6)]], 0.2, ORANGE, { seg: 1, tube: 6 });
    const n = 26; for (let i = 0; i < n; i++) { const [r, y] = at(o, i, n, 0.955), a = Math.atan2(y, r); if ((i + (s > 0 ? 0 : 1)) % 2) b.box(1.5, 0.72, 0.95, PALE, X + s * 0.35, y - 0.36, z(r), { r: 0.1, rx: s * a }); }
    b.line(0).use('glow').tube(Array.from({ length: 30 }, (_, i) => { const [r, y] = at(o, i, 30, 0.84); return [X + s * 0.12, y, z(r)]; }), 0.13, CYAN, { seg: 60, tube: 6, closed: true }).use('city');
    for (const [r, y] of [[-5.6, 0], [5.6, 0], [0, 2.6]]) b.line(0.8).cyl(0.46, 0.46, 0.3, GREY, X, y - 0.15, z(r), { rz: H, seg: 16 }).cyl(s > 0 ? 0.24 : 0.36, 0.28, 1.3, STEEL, X + s * 0.8, y - 0.65, z(r), { rz: -s * H, seg: 12 });
    for (const [r, y, c] of [[-2.2, -1, BLUE], [2.2, -1, ORANGE], [-3.8, 1.2, BLUE], [3.8, 1.2, ORANGE]]) b.line(0.8).cyl(0.52, 0.52, 0.8, c, X + s * 0.3, y - 0.4, z(r), { rz: H, seg: 16 }).cyl(0.66, 0.66, 0.2, STEEL, X + s * 0.6, y - 0.1, z(r), { rz: H, seg: 16 }).line(0).cyl(0.36, 0.36, 0.1, '#16242f', X + s * 0.72, y - 0.05, z(r), { rz: H, seg: 14 }); });
}
// 花園環的兩頭：觀景窗
const endWall = (b, o, phi, s) => b.at(...polar(o.R, phi, o.y), phi, (b) => { b.use('city').line(0.8).add(new THREE.ExtrudeGeometry(section(o, 1.0), { depth: 0.6, bevelEnabled: false }), CREAM, s > 0 ? 0 : -0.6, 0, 0, { ry: H }).add(new THREE.ExtrudeGeometry(section(o, 0.72), { depth: 0.7, bevelEnabled: false }), IRON, s > 0 ? 0 : -0.7, -0.1, 0, { ry: H }).line(0).use('glow').add(new THREE.ShapeGeometry(section(o, 0.66)), '#7fb8d4', s * 0.72, -0.1, 0, { ry: s * H }).use('city'); for (let i = -2; i <= 2; i++) b.line(0.4).box(0.14, 3.6, 0.14, PALE, s * 0.74, -1.9, i * 2); arc(b, s); }), arc = (b, s) => rail(b, [[s * 0.2, LOW.h, -6.3], [s * 0.2, LOW.h, -2], [s * 0.2, LOW.h, 2], [s * 0.2, LOW.h, 6.3]], 1.05, ORANGE);

// ---- 甲蟲船：打開翅鞘，拍著透明的翅膀，用絲把一段環吊起來。飛得慢，聲音很小 ----
export function ship(b) {
  b.use('city').line(1.1).ball(2.5, CREAM, 0, 0, -0.6, { scale: [1.05, 0.78, 1.7], seg: 20 }).ball(1.5, '#3f86c8', 0, 0.35, 3.7, { scale: [1.15, 0.85, 0.95], seg: 16 }).line(0.6).ball(0.5, '#23303f', 0, 0.1, 5.0, { scale: [1.6, 0.7, 0.6], seg: 10 });
  for (const s of [-1, 1]) {
    b.use('tshell').line(1).at(s * 1.1, 1.5, 1.6, 0, (b) => { grid(b, (u, v) => { const a = (u - 0.5) * 2, k = sin(PI * (0.04 + 0.96 * v) ** 0.7) ** 0.6; return [s * (0.3 + 1.5 * v + (a + 1) * 1.15 * k), 0.5 + 2.6 * v ** 0.8 - a * a * 0.5 * k - (a + 1) * 0.5 * k, 0.4 - 5.6 * v + (1 - v) * 0.3]; }, 8, 12, (x, y, z) => (Math.hypot((x - s * 2.6) * 1.1, (z + 2.3) * 0.9) < 0.75 ? '#fff1d0' : ORANGE)); });
    b.use('city').line(0.5).ball(0.42, '#23303f', s * 1.15, 0.75, 4.55, { seg: 10 }).tube([[s * 0.4, 1.2, 4.7], [s * 0.9, 2.1, 5.8], [s * 1.6, 2.2, 6.6]], 0.07, IRON, { seg: 6, tube: 5 }).ball(0.16, s > 0 ? '#ff9a5a' : '#8affa0', s * 1.6, 2.2, 6.6, { seg: 7 });
    for (const z of [2.2, 0, -2.4]) b.tube([[s * 1.8, -0.6, z], [s * 3.1, -0.5, z + 0.2], [s * 3.5, -1.9, z + 0.4]], 0.13, IRON, { seg: 6, tube: 6 });
  }
  b.line(0).use('glow').ring(1.2, 0.1, CYAN, 0, -1.62, -0.4, { rx: H, seg: 22, tube: 5 }).use('city'); return b;
}
const wing = () => { const b = B().use('dome').line(0); for (const s of [0, 1]) grid(b, (u, v) => [0.2 + v * 6.4, 0, (u - 0.5) * (0.5 + 2.7 * sin(PI * v ** 0.8) ** 0.7) - v * (s ? 2.6 : 0.6) - s * 1.2], 3, 9, '#dff4ff'); return b.build({ cast: false, receive: false, live: true }); };
// 機械手臂
const arm = (b, x, y, z, ry) => b.at(x, y, z, ry, (b) => { b.use('city').line(0.8).cyl(0.7, 0.85, 0.5, GREY, 0, 0, 0, { seg: 16 }).cyl(0.42, 0.5, 0.9, PALE, 0, 0.5, 0, { seg: 14 }).ball(0.5, ORANGE, 0, 1.6, 0, { seg: 12 }).tube([[0, 1.6, 0], [0, 3.6, 0.6]], 0.27, PALE, { seg: 1, tube: 10 }).ball(0.42, ORANGE, 0, 3.7, 0.62, { seg: 12 }).tube([[0, 3.7, 0.62], [0, 3.5, 2.7]], 0.22, PALE, { seg: 1, tube: 10 }).ball(0.3, ORANGE, 0, 3.5, 2.75, { seg: 10 }).box(0.5, 0.2, 0.3, IRON, 0, 3.3, 3.05); for (const s of [-1, 1]) b.box(0.1, 0.16, 0.6, IRON, s * 0.2, 3.3, 3.4); });

export function makeRings(scene, G) {
  const F = {}, turn = (n, L, p0) => Array.from({ length: n }, (_, i) => place(0, 0, 0, p0 + (i + 0.5) * L));
  F.mid = new Field(scene, midBay(false), Array.from({ length: 16 }, (_, i) => i).filter((i) => i !== 15).map((i) => place(0, 0, 0, i * BAY)), { near: 42, cast: true }); F.hatch = new Field(scene, midBay(true), [place(0, 0, 0, 15 * BAY)], { near: 42, cast: true });
  F.garden = new Field(scene, garden(), Array.from({ length: 12 }, (_, i) => place(0, 0, 0, (i * TAU) / 12)), { near: 40, cast: true });
  const TL = (TAU - GAP.half * 2) / 14, T0 = GAP.a + GAP.half, LL = (TAU - LOWGAP * 2) / 10; const tops = turn(14, TL, T0), lows = turn(10, LL, LOWGAP);
  F.topA = new Field(scene, topBay(TL, 0), tops.filter((_, i) => i % 2 === 0), { near: 40, cast: true }); F.topB = new Field(scene, topBay(TL, 1), tops.filter((_, i) => i % 2), { near: 40, cast: true });
  F.lowA = new Field(scene, lowBay(LL, 0), lows.filter((_, i) => i % 2 === 0), { near: 40, cast: true }); F.lowB = new Field(scene, lowBay(LL, 1), lows.filter((_, i) => i % 2), { near: 40, cast: true });
  const b = B(); connector(b, TOP, GAP.a + GAP.half, -1); connector(b, TOP, GAP.a - GAP.half, 1); endWall(b, LOW, LOWGAP, -1); endWall(b, LOW, -LOWGAP, 1);
  // 四條橋，把環接到塔上
  for (const o of [LOW, MID, TOP]) for (let i = 0; i < 4; i++) b.at(0, o.y, 0, PI / 4 + i * H, (b) => { const r0 = o === LOW ? 13 : o === MID ? 6 : 2.4, r1 = o.R - o.w + 0.8; b.use('city').line(1).box(3.4, 1.1, r1 - r0, CREAM, 0, -1, (r0 + r1) / 2, { r: 0.35 }).line(0).box(2.5, 0.06, r1 - r0, DECK, 0, 0.1, (r0 + r1) / 2); for (const s of [-1, 1]) rail(b, Array.from({ length: 7 }, (_, j) => [s * 1.5, 0.1, lerp(r0 + 0.5, r1 - 0.3, j / 6)]), 1, ORANGE); limb(b.line(0.8), o === LOW ? [[0, -7.7, 15.4], [0.3, -5.6, 16.2], [-0.25, -2.8, 20], [0, -0.9, 27]] : o === MID ? [[0, -7.5, 9], [0.3, -4.6, 11.5], [-0.2, -2, 17], [0, -0.8, 25]] : [[0, -6.5, 6], [0.25, -3.6, 9], [-0.2, -1.7, 16], [0, -0.8, 27]], 0.6, 0.22, BARK[i % 2], { seg: 12, tube: 7 }); b.line(0).use('glow').box(0.3, 0.1, r1 - r0 - 1, CYAN, 0, -1.08, (r0 + r1) / 2).use('city'); });
  const still = b.build({ cell: 40 }); G.add(still);

  // ---- 吊裝：最後一段 ----
  const hoist = new THREE.Group(), L = GAP.half * 2 - 0.02, o = TOP, y = o.y + o.h, c = B(); seed(140); c.out = true; topSide(c, o, L, true); deckTop(c, o, L, WOOD); planks(c, o, L, y); glasshouse(c, y, o.R - 2.4, 9); for (const x of [-8.2, 8.2]) { planter(c, x, y, o.R - 3, 2.2, 1.6, 3, 0.8); palm(c, x, y + 0.4, o.R - 3, 1.5); } connector(c, o, L / 2, 1); connector(c, o, -L / 2, -1);
  for (const s of [-1, 1]) for (const r of [-4.6, 4.6]) { const [x, , z] = polar(o.R + r, s * 0.13, 0); c.use('city').line(0.9).box(1.1, 1.3, 0.5, ORANGE, x, y, z, { r: 0.2 }).ring(0.42, 0.13, IRON, x, y + 1.4, z, { seg: 14, tube: 6 }); }
  { const [x, , z] = [0, 0, o.R + 11.4], Y = o.y - 3.6; c.use('city').line(0.9).box(9, 0.24, 3, WOOD, x, Y, z, { r: 0.05 }).box(9.3, 0.3, 0.2, ORANGE, x, Y - 0.05, z + 1.5).box(9.3, 0.3, 0.2, ORANGE, x, Y - 0.05, z - 1.5); rail(c, [[-4.5, Y + 0.24, z - 1.4], [-4.5, Y + 0.24, z + 1.4], [-1.5, Y + 0.24, z + 1.4], [1.5, Y + 0.24, z + 1.4], [4.5, Y + 0.24, z + 1.4], [4.5, Y + 0.24, z - 1.4]], 1.05); for (const s of [-1, 1]) c.line(0.5).tube([[s * 4.3, Y + 0.2, z - 1.3], [s * 4.3, y - 0.6, o.R + 6.6]], 0.08, IRON, { seg: 1, tube: 5 }).tube([[s * 4.3, Y + 0.2, z + 1.3], [s * 4.3, y - 0.6, o.R + 6.6]], 0.08, IRON, { seg: 1, tube: 5 }); arm(c, 2.6, Y + 0.24, z, PI + 0.3); }
  const seg = c.build({ live: true }); seg.traverse((m) => { if (m.isMesh) m.userData.scenery = false; }); hoist.add(seg);
  const silk = new THREE.MeshBasicMaterial({ color: '#eaf6ff', transparent: true, opacity: 0.85 }), flap = [], craft = new THREE.Group(); for (const s of [-1, 1]) { const S = ship(B()).build({ cast: true, live: true }), [x, , z] = polar(o.R, s * 0.13, 0); S.position.set(x, y + 13, z); S.rotation.y = s * 0.13 + H; craft.add(S); for (const k of [-1, 1]) { const w = wing(), P = new THREE.Group(); w.scale.x = k; w.traverse((o) => { o.raycast = () => {}; o.userData.skip = true; }); P.add(w); P.position.set(k * 0.9, 1.75, 0.6); S.add(P); flap.push([P, k]); } for (const r of [-4.6, 4.6]) { const e = polar(o.R + r, s * 0.13, y + 1.3), g = new THREE.CylinderGeometry(0.07, 0.07, 1, 5, 1, true), a = V(x, y + 11.5, z), q = V(...e), m = new THREE.Mesh(g, silk); m.position.copy(a).lerp(q, 0.5); m.scale.y = a.distanceTo(q); m.quaternion.setFromUnitVectors(V(0, 1, 0), a.clone().sub(q).normalize()); m.renderOrder = 7; m.raycast = () => {}; craft.add(m); } } hoist.add(craft);
  hoist.userData.live = true; G.add(hoist); const outer = new THREE.Vector2(Math.sin(GAP.a), Math.cos(GAP.a)); hoist.rotation.y = GAP.a;
  const st = { k: 0.36, goal: 0.36, speed: 1, away: 0 }; // k：0 吊得高高的，0.7 對準，1 接上
  return { F, hoist, craft, st, update(t, dt) {
    st.k += clamp(st.goal - st.k, -dt * st.speed, dt * st.speed); const up = 13 * (1 - ease(st.k / 0.62)) + 2.6 * (1 - ease((st.k - 0.74) / 0.26)), out = 7.5 * (1 - ease((st.k - 0.2) / 0.5)), sw = 1 - ease((st.k - 0.5) / 0.4); hoist.position.set(outer.x * out + Math.sin(t * 0.3) * 0.5 * sw, up + Math.sin(t * 0.6) * 0.4 * sw, outer.y * out + Math.cos(t * 0.23) * 0.5 * sw); hoist.rotation.y = GAP.a + (0.05 + Math.sin(t * 0.21) * 0.012) * sw; state.joined = st.k > 0.995;
    st.away += clamp((state.joined ? 1 : 0) - st.away, -dt * 0.4, dt * 0.25); const f = ease(st.away); craft.position.y = f * 26; craft.visible = true; silk.opacity = 0.85 * (1 - ease(st.away * 5)); silk.visible = silk.opacity > 0.01; for (const [P, k] of flap) P.rotation.z = k * (0.35 + 0.5 * Math.sin(t * 21));  }, show(cam, hide, far) { for (const k in F) F[k].update(cam, hide ? () => k !== 'garden' : null, far); } };
}
void CITY; void AIR; void leafy; void flange;
