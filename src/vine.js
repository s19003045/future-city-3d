// 藤脈：從塔底長出去的一條活的藤，露珠車在上面滑。沒有橋墩，藤自己往下長氣根撐住
import * as THREE from 'three';
import { B, V, PI, TAU, MAT, clamp, ease, lerp, rnd, seed, pick } from './kit.js';
import { VINE, height, parts } from './land.js';
import { tinyPerson } from './crew.js';
import { toWorld } from './plan.js';

// 露珠車：下半是乳白的殼，上半是透明的水滴，裡面坐兩個人。車站裡停著的也是這一種
export function dropCar(c, mat = 'city', riders = true) {
  c.use(mat).line(0).lathe([[0, -1.25], [0.9, -1.1], [1.5, -0.55], [1.66, 0], [1.5, 0.06], [0, 0.06]], '#fbf4ea', 0, 0, 0, { seg: 20, scale: [1, 1, 1.28] }).lathe([[1.68, -0.08], [1.74, 0.03], [1.68, 0.14]], '#ffb44a', 0, 0, 0, { seg: 20, scale: [1, 1, 1.28] }).use('glow').ball(0.4, '#8fffd8', 0, -1.2, 0, { seg: 9, scale: [1.5, 0.5, 2] });
  c.use(mat).box(1.8, 0.4, 0.7, '#7ab89a', 0, 0.05, -0.75, { r: 0.12 }).ball(0.5, '#6cb23c', 0, 0.35, 1.15, { seg: 7 }).ball(0.2, '#f39ab8', 0.3, 0.62, 1.2, { seg: 6 });
  if (riders) for (const [x, w] of [[-0.45, true], [0.48, false]]) { const p = tinyPerson(w); for (const g of p.parts) { g.scale(0.62, 0.62, 0.62).translate(x, 0.02, -0.55); g.userData.mt = mat; c.parts.push(g); } }
  c.use('dome').lathe([[1.62, 0.1], [1.66, 0.55], [1.45, 1.25], [0.95, 1.85], [0.4, 2.3], [0, 2.75]], '#bff4ff', 0, 0, 0, { seg: 22, scale: [1, 1, 1.28] });
}

// 從城環一樓的窗邊往下滑，接到山谷裡那條藤
const cityPt = (phi, r, y) => V(...toWorld(Math.sin(phi) * r, y, Math.cos(phi) * r));
export const RISE = (() => { const { curve, end } = VINE, goal = cityPt(-1.97, 75, 14.4), p = V(); let uj = 0, m = 1e9; for (let u = 0; u < end; u += 0.002) { const d = curve.getPointAt(u, p).distanceTo(goal); if (d < m) { m = d; uj = u; } }
  const c = new THREE.CatmullRomCurve3([cityPt(-0.7, 60.6, 36.6), cityPt(-0.88, 62.4, 35.8), cityPt(-1.013, 62.7, 35.3), cityPt(-1.178, 63, 34.8), cityPt(-1.42, 65, 33), cityPt(-1.64, 67.6, 28.4), cityPt(-1.82, 70.6, 21), curve.getPointAt(uj), curve.getPointAt(uj + 0.02), curve.getPointAt(uj + 0.04)], false, 'catmullrom', 0.5); let k = 0; m = 1e9; for (let u = 0.5; u < 1; u += 0.002) { const d = c.getPointAt(u, p).distanceTo(curve.getPointAt(uj + 0.02)); if (d < m) { m = d; k = u; } } return { curve: c, join: uj + 0.02, end: k }; })();

export function makeVine(scene) {
  const { curve, end } = VINE, L = curve.getLength(), n = 110, F = []; for (let i = 0; i <= n; i++) { const u = (i / n) * end, p = curve.getPointAt(u), t = curve.getTangentAt(u), s = V(t.z, 0, -t.x).normalize(); F.push([p, s, t]); }
  const b = B(); seed(606); b.use('bark').line(0); const strand = (k, r, w, c) => b.tube(F.filter((_, i) => i % 2 === 0).map(([p, s], i) => { const a = i * 0.42 + (k * TAU) / 3; return [p.x + s.x * Math.cos(a) * w, p.y - 1 + Math.sin(a) * w * 0.7, p.z + s.z * Math.cos(a) * w]; }), r, c, { seg: 170, tube: 7 }); strand(0, 0.8, 1.0, '#7a6a3e'); strand(1, 0.68, 1.05, '#5f7a3c'); strand(2, 0.6, 1.1, '#8a7a4a');
  b.use('glow'); for (const s of [-1, 1]) b.tube(F.filter((_, i) => i % 3 === 0).map(([p, q]) => [p.x + q.x * s * 1.5, p.y + 0.16, p.z + q.z * s * 1.5]), 0.17, '#8fffd8', { seg: 110, tube: 4 }); b.use('bark');
  { const R = RISE.curve, m = 60, G = []; for (let i = 0; i <= m; i++) { const u = (i / m) * RISE.end, p = R.getPointAt(u), t = R.getTangentAt(u); G.push([p, V(t.z, 0, -t.x).normalize()]); } for (const [k, r, c] of [[0, 0.62, '#7a6a3e'], [1, 0.55, '#5f7a3c'], [2, 0.5, '#8a7a4a']]) b.use('bark').tube(G.filter((_, i) => i % 2 === 0).map(([p, s], i) => { const a = i * 0.5 + (k * TAU) / 3; return [p.x + s.x * Math.cos(a) * 0.9, p.y - 1 + Math.sin(a) * 0.62, p.z + s.z * Math.cos(a) * 0.9]; }), r, c, { seg: 90, tube: 7 });
    b.use('glow'); for (const s of [-1, 1]) b.tube(G.filter((_, i) => i % 3 === 0).map(([p, q]) => [p.x + q.x * s * 1.5, p.y + 0.16, p.z + q.z * s * 1.5]), 0.17, '#8fffd8', { seg: 60, tube: 4 });
    // 從城環底下伸出來托住它的枝條、窗邊的一片葉子月臺
    b.use('bark'); for (const [f, y] of [[-0.92, 34.4], [-1.18, 33.4], [-1.42, 32.4]]) { const a = cityPt(f, 58, y + 2.2), c = cityPt(f - 0.02, 61.4, y - 0.8), d = cityPt(f - 0.03, 63.4, y + 0.4); b.tube([a, c, d].map((v) => v.toArray()), 0.42, '#8a7a4a', { seg: 9, tube: 7 }); }
    b.use('blade'); for (let i = 0; i < 90; i++) { const [p, s] = G[Math.floor(rnd(m))], k = rnd() < 0.5 ? -1 : 1, q = rnd(0.9, 1.8), x = p.x + s.x * k, z = p.z + s.z * k, y = p.y - rnd(0.6, 1.4), a = rnd(TAU), dx = Math.sin(a), dz = Math.cos(a); b.quad([x, y, z], [x + dx * q * 0.5 + dz * q * 0.3, y - 0.1, z + dz * q * 0.5 - dx * q * 0.3], [x + dx * q, y - q * 0.5, z + dz * q], [x + dx * q * 0.5 - dz * q * 0.3, y - 0.1, z + dz * q * 0.5 + dx * q * 0.3], pick(['#4f9a34', '#6cb23c', '#86c548', '#f39ab8'])); } b.use('bark'); }
  // 氣根
  const len = L * end; for (let d = 30; d < len - 8; d += 19) { const u = d / L, p = curve.getPointAt(u), t = curve.getTangentAt(u); for (let k = 0; k < 3; k++) { const a = Math.atan2(t.x, t.z) + (k * TAU) / 3 + rnd(-0.4, 0.4), h = p.y - height(p.x, p.z), R = Math.min(5.5, 1.4 + h * 0.2), x = p.x + Math.sin(a) * R, z = p.z + Math.cos(a) * R; b.tube([[p.x, p.y - 0.8, p.z], [lerp(p.x, x, 0.3), p.y - h * 0.42, lerp(p.z, z, 0.3)], [x, height(x, z) - 1, z]], lerp(0.5, 0.72, rnd()), pick(['#7a6a3e', '#8a7a4a', '#6a7a42']), { seg: 7, tube: 6 }); } }
  // 葉子、小花
  b.use('blade'); for (let i = 0; i < 330; i++) { const [p, s] = F[Math.floor(rnd(n))], k = rnd() < 0.5 ? -1 : 1, w = rnd(0.7, 1.5), x = p.x + s.x * k * w, z = p.z + s.z * k * w, y = p.y - rnd(0.6, 1.5), q = rnd(1.1, 2.2), a = Math.atan2(s.x * k, s.z * k) + rnd(-0.9, 0.9), dx = Math.sin(a), dz = Math.cos(a), c = i % 9 === 0 ? pick(['#f39ab8', '#ffd86a']) : pick(['#4f9a34', '#6cb23c', '#86c548']); b.quad([x, y, z], [x + dx * q * 0.5 + dz * q * 0.3, y - 0.1, z + dz * q * 0.5 - dx * q * 0.3], [x + dx * q, y - q * 0.5, z + dz * q], [x + dx * q * 0.5 - dz * q * 0.3, y - 0.1, z + dz * q * 0.5 + dx * q * 0.3], c); }
  // 進山的洞口：樹根圍成的一圈
  { const [p, , t] = F[n]; b.at(p.x, p.y + 1.2, p.z, Math.atan2(t.x, t.z), (b) => { b.use('rock').line(0); for (let i = 0; i < 16; i++) { const a = -0.5 + (i / 15) * (PI + 1), r = rnd(6.4, 8.4); b.cyl(rnd(1.6, 2.6), rnd(2.4, 3.4), rnd(5, 8), pick(['#8d8078', '#7a7274', '#9b8b7e']), Math.cos(a) * r, Math.sin(a) * r - 4, rnd(1, 4), { seg: 5, rz: rnd(-0.3, 0.3), rx: rnd(-0.2, 0.2) }); } b.use('bark'); for (let k = 0; k < 3; k++) b.tube(Array.from({ length: 14 }, (_, i) => { const a = -0.6 + (i / 13) * (PI + 1.2), r = 4.9 + k * 0.5 + Math.sin(i * 1.9 + k) * 0.35; return [Math.cos(a) * r, Math.sin(a) * r, 0.4 - k * 0.6 + Math.cos(i * 1.3 + k) * 0.5]; }), 0.62, ['#7a6a3e', '#8a7a4a', '#5f7a3c'][k], { seg: 40, tube: 7 }); b.use('toon').cyl(4.9, 4.9, 0.3, '#12202a', 0, 0, 1.6, { rx: PI / 2, seg: 26 }).use('glow').ring(4.3, 0.2, '#8fffd8', 0, 0, 1.1, { seg: 36, tube: 5 }); }); }
  const G = b.build({ cell: 80 }); G.traverse((m) => { m.raycast = () => {}; }); scene.add(G);

  // ---- 露珠車：下半是乳白的殼，上半是透明的水滴，裡面坐兩個人 ----
  const c = B(); dropCar(c);
  const K = 12, M = parts(c).map(({ geo, mat }) => { const m = new THREE.InstancedMesh(geo, mat, K); m.frustumCulled = false; m.raycast = () => {}; m.userData.skip = true; if (mat === MAT.dome) m.renderOrder = 5; scene.add(m); return m; }), mm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = V(), t = V(), s = V(), pos = Array.from({ length: K }, () => V());
  const yaw = Array(K).fill(0), fj = (RISE.join - 0.012) / (end - 0.012), T = 34, api = { pos, yaw, shift: 0, f: Array(K).fill(0), // f：每台車走到哪裡，0 是城裡、1 是山裡
    board(now) { api.shift = T * (1 - 1 / 6 + 0.02) - (now % T); return 2; }, climb(now) { api.shift = T * (1 - 1 / 6 - 0.07) - (now % T); return 3; }, // 二號車正要從窗邊出發；三號車剛離開山裡，往城裡爬
    // 單數組的車從城環的窗邊出發，雙數組從塔底出發，在半路接成同一條
    update(now) { for (let i = 0; i < K; i++) { const back = i % 2, w = ((i >> 1) / (K / 2) + (now + api.shift) / T + (back ? 0.09 : 0)) % 1, f = back ? 1 - w : w, high = (i >> 1) % 2 && f < fj; api.f[i] = f; if (high) { const u = (f / fj) ** 1.25 * RISE.end; RISE.curve.getPointAt(u, p); RISE.curve.getTangentAt(u, t); } else { const u = lerp(0.012, end, f); curve.getPointAt(u, p); curve.getTangentAt(u, t); }
      const k = ease(clamp(Math.min(f, 1 - f) * 22)), o = back ? -1.62 : 1.62; { const l = Math.hypot(t.x, t.z) || 1; p.x += (t.z / l) * o; p.z -= (t.x / l) * o; } p.y += 1.62 + Math.sin(now * 2.2 + i) * 0.12; pos[i].copy(p); yaw[i] = Math.atan2(t.x, t.z) + (back ? PI : 0); mm.compose(p, q.setFromEuler(e.set(-Math.asin(clamp(t.y, -0.5, 0.5)) * (back ? -1 : 1) * 0.6, yaw[i], 0)), s.setScalar(Math.max(k, 0.001))); for (const m of M) m.setMatrixAt(i, mm); } for (const m of M) m.instanceMatrix.needsUpdate = true; } };
  return api;
}
