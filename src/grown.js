// 塔樓的外形：三種長出來的房子。樹塔的枝條托住上層環，花苞塔一瓣一瓣包起來，露珠塔（研究）掛著一顆一顆的玻璃泡
// 裡面的房間不變：每層樓的半徑、樓高、電梯井都照 plan.js，外形只能比房間大，不能比房間小
import * as THREE from 'three';
import { B, V, PI, TAU, clamp, lerp, ease, rnd, seed, pick, sheet, mixc } from './kit.js';
import { TR, TF } from './plan.js';
import * as P from './props.js';

const { CREAM, PALE, CYAN, BLUE, ORANGE } = P, H = PI / 2, { sin, cos, min, max } = Math;
const TOPY = 27.4; // 上層環的底，離一樓地板多高
const BARK = ['#cdb08a', '#b9976c', '#d8c19c'], MOSS = ['#5f9440', '#79aa48', '#4f8638'], BLOOM = ['#f39ab8', '#f7b6cc', '#ffd86a', '#fff0f4'];
const PETAL = ['#fff4ea', '#ffeadf', '#fffaf2'];

const at = (r, a, y = 0) => [sin(a) * r, y, cos(a) * r];
const wrap = (b, L, a0, len, c, seg = 28) => b.add(new THREE.LatheGeometry(L.map(([r, y]) => new THREE.Vector2(max(r, 0.001), y)), max(3, Math.round((seg * len) / TAU)), a0, len), c);
// 牆的半徑：把每層樓的半徑連成一條平滑的線
const wall = (R) => (y) => { const f = clamp(y / TF, 0, R.length - 0.001), i = Math.floor(f), a = R[max(i - 1, 0)], b = R[i]; return lerp(a, b, ease(f - i)) + 0.02; };

// 會變細的枝條：r0 是根，r1 是尖
export function limb(b, pts, r0, r1, c, { seg = 16, tube = 7, pow = 1 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), F = curve.computeFrenetFrames(seg), X = [], I = [];
  for (let i = 0; i <= seg; i++) {
    const p = curve.getPointAt(i / seg), n = F.normals[i], q = F.binormals[i], r = lerp(r0, r1, (i / seg) ** pow);
    for (let j = 0; j <= tube; j++) { const a = (j / tube) * TAU, s = sin(a) * r, k = cos(a) * r; X.push(p.x + n.x * k + q.x * s, p.y + n.y * k + q.y * s, p.z + n.z * k + q.z * s); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < tube; j++) { const a = i * (tube + 1) + j, d = a + tube + 1; I.push(a, a + 1, d, a + 1, d + 1, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(X, 3)); g.setIndex(I); g.computeVertexNormals();
  return b.add(g, c);
}

// 垂下來的一小叢葉子
const hang = (b, x, y, z, a, n = 5, cs = P.LEAF) => {
  b.use('tleaf').line(0);
  for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5; P.leafy(b, x + u * cos(a), y, z - u * sin(a), a + rnd(-0.6, 0.6), rnd(-0.1, 0.6), rnd(0.5, 0.9), 0.14, cs[i % cs.length], 1.1); }
  b.use('tshell');
};
const vine = (b, r, a, y, len) => { b.use('tleaf').line(0); for (let k = 0; k < len; k += 0.4) P.leafy(b, ...at(r + sin(k * 2) * 0.05, a, y - k), a + (Math.round(k / 0.4) % 2 ? 0.9 : -0.9), -0.5, 0.55, 0.2, pick(k > len - 0.9 && rnd() < 0.4 ? BLOOM : P.LEAF), 0.4); b.use('tshell'); };

// 葉子形的露台：邊緣翹起來，接得住土和雨水
function leafDeck(b, a, y, r, len, w, c, planted = 4) {
  b.at(0, 0, 0, a, (b) => {
    const half = (v) => w * sin(PI * (0.3 + 0.7 * v)) ** 0.62 * (v > 0.98 ? 0.15 : 1);
    b.use('tshell').line(0.7); sheet(b, (u, v) => { const s = u * 2 - 1; return [s * half(v), y + s * s * 0.42 + ease((v - 0.55) / 0.45) * 0.62, r - 0.35 + v * len]; }, 6, 6, c, 0.16);
    for (const s of [-1, 1]) limb(b, [[s * w * 0.75, y - 1.0, r - 0.7], [s * w * 0.42, y - 0.42, r + len * 0.2], [s * w * 0.16, y + 0.1, r + len * 0.72]], 0.15, 0.05, BARK[1], { seg: 6, tube: 5 });
    b.line(0); for (let i = 0; i < planted; i++) { const u = planted > 1 ? (i / (planted - 1)) * 2 - 1 : 0, z = r + len * (0.72 - u * u * 0.3); P.plant(b, u * w * 0.62, y + 0.3, z, rnd(0.65, 1), 8, i % 3 === 1 ? BLOOM : P.LEAF); }
    for (const s of [-0.55, 0.4]) hang(b, s * w, y + 0.5, r + len * 0.8, 0, 5);
  });
}
// 大門：樹根彎成的拱
function door(b, r, c, glow) {
  const arch = (w, h, z, k = 0) => Array.from({ length: 11 }, (_, i) => { const q = PI - (i / 10) * PI; return [cos(q) * w * (1 + k * sin(i * 1.7) * 0.03), max(0, h * sin(q) ** 0.62) - (i % 10 ? 0 : 0.2), z]; });
  b.use('tshell').line(0.9); b.tube(arch(1.95, 3.05, r + 0.15, 1), 0.3, c, { seg: 22, tube: 7 }).tube(arch(2.35, 3.3, r - 0.2, -1), 0.36, mixc(c, '#8a6a48', 0.25), { seg: 22, tube: 7 });
  b.line(0).use('glowS').tube(arch(1.62, 2.75, r + 0.3), 0.055, glow, { seg: 22, tube: 5 }).use('tshell');
  for (const s of [-1, 1]) { P.plant(b, s * 2.9, 0, r + 0.7, 1.1, 12); P.plant(b, s * 2.5, 0, r + 1.3, 0.7, 8, BLOOM); }
}

// ---- 共同的底座：長滿苔的圓台、接進城環的管線、一整圈玻璃牆 ----
function base(b, k) {
  b.use('tshell').line(0.8).lathe([[9.1, -0.72], [9.1, -0.42], [8.6, -0.4], [8.6, -0.08], [8.5, 0], [6.2, 0], [6.2, -0.06], [0, -0.06]], PALE, 0, 0, 0, { seg: 44 });
  b.line(0); wrap(b, [[8.45, 0.02], [7.5, 0.34], [6.5, 0.4]], 0.5, TAU - 1.0, (x, y, z) => (sin(x * 1.7) + cos(z * 2.1) > 0.3 ? '#79aa48' : '#5f9440'), 40);
  for (let i = 0; i < 15; i++) { const a = 0.62 + ((i + 0.5) / 15) * (TAU - 1.24); if (Math.abs(a - PI) < 0.3) continue; P.plant(b, ...at(rnd(7.3, 8), a, 0.2), rnd(0.6, 1.05), 8, i % 4 === k ? BLOOM : undefined); if (i % 5 === k) P.tree(b, ...at(7.75, a, 0.1), 0.95, undefined, true); }
  [[-1.1, CYAN], [0, BLUE], [1.1, ORANGE]].forEach(([x, c], i) => {
    P.pipe(b.use('city'), P.bend([[x, 1.6 + i * 0.3, -6.2], [x, 1.6 + i * 0.3, -7.6], [x, -0.9, -7.6 - i * 0.02], [x, -1.6, -7.6]], 0.5), 0.26, c, i ? 'city' : 'flow', 20); b.use('city'); P.flange(b, x, 1.0, -7.6, 0.26);
  });
}
// 玻璃：從地板到屋頂都是窗，一樓正面留門洞。樓板的地方一圈窄窄的邊
function glass(b, G, floors, lip) {
  b.use('tpane').line(0); const L = Array.from({ length: floors * 3 + 1 }, (_, i) => { const y = (i / 3) * TF; return [G(y) - 0.12, y]; }), low = L.filter(([, y]) => y <= TF - 0.25).concat([[G(TF - 0.25) - 0.12, TF - 0.25]]);
  wrap(b, low, 0.28, TAU - 0.56, '#9fd0ea', 36); wrap(b, [[G(TF - 0.25) - 0.12, TF - 0.25], ...L.filter(([, y]) => y > TF - 0.2)], 0, TAU, '#9fd0ea', 36);
  b.use('tshell'); for (let i = 1; i <= floors; i++) { const y = i * TF, r = G(y); wrap(b, [[r - 0.14, y - 0.34], [r + 0.16, y - 0.2], [r + 0.2, y + 0.02], [r - 0.14, y + 0.14]], 0, TAU, lip, 36); }
}

// ---- 樹塔：好幾股樹幹往上扭，頂端分枝，托住上層環 ----
export function treeTower() {
  seed(311); const b = B(), G = wall(TR.home), T = 7 * TF, out = 0.32; b.out = true; base(b, 0); glass(b, G, 7, '#e2cfae');
  const N = 5; b.use('tshell');
  for (const dir of [1, -1]) for (let k = 0; k < N; k++) {
    const j = k * 2 + (dir > 0 ? 0 : 1), a0 = dir * (0.5 + (k / N) * TAU) + (k ? rnd(-0.16, 0.16) : 0), c = BARK[j % 3], fat = [0.86, 0.5, 0.66, 0.42, 0.74][(k + (dir > 0 ? 0 : 2)) % 5], twist = dir * [0.75, 1.5, 1.05, 1.9, 0.6][(k + (dir > 0 ? 0 : 3)) % 5];
    const run = (y) => at(G(y) + out + 1.5 * (1 - ease(y / 3.4)) * (0.75 + 0.25 * (k % 2)) + 0.12 * sin(y * 0.8 + k), a0 + twist * ease(y / (T * 1.15)) + 0.13 * sin(y * 0.42 + j * 1.9) * ease(y / 5), y - 0.3 * (y < 0.1));
    const path = [0, 1.1, 2.6, 5, 8, 11.5, 15, 18.5, 21.5, T].map(run); b.line(0.9);
    limb(b, path, fat, 0.32, (x, y, z) => mixc(c, MOSS[k % 3], clamp(0.75 - y * 0.11 + 0.35 * sin(x * 2.3 + y * 1.1 + z)) * 0.75), { seg: 30, tube: 7 });
    // 分枝：一枝往外、一枝往裡，尖端伸進環的底
    const p = run(T), a1 = Math.atan2(p[0], p[2]); b.line(0.7);
    for (const [da, r1, y1] of [[0.3 * dir, 8.6, TOPY + 0.55], [-0.5 * dir, 5.2 + (k % 2), TOPY + 0.2]]) limb(b, [p, at(lerp(G(T), r1, 0.45), a1 + da * 0.4, T + 1.5), at(r1, a1 + da, y1)], 0.34, 0.2, c, { seg: 8, tube: 6 });
  }
  door(b, TR.home[0], BARK[0], '#ffdf9a');
  // 葉子露台：正面每層一片，其他方向錯開
  for (let i = 1; i < 7; i++) { leafDeck(b, 0, i * TF - 0.12, G(i * TF), 1.9, 2.1 - i * 0.08, '#e9d8b4', 4); for (const a of [1.5, -1.9, 2.9]) leafDeck(b, a + i * 0.83, i * TF - 0.2, G(i * TF), 1.7 + 0.5 * (i % 2), 1.4, i % 2 ? '#cfe0a4' : '#e9d8b4', 3); }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + 0.2, y = (2 + (i % 5)) * TF; vine(b, G(y) + 0.28, a, y, rnd(1.6, 3)); }
  // 樹冠：枝條之間一團一團的葉子
  b.line(0); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 2.2 + 5.2 * Math.sqrt((i + 0.5) / 13); b.leaves(3, 1.0, rnd(1.0, 1.5), i % 6 === 5 ? ['#f0b8c8', '#e8a0b8'] : ['#5aa838', '#6cb23c', '#86c548', '#4f9a34'], ...at(r, a, T + 1.1 + (r / 8) * 1.5), [1.3, 0.55, 1.3]); }
  b.use('tshell').line(0.8).lathe([[4.7, -0.1], [4.6, 0.3], [2.6, 1.0], [0, 1.2]], '#8fb85a', 0, T, 0, { seg: 26 }); return b;
}

// ---- 花苞塔：一層一層的葉瓣，瓣縫透光，瓣尖往外翻，裡面兜著土 ----
export function budTower() {
  seed(312); const b = B(), G = wall(TR.home), T = 7 * TF; b.out = true; base(b, 1); glass(b, G, 7, PALE);
  const belly = (y) => 0.25 + 1.25 * sin(PI * clamp((y + 3) / (T + 5))) ** 1.4, n = 8;
  const bract = (a, y, h, wide, bulge, k) => {
    const shape = (v) => sin(PI * (0.26 + 0.74 * v) ** 0.9) ** 0.7, R0 = G(clamp(y, 0, T));
    b.use('tshell').line(0.75); sheet(b, (u, v) => {
      const s = u * 2 - 1, f = shape(v) * (v > 0.99 ? 0.1 : 1), q = a + s * wide * f, h1 = y + v * h - s * s * 0.5 * v, r = lerp(R0, G(clamp(h1, 0, T)), v) + 0.12 + bulge * sin(H * v) + 0.75 * ease((v - 0.72) / 0.28) - s * s * 0.42 * f;
      return at(r, q, h1);
    }, 5, 7, (x, h1) => { const v = clamp((h1 - y) / h), e = clamp(v * 1.25 - 0.45); return mixc(mixc('#c4e08e', PETAL[k % 3], ease(v * 2.6)), '#ff9fb0', e * 0.95); }, 0.12);
    const [x, , z] = at(R0 + bulge + 0.5, a); if (k % 2 === 0) { P.plant(b, x, y + h * 0.82, z, 0.7, 7, k % 4 ? P.LEAF : BLOOM); hang(b, x * 1.03, y + h * 0.98, z * 1.03, a, 4); }
  };
  for (let i = 0; i < 7; i++) for (let k = 0; k < n; k++) {
    const a = ((k + (i % 2) * 0.5) / n) * TAU, front = Math.abs(((a + PI) % TAU) - PI), y = i * TF - 0.25; if (front < 0.1 || (i === 0 && front < 0.75)) continue; // 正面留給窗和露台
    bract(a, y, TF * (front < 0.5 ? 1.0 : 1.32), front < 0.5 ? 0.2 : 0.3, belly(y + TF), k + i);
  }
  for (let i = 1; i < 7; i++) leafDeck(b, 0, i * TF - 0.12, G(i * TF), 1.5 + belly(i * TF) * 0.7, 2.0 - i * 0.06, '#f6e3d4', 4);
  door(b, TR.home[0], '#e8c9ae', '#ffd0c8');
  // 苞尖：最上面兩圈收起來
  for (const [m, y, h, r0, r1, w] of [[7, T - 0.4, 2.9, 4.9, 2.1, 0.5], [5, T + 0.5, 3.1, 3.5, 0.25, 0.68]]) for (let k = 0; k < m; k++) {
    const a = ((k + (m === 5 ? 0.3 : 0)) / m) * TAU; b.use('tshell').line(0.8); sheet(b, (u, v) => { const s = u * 2 - 1, f = cos(v * H * 0.96) ** 0.55; return at(lerp(r0, r1, v ** 1.5) + 0.5 * sin(PI * v) - s * s * 0.25, a + s * w * max(f, 0.08), y + v * h - s * s * 0.4 * v); }, 5, 7, (x, q) => mixc('#ffeadf', '#ff8fa6', clamp((q - y) / h) ** 1.4), 0.12);
  }
  b.line(0).use('glowS').ball(0.42, '#ffe0c0', 0, T + 3.55, 0, { seg: 10 }).use('city'); return b;
}

// ---- 露珠塔：每層樓的玻璃都鼓出來，莖上掛著一顆一顆養植物的玻璃泡 ----
const dew = (R, h, tip = 0.35) => Array.from({ length: 12 }, (_, i) => { const v = i / 11, q = v * PI; return [R * sin(q) ** 0.85 * (1 - tip * v * v * v), h * (0.5 - 0.5 * cos(q)) + tip * h * 0.35 * v ** 6]; });
export function dewTower() {
  seed(313); const b = B(), R = TR.lab, G = wall(R), T = 6 * TF; b.out = true; base(b, 2); const STEM = ['#8fbf6a', '#a9cf80', '#7aae5c'];
  for (let i = 0; i < 6; i++) {
    const y = i * TF, r = R[i], a0 = i ? 0 : 0.3, up = G(y + TF); b.use('tpane').line(0); wrap(b, Array.from({ length: 6 }, (_, j) => { const v = j / 5; return [lerp(r, up, v) - 0.05 + 0.72 * sin(PI * v) ** 0.8, y + 0.12 + v * (TF - 0.3)]; }), a0, TAU - a0 * 2, '#a8dcec', 36);
    b.use('tshell').line(0.7); wrap(b, [[up - 0.2, y + TF - 0.42], [up + 0.34, y + TF - 0.24], [up + 0.38, y + TF + 0.02], [up - 0.2, y + TF + 0.2]], 0, TAU, PALE, 36);
    b.line(0).use('glowS'); if (i % 2 === 0) b.ring(up + 0.42, 0.05, CYAN, 0, y + TF - 0.12, 0, { rx: H, seg: 40, tube: 5 });
  }
  // 莖：從地上爬到溫室，節上分出小枝，枝頭掛玻璃泡
  const n = 6; for (let k = 0; k < n; k++) {
    const a0 = 0.5 + (k / n) * TAU, tw = (k % 2 ? -1 : 1) * 1.5, run = (y) => at(G(min(y, T)) + 0.82 + 1.3 * (1 - ease(y / 3)) - 0.5 * ease((y - T + 2) / 3), a0 + tw * (y / T), y); b.use('tshell').line(0.8);
    limb(b, [-0.2, 1.2, 3, 6, 9.5, 13, 16.5, 19, T + 0.9].map(run), 0.42, 0.2, STEM[k % 3], { seg: 24, tube: 6 });
    for (const [q, y] of [[0, 4.6 + (k % 3) * 2.1], [1, 12 + (k % 3) * 2.4]]) {
      const s = (k + q) % 2 ? 1 : -1, a = a0 + tw * (y / T), rr = 0.95 + ((k * 3 + q * 2) % 4) * 0.24; if (Math.abs(((a + s * 0.2 + PI * 5) % TAU) - PI) < 0.42) continue; const e = at(G(y) + 1.55 + rr, a + s * 0.2, y - 0.4);
      limb(b, [run(y), at(G(y) + 1.5, a + s * 0.08, y + 1.5), [e[0], y + rr * 0.95, e[2]]], 0.2, 0.1, STEM[(k + 1) % 3], { seg: 7, tube: 5 });
      b.use('dome').line(0).lathe(dew(rr, rr * 2.1), '#c4f4ff', e[0], y - rr * 1.15, e[2], { seg: 16 }).use('tshell').lathe([[0, 0], [rr * 0.6, 0.14], [rr * 0.72, 0.5], [0, 0.52]], '#7a5a3c', e[0], y - rr * 1.12, e[2], { seg: 12 });
      P.plant(b, e[0], y - rr * 0.65, e[2], rr * 0.95, 9, (k + q) % 3 ? P.LEAF : BLOOM); b.use('tshell');
    }
    hang(b, ...at(G(T) + 0.7, a0 + tw, T - 0.2), a0 + tw, 5);
  }
  for (let i = 1; i < 6; i++) { leafDeck(b, 0, i * TF - 0.16, G(i * TF) + 0.2, 1.7, 1.75, '#d9ecc8', 3); if (i % 2) leafDeck(b, 2.6 + i, i * TF - 0.16, G(i * TF) + 0.2, 1.7, 1.4, '#d9ecc8', 3); }
  door(b, R[0], '#a9cf80', CYAN);
  // 頂上的大露珠：溫室
  b.use('tshell').line(0.9); wrap(b, [[3.9, T - 0.12], [4.35, T], [4.45, T + 0.5], [3.95, T + 0.62]], 0, TAU, PALE, 36);
  b.use('dome').line(0); const Q = Array.from({ length: 11 }, (_, i) => { const v = i / 10; return [4.0 * cos(v * H) ** 0.72 * (1 + 0.16 * sin(PI * v)), T + 0.55 + 5.6 * v ** 0.92 + 0.35 * v ** 8]; }); wrap(b, Q, 0, TAU, '#c4f0ff', 30);
  b.use('tshell').line(0.6); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; limb(b, Q.filter((_, j) => j % 2 === 0).map(([r, y], j) => at(max(r, 0.12) + 0.05, a + j * 0.09, y)), 0.13, 0.06, STEM[i % 3], { seg: 10, tube: 5 }); }
  b.line(0).use('glowS').ball(0.3, '#c8fff0', 0, T + 6.6, 0, { seg: 9 }).use('city'); return b;
}
