// 三座姊妹城的樣子。每座城自己的座標：+z 朝著本城，y=0 是廣場附近。b 是遠遠就看得到的輪廓，n 是靠近才畫的細節
// 每個函式回傳居民走的路線（一串點，來回走）和站在碼頭等船的位置
import * as THREE from 'three';
import { V, T, PI, TAU, AIR, MAT, painterly, clamp, ease, lerp, rnd, seed, pick, mixc } from './kit.js';
import { ridge, height, noise, dry } from './land.js';
import { grid } from './ring.js';
import { limb } from './grown.js';

const { sin, cos } = Math, H = PI / 2, LEAF = ['#4f9a34', '#6cb23c', '#86c548'], WARM = ['#ffe2a0', '#ffd27a', '#ffc27a'];
// 玻璃泡：邊緣亮、中間透，看得到裡面種的東西
MAT.bubble = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { night: AIR.night, warm: AIR.rim }, vertexShader: 'attribute vec3 color; varying vec3 n, e, c; void main(){ c = color; vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalMatrix * normal; e = -p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform float night; uniform vec3 warm; varying vec3 n, e, c; void main(){ float f = 1.0 - abs(dot(normalize(n), normalize(e))); vec3 k = mix(c, warm, 0.2) * (1.0 - night * 0.35) + vec3(0.25) * pow(f, 6.0); gl_FragColor = vec4(k + c * night * 0.35, 0.2 + 0.62 * pow(f, 2.0)); }' });
// 沙：風吹出來的細紋
MAT.dune = painterly(T(), { grain: 0.6, extra: `{ float px = length(fwidth(vPw)), k = exp(-px * 1.6), w = sin((vPw.x * 0.62 + vPw.z * 0.5 + vn(vPw * 0.09) * 9.0) * 1.5); diffuseColor.rgb *= 1.0 + 0.07 * w * k; }` });
MAT.crystal = painterly(T(), { grain: 0.2, extra: `{ float f = 1.0 - abs(dot(normalize(vWn), normalize(cameraPosition - vPw))); totalEmissiveRadiance += diffuseColor.rgb * (vec3(0.1, 0.26, 0.4) * (0.35 + f * f * 1.5) + vec3(0.1, 0.45, 0.85) * uNight * (0.35 + f)); }` });

const blob = (b, x, y, z, r, C, k = 0.75) => b.ball(r, pick(C), x, y, z, { seg: 7, scale: [1, k, 1] });
const tree = (b, x, y, z, s, C = LEAF) => { b.use('toon').line(0).cyl(0.2 * s, 0.34 * s, 3 * s, '#8a5c3a', x, y, z, { seg: 6 }); for (let i = 0; i < 4; i++) blob(b, x + rnd(-1, 1) * s, y + (3.2 + rnd(1.2)) * s, z + rnd(-1, 1) * s, rnd(1.1, 1.6) * s, C, 0.8); };
const palm = (b, x, y, z, s) => { b.use('toon').line(0); limb(b, [[x, y, z], [x + 0.5 * s, y + 3 * s, z], [x + 0.3 * s, y + 6 * s, z + 0.4 * s]], 0.32 * s, 0.2 * s, '#9a6a42', { seg: 5, tube: 5 }); for (let i = 0; i < 8; i++) { const a = i * 0.79 + x, c = LEAF[i % 3]; limb(b, [[x + 0.3 * s, y + 6 * s, z + 0.4 * s], [x + 0.3 * s + sin(a) * 1.7 * s, y + 6.7 * s, z + 0.4 * s + cos(a) * 1.7 * s], [x + 0.3 * s + sin(a) * 3.1 * s, y + 5.3 * s, z + 0.4 * s + cos(a) * 3.1 * s]], 0.3 * s, 0.05, c, { seg: 5, tube: 4 }); } };
const lantern = (b, x, y, z, c = WARM[0]) => b.use('toon').line(0).cyl(0.09, 0.13, 3.2, '#7a5a42', x, y, z, { seg: 5 }).use('glow').ball(0.42, c, x, y + 3.5, z, { seg: 7 });
// 一扇亮著的門和幾扇窗：貼在圓牆上，a 是方向
const openings = (b, x, y, z, r, a0, n, c = WARM) => { b.use('glow').line(0); for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.55, d = i === (n - 1) / 2; b.ball(d ? 1.0 : 0.62, c[i % c.length], x + sin(a) * r, y + (d ? 0.9 : 1.9), z + cos(a) * r, { seg: 9, scale: [d ? 0.8 : 1, d ? 1.45 : 1, 0.28], ry: a }); } };
// 碼頭：從廣場伸出去的一片葉子，尖端剛好碰到船邊。z1 是船邊
// 板子上某一點的高度：和畫出來的板子用同一條折線，腳才不會陷進去
const PV = 16, LIP = 0.3; export const deckAt = (y0, z0, y1, z1, w = 4.2) => (x, z) => { const v = clamp((z - z0) / (z1 - z0)), i = Math.min(PV - 1, Math.floor(v * PV)), Y = (k) => lerp(y0, y1, ease(k / PV)); return lerp(Y(i), Y(i + 1), v * PV - i) + LIP * clamp(Math.abs(x) / (w * (1.25 - 0.45 * ease(v)))) ** 3; };
export function pier(b, y0, z0, y1, z1, c, w = 4.2) {
  b.use('tshell').line(0); const f = (v) => w * (1.25 - 0.45 * ease(v)), Y = (v) => lerp(y0, y1, ease(v)); grid(b, (u, v) => [(1 - u * 2) * f(v), Y(v) + LIP * Math.abs(u * 2 - 1) ** 4, lerp(z0, z1, v)], 8, PV, c); grid(b, (u, v) => [(u * 2 - 1) * f(v), Y(v) + LIP * Math.abs(u * 2 - 1) ** 4 - 0.02 - 1.3 * sin(u * PI) ** 0.6, lerp(z0, z1, v)], 8, PV, mixc(c, '#8a6a48', 0.35));
  for (const s of [-1, 1]) for (let i = 1; i < 6; i++) { const v = i / 6; b.use('toon').cyl(0.07, 0.1, 1.5, '#8a6a48', s * f(v) * 0.94, Y(v) + 0.3, lerp(z0, z1, v), { seg: 5 }).use('glow').ball(0.24, WARM[i % 3], s * f(v) * 0.94, Y(v) + 1.95, lerp(z0, z1, v), { seg: 6 }); }
  const wait = []; for (let i = 0; i < 9; i++) { const v = 0.5 + (i % 5) * 0.1, s = i % 2 ? 1 : -1; wait.push([s * f(v) * (0.64 + 0.2 * ((i * 3) % 4) / 3), Y(v) + 0.05, lerp(z0, z1, v)]); } return wait;
}

// 走得到的地方：plaza 是廣場每一點的高度（不在廣場上就是 null），posts 是擋路的圓，more 是橋和別的平台
export function stroll({ plaza, pier: [y0, z0, y1, z1, w], posts = [], more = [] }) {
  const deck = deckAt(y0, z0, y1, z1, w), half = (z) => w * (1.25 - 0.45 * ease(clamp((z - z0) / (z1 - z0)))) * 0.84, on = (x, z) => z > z0 - 0.1 && z < z1 && Math.abs(x) < half(z) + 0.25, ground = (x, z) => { for (const f of more) { const y = f(x, z); if (y !== null) return y; } return plaza(x, z); };
  return { ground, end: [0, deck(0, z1 - 8), z1 - 8], floors(x, z) { const L = [], p = plaza(x, z); if (p !== null) L.push(p); for (const f of more) { const y = f(x, z); if (y !== null) L.push(y); } if (on(x, z)) L.push(deck(x, z)); return L; },
    push(x, z, y, ox, oz) {
      if (oz > z0 + 1.5 && Math.abs(ox) < half(oz) + 0.05 && Math.abs(y - deck(clamp(ox, -1, 1), oz)) < 1.3) return [clamp(x, -half(z), half(z)), Math.min(z, z1 - 0.7)]; // 在碼頭上：兩邊不會掉下去
      if (z > z0 + 1 && Math.abs(x) < half(z) + 1 && deck(0, z) > y + 0.7 && deck(0, z) < y + 6) x = (ox < 0 ? -1 : 1) * (half(z) + 1); // 碼頭底下太矮，鑽不進去
      for (const [a, b, r] of posts) { const dx = x - a, dz = z - b, d = Math.hypot(dx, dz); if (d < r + 0.45 && d > 1e-4) { x = a + (dx / d) * (r + 0.45); z = b + (dz / d) * (r + 0.45); } } return [x, z]; } };
}
// 一條貼著地面的小路：P 是一串 [x, z]
const path = (b, P, w, Y, c, mat = 'toon') => { const q = P.length - 1, at = (v) => { const i = Math.min(q - 1, Math.floor(v * q)), k = v * q - i; return [lerp(P[i][0], P[i + 1][0], k), lerp(P[i][1], P[i + 1][1], k)]; }; b.use(mat).line(0); grid(b, (u, v) => { const [x, z] = at(v), [x0, z0] = at(Math.max(0, v - 0.04)), [x1, z1] = at(Math.min(1, v + 0.04)), l = Math.hypot(x1 - x0, z1 - z0) || 1, k = (0.5 - u) * 2 * w * (1 + 0.05 * sin(v * 23)), X = x + ((z1 - z0) / l) * k, Z = z - ((x1 - x0) / l) * k; return [X, Y(X, Z) + 0.1, Z]; }, 2, q * 14, c); };

// ---- 冰藏城：水晶裡存著冰和種子，雪屋的窗是暖的 ----
// 每座城讓客人動手的地方 [x, z]，和人站的地方
export const GIFT = { ice: [11.4, 44.6], tide: [13, 27.5], sand: [-22, 69.8] };
export const SNOWY = (x, z) => -8.1 + 0.2 * sin(x * 0.06) * cos(z * 0.05 + 1), snowRim = (x, z) => Math.hypot(x / 76, (z - 30) / 46); // 廣場的雪；1 是廣場邊
const tintC = new THREE.Color(), deep = new THREE.Color('#4f8fd0');
const frost = new THREE.Color('#f2fbff'); // 腳邊結著霜
const crystal = (b, r, h, c, x, y, z, lean, cut, spin) => { const g = new THREE.CylinderGeometry(r * 0.86, r, h, 6, 9), P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > h * 0.49) P.setY(i, h * 0.5 + (P.getX(i) * cos(cut) + P.getZ(i) * sin(cut)) * 1.5); g.deleteAttribute('uv'); const f = g.toNonIndexed(); f.computeVertexNormals(); b.add(f, (px, py) => tintC.set(c).lerp(deep, clamp(0.75 - (py - y) / (h * 0.75))).lerp(frost, 0.85 * clamp(1 - (py - y) / (h * 0.3))), x, y + h / 2, z, { rz: -lean, ry: spin }); };
export function ice(b, n) {
  seed(301); b.use('crystal').line(0); const C = ['#c4ecff', '#9fdcfb', '#86ccf4'], SPIKE = [[0, 0, 17, 138, 0.02], [-27, 4, 12, 96, -0.13], [25, 6, 13, 112, 0.1], [-48, 14, 10, 66, -0.24], [48, 16, 10, 78, 0.22], [-15, 16, 9, 74, -0.06], [17, 18, 8, 58, 0.1], [-68, 20, 8, 40, -0.36], [70, 22, 8, 46, 0.34], [-36, 24, 6, 30, -0.3], [38, 26, 6, 32, 0.28]];
  for (const [x, z, r, h, t] of SPIKE) crystal(b, r, h, pick(C), x, -12, z, t, rnd(TAU), rnd(3));
  b.use('toon').ring(50, 1.7, '#ffffff', 0, 99, 4, { rx: H - 0.16, seg: 60, tube: 6 }).use('glow').ring(50, 0.8, '#8fdcff', 0, 97.2, 4.4, { rx: H - 0.16, seg: 60, tube: 5 });
  // 雪屋：圓圓的，窗和門都亮著暖光
  const HUTS = [[-30, 40, 7], [-46, 33, 5.4], [-19, 50, 5], [29, 43, 7.4], [45, 36, 5.6], [18, 54, 4.6], [58, 44, 4.4], [-60, 42, 4.6]];
  for (const [x, z, r] of HUTS) { b.use('toon').line(0.8).lathe([[r, -2], [r * 0.98, r * 0.3], [r * 0.72, r * 0.72], [r * 0.3, r * 0.95], [0, r]], (px, py) => (py > r * 0.25 - 6 ? '#ffffff' : '#d3e2ee'), x, -6, z, { seg: 16 }); openings(b, x, -5.4, z, r * 0.98, Math.atan2(-x * 0.3, 60), 3); n.use('toon').line(0).cyl(0.5, 0.6, 1.8, '#c9d8e4', x + r * 0.3, r * 0.78 - 6, z - r * 0.2, { seg: 8 }); }
  // 種子庫的門：主晶柱前面一圈一圈亮的圓門
  b.use('glow').line(0).cyl(5.2, 5.2, 0.4, '#8fd8ff', 0, 3, 17.4, { rx: H, seg: 26 }); n.use('toon').line(1).ring(6.2, 0.9, '#ffffff', 0, 3, 17.2, { seg: 34, tube: 7 }).line(0).use('glow').ring(3.6, 0.22, '#ffffff', 0, 3, 17.8, { seg: 28, tube: 5 }).use('toon').ball(1.6, '#6cb23c', 0, 3.4, 18, { seg: 9, scale: [0.6, 1.3, 0.2] }).ball(1.2, '#86c548', 1.0, 2.6, 18, { seg: 9, scale: [0.6, 1.2, 0.2], rz: -0.7 });
  // 冰裡睡著的種子：一排透明的冰罩，每個裡面一株植物
  const JAR = []; for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, z = 24 + (i >> 1) * 6.4, x = s * (8.5 + (i >> 1) * 0.7); JAR.push([x, z, 2]); n.use('toon').line(0.7).cyl(1.7, 2.0, 1.1, '#dfeaf2', x, -7.6, z, { seg: 14 }).line(0).cyl(1.5, 1.5, 0.1, '#5c4632', x, -6.5, z, { seg: 12 }); if (i % 3) tree(n, x, -6.5, z, 0.62, i % 3 === 1 ? LEAF : ['#f39ab8', '#f7b6cc']); else for (let k = 0; k < 5; k++) blob(n, x + sin(k * 1.3) * 0.8, -5.9, z + cos(k * 1.3) * 0.8, 0.5, ['#ffd86a', '#c9a0e8', '#6cb23c']); n.use('bubble').lathe([[1.75, 0], [1.9, 1.4], [1.6, 3], [0.9, 4], [0, 4.3]], '#bfe8ff', x, -6.6, z, { seg: 16 }); }
  for (let i = 0; i < 12; i++) lantern(n, (i % 2 ? 1 : -1) * (5 + (i >> 1) * 0.3), -8.2, 20 + (i >> 1) * 6, i % 3 ? WARM[0] : '#bfeaff');
  for (let i = 0; i < 26; i++) { const a = rnd(-1.5, 1.5), r = rnd(58, 92), x = sin(a) * r, z = cos(a) * r; if (Math.abs(x) < 13) continue; const s = rnd(0.8, 1.5); for (let k = 0; k < 3; k++) n.use('toon').line(0).cyl(0.1, (2.1 - k * 0.5) * s, 2.5 * s, k === 2 ? '#ffffff' : ['#3f7a5c', '#dfeaf2'][k], x, -12 + (k * 1.7 + 0.2) * s, z, { seg: 7 }); }
  // 雪地上的木棧道：從碼頭到種子庫，再分到每一家門口
  path(n, [[0, 18.6], [0.6, 28], [-0.5, 38], [0, 47.5]], 1.9, SNOWY, (x, y, z) => (Math.floor(z * 1.1) % 2 ? '#d9a26a' : '#c98f58')); for (const [x, z, r] of HUTS) if (Math.abs(x) < 50) { const a = Math.atan2(-x * 0.3, 60); path(n, [[sin(x) * 0.6, 41], [x * 0.5, lerp(41, z + r + 2, 0.7)], [x + sin(a) * (r + 1.2), z + cos(a) * (r + 1.2)]], 0.95, SNOWY, '#cfa070'); }
  // 等人來叫醒的那一格：空的冰罩
  n.use('toon').line(0.8).cyl(2.0, 2.4, 1.0, '#eef4f8', GIFT.ice[0], -8.1, GIFT.ice[1], { seg: 18 }).line(0).cyl(1.8, 1.8, 0.1, '#6a4a34', GIFT.ice[0], -7.12, GIFT.ice[1], { seg: 16 }).use('bubble').lathe([[2.05, 0], [2.25, 1.6], [1.9, 3.3], [1.05, 4.4], [0, 4.7]], '#ffe6b8', GIFT.ice[0], -7.1, GIFT.ice[1], { seg: 20 });
  return { ground: stroll({ plaza: (x, z) => (snowRim(x, z) < 0.88 && z > 17.6 ? SNOWY(x, z) : null), pier: [-7.6, 46, 11.4, 83.6, 4.2], posts: [...SPIKE.map(([x, z, r]) => [x, z, r * 0.95]), ...HUTS.map(([x, z, r]) => [x, z, r * 1.02]), ...JAR, [...GIFT.ice, 2.4]] }), wait: pier(b, -7.6, 46, 11.4, 83.6, '#f3e0c4'), walks: [[[0, -8, 22], [0, -8, 44], [-20, -7.8, 43], [-34, -7.8, 48], [-20, -7.8, 43], [0, -8, 44]], [[4, -8, 24], [4, -8, 42], [22, -7.8, 46], [38, -7.8, 48], [22, -7.8, 46], [4, -8, 42]], [[-3, -8, 26], [-24, -7.8, 32], [-40, -7.8, 42], [-24, -7.8, 32]]] };
}

// ---- 潮城：蓮葉浮在海上，珊瑚一樣分岔的樹，傘一樣的樹冠底下住人 ----
export function tide(b, n) {
  seed(302); const CORAL = ['#ff9f8f', '#ffb8a0', '#f7808f', '#ffcdb4'], pads = [[0, 0, 52]];
  for (const [a, d, r] of [[0.9, 96, 29], [1.9, 90, 26], [2.9, 98, 33], [3.9, 88, 25], [5.25, 100, 28]]) pads.push([sin(a) * d, cos(a) * d, r]);
  const spans = []; pads.forEach(([x, z, r], i) => {
    b.use('toon').line(0).lathe([[0, 4.4], [r * 0.9, 4.4], [r, 7.2], [r * 1.04, 6.5], [r * 0.86, 0], [0, -4]], (px, py, pz) => mixc('#9fcf9a', i ? '#efe6da' : '#f6efe6', clamp((py - 1) / 4 + 0.15 * sin(Math.atan2(px, pz) * 24))), x, 0, z, { seg: 48 }).lathe([[r * 0.88, 4.9], [r * 0.5, 5.5], [0, 5.6]], '#7fc49a', x, 0, z, { seg: 36 }).use('glow').ring(r * 0.99, 0.5, '#7fffe0', x, 6.6, z, { rx: H, seg: 48, tube: 4 });
    if (!i) return; const a = Math.atan2(x, z), d = Math.hypot(x, z), d0 = 38, d1 = d - r * 0.66, Y = (v) => 5.15 + 6 * sin(PI * clamp(v)) ** 2, at = (v, s, h) => { const q = lerp(d0, d1, v); return [sin(a) * q + cos(a) * s, Y(v) + h, cos(a) * q - sin(a) * s]; }; spans.push({ a, d0, d1, Y });
    b.use('tshell').line(0); grid(b, (u, v) => at(v, (0.5 - u) * 3.4, 0.05 * (u * 2 - 1) ** 2), 4, 18, '#fbf0e0'); grid(b, (u, v) => at(v, (u - 0.5) * 3.4, -0.02 - 0.6 * sin(u * PI)), 5, 18, '#e8c9a8'); for (const s of [-1.7, 1.7]) { n.use('toon').line(0).tube(Array.from({ length: 7 }, (_, k) => at(k / 6, s, 1.5)), 0.1, '#e8b27a', { seg: 18, tube: 4 }); for (let k = 0; k <= 6; k++) n.cyl(0.06, 0.08, 1.5, '#e8b27a', ...at(k / 6, s, 0), { seg: 4 }); }
  });
  // 樹：一節一節變細，分岔的地方是連著的
  const crown = (q, r) => { const R = r * rnd(5, 7), c = pick(['#fff3e6', '#ffe0d2', '#d8f3e4']); b.use('toon').line(0).lathe([[0, 0], [R * 0.5, R * 0.1], [R, R * 0.42], [R * 0.96, R * 0.47], [R * 0.5, R * 0.24], [0, R * 0.16]], c, ...q, { seg: 16 }).ball(R * 0.66, pick(['#6fc08a', '#8ed39a', '#f6a9bd', '#5fae7e']), q[0], q[1] + R * 0.3, q[2], { seg: 9, scale: [1, 0.4, 1] }); b.use('glow'); for (let i = 0; i < 6; i++) b.ball(0.5, WARM[i % 3], q[0] + sin(i * 1.05) * R * 0.62, q[1] + R * 0.12, q[2] + cos(i * 1.05) * R * 0.62, { seg: 5 }); };
  const branch = (p, dir, h, r, k, c) => { const e = [p[0] + dir[0] * h, p[1] + dir[1] * h, p[2] + dir[2] * h], mid = [lerp(p[0], e[0], 0.42), p[1] + dir[1] * h * 0.55, lerp(p[2], e[2], 0.42)], r1 = r * 0.7; b.use('toon').line(0); limb(b, [p, mid, e], r, r1, c, { seg: 7, tube: 9 }); if (!k) return crown(e, r1); const a0 = rnd(TAU); for (let i = 0; i < 3; i++) { const a = a0 + (i * TAU) / 3 + rnd(-0.3, 0.3), t = rnd(0.45, 0.75), v = V(sin(a) * t, 1, cos(a) * t).normalize(); branch([e[0], e[1] - r1 * 0.5, e[2]], [v.x, v.y, v.z], h * rnd(0.52, 0.7), r1 * 0.86, k - 1, mixc(c, pick(CORAL), 0.6)); } };
  const trunk = (x, z, h, r, k) => { for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + x; b.use('toon').line(0); limb(b, [[x + sin(a) * r * 0.45, 5 + r * 2.1, z + cos(a) * r * 0.45], [x + sin(a) * r * 0.82, 5 + r * 1.15, z + cos(a) * r * 0.82], [x + sin(a) * r * 1.35, 5 + r * 0.38, z + cos(a) * r * 1.35], [x + sin(a) * r * 2.3, 4.6, z + cos(a) * r * 2.3]], r * 0.34, r * 0.16, (px, py) => mixc(CORAL[0], CORAL[Math.round(r) % 4], clamp((py - 5) / (r * 1.6))), { seg: 9, tube: 7 }); /* 上端埋在樹幹裡，顏色慢慢接上 */ } branch([x, 3, z], [0.01, 1, 0.01], h, r, k, CORAL[Math.round(r) % 4]); b.use('glow'); for (let i = 0; i < r * 3; i++) { const a = i * 2.4, y = 8 + (i / (r * 3)) * h * 0.8, q = r * lerp(1, 0.72, y / h) * 0.98; b.ball(0.75, WARM[i % 3], x + sin(a) * q, y, z + cos(a) * q, { seg: 7, scale: [0.8, 1.2, 0.3], ry: a }); } };
  trunk(0, -6, 58, 9.5, 3); pads.slice(1).forEach(([x, z], i) => { if (i !== 3) trunk(x, z, 25 + i * 3, 4.6, 2); });
  // 貝殼屋：半顆貝殼，門口朝海
  const SHELLS = [[-28, 24, 6, -0.6], [-36, 8, 5, -1.2], [27, 25, 6.4, 0.7], [38, 6, 5, 1.4], [-18, 38, 4.4, -0.3], [18, 38, 4.4, 0.3], [-86, 62, 5, -0.9], [-92, 44, 4, -1.4], [80, 70, 5, 0.9], [68, 50, 4, 0.3], [-20, -88, 5, 3], [92, -34, 4.6, 1.9]]; for (const [x, z, r, a] of SHELLS) { b.use('toon').line(0.7); grid(b, (u, v) => { const q = u * TAU, k = 1 + 0.07 * cos(q * 9), t = v * H; return [x + sin(q) * r * cos(t) * k, 5 + sin(t) * r * 0.95, z + cos(q) * r * cos(t) * k]; }, 36, 6, (px, py) => mixc('#fff6ea', pick(['#ffc9b8', '#ffd9c0']), clamp((py - 5) / r))); openings(b, x, 5.4, z, r * 1.0, a, 3); }
  for (let i = 0; i < 46; i++) { const [x, z, r] = pads[i % 6], a = rnd(TAU), q = rnd(0.45, 0.84) * r; if (Math.abs(x + sin(a) * q) < 7 && z + cos(a) * q > 0) continue; blob(n.use('toon').line(0), x + sin(a) * q, 5.6, z + cos(a) * q, rnd(0.8, 1.9), ['#5fae6e', '#86c98a', '#f3a8bd', '#ffd86a']); }
  // 水面下的珊瑚礁：從蓮葉旁邊透上來的顏色
  for (let i = 0; i < 60; i++) { const a = rnd(TAU), d = rnd(64, 150); n.use('toon').line(0).ball(rnd(2, 5), pick(['#ff9f8f', '#ffc86a', '#c98ae0', '#6fd0b0', '#f77f95']), sin(a) * d, -1.7, cos(a) * d, { seg: 7, scale: [1.3, 0.36, 1] }); }
  for (let i = 0; i < 8; i++) lantern(n, (i % 2 ? 1 : -1) * 5.6, 5.2, 14 + (i >> 1) * 8.5, i % 3 ? WARM[0] : '#9fffe0');
  // 珊瑚的育苗池：長大了，就搬到外面的海裡
  const [gx, gz] = GIFT.tide; n.use('toon').line(0.8).lathe([[3.9, -0.3], [4.1, 0.5], [3.7, 0.72], [3.4, 0.5], [3.4, 0]], (x, y, z) => mixc('#ffe6d4', '#f7b8a4', 0.5 + 0.5 * sin(Math.atan2(x - gx, z - gz) * 14)), gx, 5.5, gz, { seg: 40 }).line(0).cyl(3.4, 3.4, 0.05, '#e8d8b8', gx, 5.56, gz, { seg: 26 }).use('bubble').cyl(3.45, 3.45, 0.04, '#5fd8e0', gx, 6.05, gz, { seg: 30 }); for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.6, c = ['#ff9f8f', '#c98ae0', '#6fd0b0', '#ffc86a'][i % 4]; for (let k = 0; k < 4; k++) limb(n.use('toon'), [[gx + sin(a) * 2.5, 5.6, gz + cos(a) * 2.5], [gx + sin(a) * 2.5 + 0.2 * sin(k * 1.6), 5.9, gz + cos(a) * 2.5 + 0.2 * cos(k * 1.6)], [gx + sin(a) * 2.5 + 0.34 * sin(k * 1.6), 6.25 + 0.1 * k, gz + cos(a) * 2.5 + 0.34 * cos(k * 1.6)]], 0.11, 0.05, c, { seg: 4, tube: 5 }); }
  // 廣場上的小路
  const lily = (x, z) => { for (const [a, c, r] of pads) { const q = Math.hypot(x - a, z - c) / r; if (q < 0.86) return q < 0.5 ? lerp(5.6, 5.5, q * 2) : lerp(5.5, 4.9, (q - 0.5) / 0.38); } return null; }; path(n, [[0, 46], [0.5, 36], [-0.4, 26], [0, 13]], 1.9, lily, '#f6e2c4'); for (const [x, z, r] of SHELLS.slice(0, 6)) path(n, [[0, 30], [x * 0.5, lerp(30, z, 0.4) + 2], [x * 0.82, z + r * 0.9]], 0.95, lily, '#f6e2c4');
  return { ground: stroll({ plaza: lily, pier: [5.4, 44, 14.4, 75.6, 4.2], posts: [[0, -6, 15], ...pads.slice(1).map(([x, z], i) => (i !== 3 ? [x, z, 7] : [1e4, 0, 1])), ...SHELLS.map(([x, z, r]) => [x, z, r * 1.08]), [gx, gz, 4]], more: spans.map(({ a, d0, d1, Y }) => (x, z) => { const q = x * sin(a) + z * cos(a), s = x * cos(a) - z * sin(a); return q > d0 && q < d1 && Math.abs(s) < 1.45 ? Y((q - d0) / (d1 - d0)) : null; }) }), wait: pier(b, 5.4, 44, 14.4, 75.6, '#f3e2cc'), boats: true, walks: [[[0, 5.4, 16], [0, 5.4, 42], [-22, 5.3, 32], [-32, 5.3, 16], [-22, 5.3, 32], [0, 5.4, 42]], [[3, 5.4, 18], [3, 5.4, 40], [22, 5.3, 34], [33, 5.3, 15], [22, 5.3, 34], [3, 5.4, 40]], [0.22, 0.4, 0.6, 0.8, 0.95, 0.8, 0.6, 0.4].map((v) => [sin(0.9) * 84 * v, 5.4, cos(0.9) * 84 * v])] };
}
// 葉子船：自己跟著潮水晃
export function boat(b) { b.use('tshell').line(0); grid(b, (u, v) => { const s = u * 2 - 1, w = 1.5 * sin(PI * (0.06 + 0.88 * v)) ** 0.8; return [s * w, 0.9 * Math.abs(s) ** 2.2 + 0.9 * (v * 2 - 1) ** 4, (v - 0.5) * 7]; }, 8, 10, (x, y) => mixc('#c98f55', '#f0c890', clamp(y))); b.use('toon').cyl(0.07, 0.1, 5.2, '#8a5c3a', 0, 0.2, 0.3, { seg: 5 }).use('tshell'); grid(b, (u, v) => [0.1 + sin(u * PI) * 0.7 * (1 - v), 1.1 + v * 4, 0.3 - u * 3.1 * (1 - v * 0.92)], 6, 6, '#fff4e2'); b.use('glow').ball(0.24, WARM[1], 0, 1.5, 3, { seg: 6 }); return b; }

// ---- 砂光城：沙丘中間的玻璃屋，沙漏高塔，草從城裡一圈一圈往外長 ----
export function sand(b, n) {
  seed(303); const GLASS = ['#ffe0a8', '#ffcf9a', '#e8f0c8'];
  b.use('toon').line(0).lathe([[27, -8], [23, 2], [15, 26], [7, 58], [10, 84], [21, 112], [23, 122], [16, 131], [0, 135]], (x, y) => mixc(mixc('#e8a45e', '#ffd9a0', clamp(y / 60)), '#fff0cf', clamp((y - 70) / 60)), 0, 0, 0, { seg: 30 });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, w = 0.5; limb(b, [[28, -8], [23.4, 2], [15.4, 26], [7.4, 58], [10.4, 84], [21.4, 112], [23.4, 122]].map(([r, y], j) => [sin(a + j * w * 0.3) * r, y, cos(a + j * w * 0.3) * r]), 1.1, 0.7, '#fff3dd', { seg: 20, tube: 5 }); b.use('glow'); limb(b, [[28, -8], [23.4, 2], [15.4, 26], [7.4, 58], [10.4, 84], [21.4, 112], [23.4, 122]].map(([r, y], j) => [sin(a + j * w * 0.3) * (r + 1.05), y, cos(a + j * w * 0.3) * (r + 1.05)]), 0.3, 0.22, '#ffcf8a', { seg: 20, tube: 4 }); b.use('toon'); } /* 白天收進來的光，晚上沿著肋骨慢慢放出來 */
  b.ring(9, 1.6, '#fff3dd', 0, 58, 0, { rx: H, seg: 30, tube: 7 }).ring(24, 1.4, '#fff3dd', 0, 119, 0, { rx: H, seg: 36, tube: 6 }).use('glow'); for (let i = 0; i < 40; i++) { const a = i * 2.4, y = 6 + i * 2.8, r = y < 58 ? lerp(22, 7.4, y / 58) : lerp(7.4, 21.6, (y - 58) / 56); b.ball(0.9, WARM[i % 3], sin(a) * r, y, cos(a) * r, { seg: 6, scale: [0.8, 1.2, 0.35], ry: a }); }
  // 玻璃屋：沙子燒成的玻璃，裡面是綠的
  for (const [x, z, r] of [[-46, 8, 25], [47, 10, 28], [-86, 20, 17], [88, 24, 19], [-32, 37, 11], [33, 40, 12]]) {
    b.use('toon').line(0.8).lathe([[r * 1.08, -8], [r * 1.05, 0.4], [r * 0.96, 0.8]], '#e8c08a', x, 0, z, { seg: 30 }).line(0).lathe([[r * 0.96, 0.6], [r * 0.6, r * 0.1], [0, r * 0.16]], '#7fb84c', x, 0, z, { seg: 22 }); for (let i = 0; i < 5 + r / 3; i++) { const a = rnd(TAU), q = rnd(0.15, 0.72) * r; blob(b, x + sin(a) * q, r * 0.2 + rnd(r * 0.18), z + cos(a) * q, rnd(0.13, 0.24) * r, LEAF, 0.9); }
    if (r > 15) palm(n, x + r * 0.2, r * 0.12, z + r * 0.3, r / 17); b.use('bubble').lathe([[r, 0.6], [r * 1.04, r * 0.3], [r * 0.88, r * 0.68], [r * 0.5, r * 0.95], [0, r * 1.06]], GLASS[Math.round(r) % 3], x, 0, z, { seg: 28 }).use('toon'); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; limb(b, [[1.01, 0.02], [1.05, 0.3], [0.89, 0.68], [0.51, 0.95], [0, 1.07]].map(([k, h], j) => [x + sin(a + j * 0.16) * k * r, h * r, z + cos(a + j * 0.16) * k * r]), 0.5, 0.3, '#fff6e6', { seg: 12, tube: 5 }); }
    b.use('glow').ball(r * 0.1, WARM[0], x, r * 1.12, z, { seg: 7 }); openings(b, x, 0, z, r * 1.07, Math.atan2(-x * 0.2, 60), 3);
  }
  // 收集光的帆
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s * (30 + i * 21), z = -24 - i * 5, h = 62 - i * 12; b.use('tshell').line(0); grid(b, (u, v) => { const w = 12 * sin(PI * (0.12 + 0.82 * v)) ** 0.8, q = u * 2 - 1; return [x + q * w * cos(s * 0.4) + s * v * v * 9, -6 + v * h, z + q * w * sin(-s * 0.4) - (1 - q * q) * 4]; }, 6, 10, (px, py) => mixc('#ffe2b0', '#fff7e6', clamp(py / h))); }
  // 廣場、水渠、池子、棚子
  b.use('toon').line(0).cyl(70, 74, 6, '#eccb94', 0, -9.2, 14, { seg: 50 }); b.use('aqua').cyl(11, 11, 0.3, '#3fb8d0', 0, -3.3, 42, { seg: 30 }); for (const s of [-1, 1]) b.box(1.6, 0.2, 40, '#3fb8d0', s * 14, -3.3, 28, { ry: s * 0.55 }); b.use('toon').line(0.6).ring(11.4, 0.6, '#fff0d2', 0, -3.1, 42, { rx: H, seg: 40, tube: 6 });
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.35, x = sin(a) * 14, z = 42 + cos(a) * 14; if (Math.abs(x) < 6 && z > 44) continue; palm(n, x, -3.4, z, rnd(1, 1.5)); } for (let i = 0; i < 26; i++) { const a = rnd(TAU); blob(n.use('toon').line(0), sin(a) * rnd(12.6, 16), -3, 42 + cos(a) * rnd(12.6, 16), rnd(0.5, 1.1), [...LEAF, '#ffd86a', '#f39ab8']); }
  for (const [x, z, c, a] of [[-14, 26, '#e8788a', 0.3], [-20, 22, '#5aa8a0', 0.5], [14, 27, '#f0a94a', -0.3], [20, 23, '#c98ac0', -0.5]]) { n.use('tshell').line(0); grid(n, (u, v) => [x + (u - 0.5) * 7 * cos(a) + (v - 0.5) * 5 * sin(a), 0.9 - sin(u * PI) * 0.7 + (v - 0.5) * 0.8, z - (u - 0.5) * 7 * sin(a) + (v - 0.5) * 5 * cos(a)], 6, 3, c); n.use('toon'); for (const s of [-1, 1]) n.line(0).cyl(0.1, 0.1, 4.4, '#a9703f', x + s * 3.3 * cos(a), -3.3, z - s * 3.3 * sin(a), { seg: 5 }); n.box(4.6, 1.1, 1.6, '#c98f55', x, -3.3, z, { ry: a, r: 0.1 }); for (let i = 0; i < 6; i++) n.ball(0.34, pick(['#ff9a5a', '#7cc04a', '#e85a4a', '#ffd27a']), x + (i - 2.5) * 0.7 * cos(a), -2.05, z - (i - 2.5) * 0.7 * sin(a), { seg: 6 }); }
  for (let i = 0; i < 8; i++) lantern(n, (i % 2 ? 1 : -1) * 6, -3.4, 54 + (i >> 1) * 3.4);
  // 今年要往外帶的那一塊草地，和烤麵餅的土窯
  const [gx, gz] = GIFT.sand; n.use('toon').line(0).lathe([[5.4, 0], [5.0, 0.22], [0, 0.34]], (x, y, z) => mixc('#c98f55', '#a8743c', noise(x, z)), gx, -3.25, gz, { seg: 30 }).line(0.3); for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; n.ball(0.34, ['#fff0d2', '#eccb94', '#d9a870'][i % 3], gx + sin(a) * 5.3, -3.1, gz + cos(a) * 5.3, { seg: 6, scale: [1, 0.7, 1] }); }
  n.use('toon').line(0.8).lathe([[2.3, 0], [2.2, 1.0], [1.5, 2.1], [0.5, 2.6], [0, 2.65]], '#d98a54', 14.6, -3.2, 60.5, { seg: 20 }).line(0).cyl(0.35, 0.45, 1.3, '#c8764a', 14.9, -0.9, 60.2, { seg: 8 }).use('glow').ball(0.85, '#ff9a4a', 12.55, -2.2, 60.0, { seg: 10, scale: [0.35, 0.8, 1] }); n.use('toon').line(0.5).box(1.3, 0.95, 3, '#c98f55', 11.4, -3.2, 56.2, { r: 0.1 }).line(0); for (let i = 0; i < 6; i++) n.cyl(0.42, 0.42, 0.09, ['#f0c27a', '#e8b060'][i % 2], 11.2 + 0.4 * (i % 2), -2.25 + 0.09 * (i >> 1), 55.2 + (i % 3) * 0.95, { seg: 10 });
  // 沙上踩出來的路
  const flat = () => -3.2; path(n, [[0, 57], [-8, 53], [-15.5, 46], [-14, 35], [-5, 29.4]], 1.5, flat, '#fbe6bd'); path(n, [[0, 57], [9, 53], [16, 46], [14, 35], [5, 29.4]], 1.5, flat, '#fbe6bd');
  return { ground: stroll({ plaza: (x, z) => (Math.hypot(x, z - 14) < 66 ? -3.2 : null), pier: [-3.4, 56, 11.4, 87.6, 4.2], posts: [[0, 0, 28.5], [0, 42, 11.9], [-46, 8, 27], [47, 10, 30], [-32, 37, 12], [33, 40, 13], [-14, 26, 2.6], [-20, 22, 2.6], [14, 27, 2.6], [20, 23, 2.6], [14.6, 60.5, 2.4], [11.4, 56.2, 1.3], [gx, gz, 4.6]] }), wait: pier(b, -3.4, 56, 11.4, 87.6, '#f0d2a0'), walks: [[[0, -3.2, 26], [-13, -3.2, 34], [-15, -3.2, 46], [-4, -3.2, 56], [-15, -3.2, 46], [-13, -3.2, 34]], [[4, -3.2, 25], [15, -3.2, 34], [16, -3.2, 48], [4, -3.2, 57], [16, -3.2, 48], [15, -3.2, 34]], [[-18, -3.2, 50], [-30, -3.2, 54], [-44, -3.2, 46], [-30, -3.2, 54]], [[18, -3.2, 50], [30, -3.2, 57], [46, -3.2, 50], [30, -3.2, 57]]] };
}
// 沙丘：近城的地方是新長出來的草，一圈一圈往外推，再過去是金色的沙
export function dunes(at) {
  const [px, py, pz] = at, NR = 46, NA = 120, P = [], C = [], I = [], RR = 390, c = new THREE.Color(), lo = new THREE.Color('#c98a4c'), mid = new THREE.Color('#e9b96e'), hi = new THREE.Color('#f8dca0'), gr = [new THREE.Color('#7fae42'), new THREE.Color('#a8c658')];
  const base = (x, z) => { const R = Math.hypot(x, z + 110); return Math.max(height(x, z), R > 640 ? ridge(Math.atan2(z + 110, x), clamp((R - 640) / 620))[1] : -999); };
  const wave = (x, z) => { const w = noise(x * 0.011 + 4, z * 0.011) * 5, a = 1 - Math.abs(sin((x * 0.72 + z * 0.55) * 0.021 + w)), d = 1 - Math.abs(sin((x * 0.3 - z * 0.8) * 0.034 + w * 1.4)); return a ** 1.7 * 23 + d ** 1.6 * 8; };
  for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) {
    const a = (i / NA) * TAU, q = j / NR, r = RR * q ** 1.15, x = px + sin(a) * r, z = pz + cos(a) * r, d = wave(x, z), far = ease((r - 74) / 90), out = ease((r - 250) / 130), y = lerp(py - 6 + 2 * far, Math.max(base(x, z) + 6, py - 26), ease((r - 130) / 200)) + d * far * (1 - out * 0.55) - 26 * out ** 5;
    P.push(x, y, z); const k = clamp(d / 24); c.lerpColors(k < 0.4 ? lo : mid, k < 0.4 ? mid : hi, k < 0.4 ? k / 0.4 : (k - 0.4) / 0.6);
    const ring = 0.5 + 0.5 * sin(r * 0.33 + noise(x * 0.05, z * 0.05) * 2.2), g = ease((ring - 0.42) / 0.3) * (1 - ease((r - 118 - noise(a * 3 + 9, 2) * 70) / 60)) * ease((r - 60) / 16) * (0.5 + 0.5 * noise(x * 0.09, z * 0.09)); c.lerp(gr[i % 2], clamp(g * 1.25)); C.push(c.r, c.g, c.b);
    if (j < NR && i < NA) { const e = j * (NA + 1) + i, f = e + NA + 1; I.push(e, f, f + 1, e, f + 1, e + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return new THREE.Mesh(g, MAT.dune);
}
void dry;
