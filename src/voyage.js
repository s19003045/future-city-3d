// 五百年後的交通。機器都向動物學：鯨風船順著風游，播種鳥拍翅膀撒種子。沒有螺旋槳，也沒有噴口
import * as THREE from 'three';
import { simplify, twin, setLod, fit } from './detail.js';
import { B, V, PI, TAU, AIR, MAT, T, painterly, ink, clamp, ease, lerp, rnd, seed, pick } from './kit.js';
import { height, parts, ridge, SPIRE } from './land.js';
import { TOP, GAP, YAW, toWorld } from './plan.js';
import { grid } from './ring.js';
import { tinyPerson } from './crew.js';
import { SISTERS, HOME } from './sister.js';

// ---- 游動：身體後半上下擺，胸鰭慢慢搧。畫面和站在船上的人用同一條公式 ----
const PH = 0.85, SWIM = `{ float ph = uT * ${PH} + float(gl_InstanceID) * 2.1, k = smoothstep(6.0, -32.0, position.z); transformed.y += sin(ph + position.z * 0.05) * (0.45 + 4.2 * k * k); float f = max(abs(position.x) - 7.4, 0.0) * step(-14.0, position.z); transformed.y += (sin(ph - 0.7) * 0.032 - 0.012) * f * f; }`;
const swayAt = (id, z, t) => { const u = clamp((z - 6) / -38), k = u * u * (3 - 2 * u); return Math.sin(t * PH + id * 2.1 + z * 0.05) * (0.45 + 4.2 * k * k); };
const bendy = (mat, key) => { const f = mat.onBeforeCompile; mat.onBeforeCompile = (sh, r) => { f?.call(mat, sh, r); if (!/uniform float uT/.test(sh.vertexShader)) { sh.uniforms.uT = AIR.time; sh.vertexShader = `uniform float uT;\n${sh.vertexShader}`; } sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${SWIM}`); }; mat.customProgramCacheKey = () => key; return mat; };
const STAR = `if (vPw.y > -900.0) totalEmissiveRadiance += diffuseColor.rgb * uNight * 0.28;`; // 夜裡船身自己帶一點光
const SKIN = bendy(painterly(T(), { grain: 0.24, rim: true, melt: false, extra: STAR }), 'whale'), LIT = bendy(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.4, 1.4, 1.4) }), 'whaleglow');
const LINE = ink.clone(); LINE.uniforms.uT = AIR.time; LINE.uniforms.maxT.value = 0.06; LINE.uniforms.k.value = 0.0012; LINE.vertexShader = ink.vertexShader.replace('uniform float k, maxT;', 'uniform float k, maxT, uT;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${SWIM}`);
const GLASS = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: AIR.time, night: AIR.night, warm: AIR.rim, open: { value: [0, 0, 0, 0] } }, vertexShader: `uniform float uT, open[4]; varying vec3 n, e, lp; varying float vo; void main(){ vec3 transformed = position; lp = position; vo = open[gl_InstanceID]; ${SWIM} vec4 p = modelViewMatrix * instanceMatrix * vec4(transformed, 1.0); n = normalMatrix * mat3(instanceMatrix) * normal; e = -p.xyz; gl_Position = projectionMatrix * p; }`, fragmentShader: 'uniform float night; uniform vec3 warm; varying vec3 n, e, lp; varying float vo; void main(){ if (vo > 0.01 && lp.x < -2.0 && length(vec2(lp.z, (lp.y - 1.5) * 0.7)) < 2.8 * vo) discard; float f = 1.0 - abs(dot(normalize(n), normalize(e))); vec3 c = mix(vec3(0.7, 0.93, 1.0), warm, 0.3); gl_FragColor = vec4(mix(c, vec3(0.5, 0.86, 1.0), night), (0.05 + 0.5 * pow(f, 3.0)) * mix(0.35, 1.0, smoothstep(6.0, 22.0, length(e)))); }' });

// ---- 鯨風船：背上的玻璃罩裡是一座小花園 ----
const SPINE = [[-33, 0.5, 0.6, 1.5], [-29, 1.3, 1.3, 1.3], [-22, 2.7, 2.6, 0.9], [-13, 5.0, 4.5, 0.3], [-3, 7.1, 6.1, 0], [8, 8.2, 6.9, 0], [17, 8.0, 6.6, 0], [23, 6.7, 5.4, -0.1], [27, 4.6, 3.7, -0.3], [29.4, 2.0, 1.7, -0.5], [30, 0.05, 0.05, -0.6]], at = (z) => { let i = 1; while (i < SPINE.length - 1 && SPINE[i][0] < z) i++; const a = SPINE[i - 1], b = SPINE[i], k = clamp((z - a[0]) / (b[0] - a[0])), s = k * k * (3 - 2 * k), m = (j) => lerp(a[j], b[j], (k + s) / 2); return [m(1), m(2), m(3)]; };
const Z0 = -10, Z1 = 16.5, DECK = 1.5, zOf = (u) => -33 + 63 * u, skin = (z, a, o = 0) => { const [w, h, y] = at(z); return [Math.cos(a) * (w + o), y + Math.sin(a) * (h + o), z]; };
function whale(b) {
  const NU = 60, NV = 46, P = [], I = [], G = [], BLUE = new THREE.Color('#3f86ad'), SKY = new THREE.Color('#7cc0d8'), CREAM = new THREE.Color('#fbf3e4'), FOLD = new THREE.Color('#d9cbb8'), c = new THREE.Color();
  const lip = (z) => { const [, h, y] = at(z); return Math.asin(clamp((DECK - y) / h, -1, 1)); };
  // 整張皮，背上開一個口
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) P.push(...skin(zOf(j / NV), (i / NU) * TAU - PI / 2)); const open = (i, j) => { const z = zOf((j + 0.5) / NV), a = ((i + 0.5) / NU) * TAU - PI / 2; return z > Z0 && z < Z1 && Math.sin(a) > Math.sin(lip(z)) + 0.02; };
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, d = a + NU + 1; (open(i, j) ? G : I).push(a, a + 1, d + 1, a, d + 1, d); }
  const geo = (ix, k = 1) => { const g = new THREE.BufferGeometry(), Q = P.slice(); if (k !== 1) for (let i = 1; i < Q.length; i += 3) Q[i] = DECK + (Q[i] - DECK) * (1 + k * Math.sin(PI * clamp((Q[i + 1] - Z0) / (Z1 - Z0))) ** 0.6); g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(ix.slice()); g.computeVertexNormals(); return g; };
  b.use('whale').line(1.3).add(geo(I), (x, y, z) => { const [w, h, y0] = at(z), a = Math.atan2((y - y0) / h, x / w), s = Math.sin(a); if (s < -0.18) return z > -8 && Math.floor((a + 8) * 15) % 2 ? c.copy(FOLD) : c.copy(CREAM); return c.lerpColors(SKY, BLUE, clamp((s + 0.2) * 1.1)); });
  // 開口的邊、甲板、花園。前後各一面木牆，中間一扇圓門
  for (const [z, s] of [[Z1 - 0.05, -1], [Z0 + 0.05, 1]]) { const [w, h, y] = at(z), a0 = lip(z), N = 16, P2 = [], I2 = []; for (let i = 0; i <= N; i++) { const a = a0 + ((PI - 2 * a0) * i) / N, x = Math.cos(a) * w * 0.985, yy = y + Math.sin(a) * h * 0.985; P2.push(x, yy, z, x, DECK - 0.3, z); if (i < N) { const k = i * 2; if (s < 0) I2.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); else I2.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g.setIndex(I2); g.computeVertexNormals(); b.line(0).add(g, '#e8d3ae').line(0.7).cyl(1.05, 1.05, 0.16, '#c98f55', 0, DECK + 0.95, z + s * 0.1, { rx: PI / 2, seg: 22 }).line(0).cyl(0.9, 0.9, 0.2, '#7cc0d8', 0, DECK + 0.95, z + s * 0.1, { rx: PI / 2, seg: 22 }); for (let i = 0; i < 16; i++) { const x = (i / 15 - 0.5) * w * 1.5, q = Math.sqrt(Math.max(0, 1 - (x / w) ** 2)) * h * 0.9; if (Math.abs(x) > 1.2) for (let k = 0; k < 4; k++) b.ball(rnd(0.16, 0.34), pick(['#6cb23c', '#4f9a3c', '#86c548', '#f39ab8', '#ffd86a']), x + rnd(-0.2, 0.2), lerp(DECK, y + q, rnd(0.05, 0.95)), z + s * 0.12, { seg: 6 }); } }
  const rim = [], W = (z) => { const [w, h, y] = at(z); return w * Math.sqrt(Math.max(0, 1 - ((DECK - y) / h) ** 2)); }; for (let i = 0; i <= 14; i++) { const z = lerp(Z0, Z1, i / 14); rim.push([W(z), DECK, z]); } for (let i = 14; i >= 0; i--) { const z = lerp(Z0, Z1, i / 14); rim.push([-W(z), DECK, z]); } b.line(0.9).tube(rim, 0.34, '#f0a94a', { seg: 60, tube: 7, closed: true });
  b.line(0); grid(b, (u, v) => { const z = lerp(Z0, Z1, v), x = (u * 2 - 1) * W(z) * 0.98; return [-x, DECK - 0.28 + Math.sin(x * 1.3) * Math.cos(z * 0.7) * 0.06, z]; }, 16, 24, (x, y, z) => (Math.abs(x - Math.sin(z * 0.35) * 1.6) < 1.05 ? '#e2c79c' : (Math.sin(x * 2.1) + Math.sin(z * 1.7)) > 0.7 ? '#86bf4e' : '#6fae43'));
  seed(88); const tree = (x, z, s, C) => { b.line(0.6).cyl(0.14 * s, 0.24 * s, 1.7 * s, '#8a5c3a', x, DECK - 0.3, z, { seg: 7 }); for (let i = 0; i < 4; i++) b.add(new THREE.IcosahedronGeometry(rnd(0.8, 1.15) * s, 1), pick(C), x + rnd(-0.6, 0.6) * s, DECK + (1.6 + rnd(0.9)) * s, z + rnd(-0.6, 0.6) * s, { scale: [1, 0.8, 1] }); };
  const GRN = ['#4f9a3c', '#6cb23c', '#86c548'], PNK = ['#f39ab8', '#f7b6cc', '#e97fa5']; for (const [x, z, s, C] of [[-3.6, -8, 0.8, GRN], [3.4, -8.2, 0.75, PNK], [-5.5, -4.6, 0.7, PNK], [5.6, -2.6, 0.7, GRN], [-5.3, 9.6, 0.9, GRN], [5, 12, 0.8, PNK], [-3.4, 14.2, 0.7, GRN]]) tree(x, z, s, C);
  for (let i = 0; i < 26; i++) { const z = rnd(Z0 + 1.5, Z1 - 1.5), x = rnd(-0.9, 0.9) * W(z); if (Math.abs(x - Math.sin(z * 0.35) * 1.6) < 1.5 || (x < 0 && Math.abs(z) < 2)) continue; b.line(0).ball(rnd(0.18, 0.4), pick([...GRN, ...PNK, '#ffd86a']), x, DECK - 0.1, z, { seg: 6 }); }
  b.line(0.7).cyl(1.5, 1.5, 0.12, '#c98f55', 3.2, DECK + 0.62, 5.6, { seg: 18 }).cyl(0.16, 0.2, 0.9, '#a9703f', 3.2, DECK - 0.3, 5.6, { seg: 8 }); for (const [x, z, r] of [[-3.200, 5.200, 0.2], [2.4, -3.4, -0.4]]) b.at(x, DECK - 0.3, z, r, (b) => b.box(2.4, 0.14, 0.7, '#c98f55', 0, 0.5, 0, { r: 0.04 }).box(2.4, 0.6, 0.12, '#c98f55', 0, 0.62, -0.32, { r: 0.04 }).box(0.16, 0.5, 0.6, '#8a5c3a', -0.9, 0, 0).box(0.16, 0.5, 0.6, '#8a5c3a', 0.9, 0, 0));
  // 眼睛、微笑、呼吸孔、側面一排窗
  for (const s of [-1, 1]) { const e = skin(22.4, s > 0 ? -0.02 : PI + 0.02, -0.1); b.line(0.8).ball(1.0, '#fdfaf2', ...e, { seg: 16, scale: [0.42, 1, 1] }).line(0).ball(0.74, '#1f2c3a', e[0] + s * 0.2, e[1], e[2] + 0.1, { seg: 14, scale: [0.42, 1, 1] }).ball(0.24, '#ffffff', e[0] + s * 0.5, e[1] + 0.3, e[2] + 0.36, { seg: 8, scale: [0.4, 1, 1] }).ball(0.6, '#f7a99c', ...skin(24.4, s > 0 ? -0.34 : PI + 0.34, -0.05), { seg: 10, scale: [0.4, 0.62, 1] }); b.line(0).tube([27.4, 25.6, 23.6, 21.6, 20.2].map((z, i) => skin(z, s > 0 ? [-0.34, -0.44, -0.47, -0.36, -0.2][i] : PI + [0.34, 0.44, 0.47, 0.36, 0.2][i], 0.03)), 0.12, '#274860', { seg: 14, tube: 5 });
    for (let i = 0; i < 9; i++) { const z = -8 + i * 2.9, p = skin(z, s > 0 ? 0.02 : PI - 0.02, -0.02); b.use('whale').line(0.7).ball(0.72, '#f0a94a', ...p, { seg: 14, scale: [0.24, 1, 1] }).use('whaleglow').line(0).ball(0.52, i % 3 ? '#ffe2a8' : '#c8f1ff', p[0] + s * 0.1, p[1], p[2], { seg: 12, scale: [0.24, 1, 1] }).use('whale'); }
    // 胸鰭
    b.line(1.1); grid(b, (u, v) => { const L = v * 15, w = 5.6 * Math.sin(PI * (0.16 + 0.8 * v)) * (1 - v * 0.3); return [s * (6.6 + L * 0.9), -3 - v * v * 1.6 + Math.sin(u * PI) * 0.42 * (1 - v * 0.6), 12 - L * 0.62 + (s > 0 ? u - 0.5 : 0.5 - u) * w]; }, 5, 12, (x) => (Math.abs(x) > 17 ? '#7cc0d8' : '#4a93b8')); grid(b, (u, v) => { const L = v * 15, w = 5.6 * Math.sin(PI * (0.16 + 0.8 * v)) * (1 - v * 0.3); return [s * (6.6 + L * 0.9), -3 - v * v * 1.6 - Math.sin(u * PI) * 0.3 * (1 - v * 0.6), 12 - L * 0.62 - (s > 0 ? u - 0.5 : 0.5 - u) * w]; }, 5, 12, '#f3e9d8');
    // 尾鰭
    for (const q of [1, -1]) grid(b, (u, v) => { const L = v * 9.6, w = 5.2 * (1 - v) ** 0.7 + 0.2; return [s * L, 1.5 + v * 0.7 + q * Math.sin(u * PI) * 0.34 * (1 - v), -32.4 - v * v * 4.4 + (s * q > 0 ? u - 0.42 : 0.58 - u) * w]; }, 5, 10, q > 0 ? '#3f86ad' : '#f3e9d8'); }
  // 背脊和兩側的星點：像夜空，白天看得到，晚上會亮
  b.use('whaleglow').line(0); seed(17); for (let i = 0; i < 64; i++) { const z = rnd(-26, 26), a = PI / 2 + rnd(-1.25, 1.25); if (z > Z0 - 1.5 && z < Z1 + 1.500 && Math.sin(a) > Math.sin(lip(clamp(z, Z0, Z1))) - 0.22) continue; b.ball(rnd(0.1, 0.24), pick(['#bff2ff', '#ffffff', '#ffe9b8']), ...skin(z, a, 0.02), { seg: 6 }); } for (const [x, z] of [[-5.6, 4], [5.9, 8.600], [-3.4, -7.600], [4.6, -4]]) b.ball(0.26, '#ffdf9a', x, DECK + 1.9, z, { seg: 8 }).use('whale').cyl(0.06, 0.08, 2.1, '#5a4a40', x, DECK - 0.3, z, { seg: 5 }).use('whaleglow');
  return { glass: geo(G, 0.42) };
}

// ---- 航線和班表 ----
// 每一艘都是：停在本城碼頭 → 離開 →（到姊妹城停靠）→ 回來。四艘共用一座碼頭，錯開時間，所以每一分鐘都有船進出
// 碼頭的座標：+z 從城往外，船停在 z = d、船頭朝 -x，左舷貼著棧橋
export const PERIOD = 240, STAY = 26, HOMEPIER = { phi: -0.52, y0: 59.7, z0: 53.8, y1: 60.2, z1: 76.6, w: 4.4, d: 84, y: 59 };
const frame = (x, y, z, ry, [dx, dy, dz]) => { const s = Math.sin(ry), c = Math.cos(ry); return { ry, yaw: ry - PI / 2, to: (a, h, b, out) => out.set(x + a * c + b * s, y + h, z - a * s + b * c), at: [dx, dy, dz] }; };
export const homeDock = frame(SPIRE.x, SPIRE.y, SPIRE.z, HOMEPIER.phi + YAW, [0, HOMEPIER.y, HOMEPIER.d]);
export const sisterDock = (s) => frame(s.at[0], s.at[1], s.at[2], Math.atan2(HOME.x - s.at[0], HOME.z - s.at[2]), s.dock);
const land = (x, z) => { const R = Math.hypot(x, z + 110); return Math.max(height(x, z), R > 640 ? ridge(Math.atan2(z + 110, x), clamp((R - 640) / 620))[1] : -999); };
const IN = [[204, 62, -215], [186, 54, -112], [104, 34, -70], [42, 17, -95]], OUT = [[-46, 16, -167], [-84, 28, -167]], AROUND = [[-126, 44, -200], [-128, 56, -272], [-90, 62, -326], [-25, 64, -352], [75, 66, -350]];
const LEGS = [
  [[...OUT, ...AROUND, [165, 64, -308], [206, 62, -222], [205, 66, -120], [190, 72, -10], [173, 76, 100], [90, 84, 168], [70, 70, 153], [106, 61, 34], [115, 37, -48], [63, 20, -71]]],
  [[...OUT, [-128, 50, -214], [-150, 78, -310], [-120, 114, -460], [-30, 150, -640]], [[-134, 146, -628], [-60, 120, -510], [96, 86, -390], ...IN]], // 冰藏城
  [[...OUT, ...AROUND, [190, 72, -290], [330, 80, -120], [540, 66, 70], [680, 30, 165]], [[720, 44, -25], [540, 80, -80], [340, 84, -170], [214, 60, -140], [110, 36, -72], [42, 17, -95]]], // 潮城
  [[...OUT, ...AROUND, [200, 80, -390], [380, 130, -420]], [[330, 130, -560], [240, 90, -390], ...IN]], // 砂光城
];
// 停靠前後各留一小段直線，船身才會剛好貼齊棧橋
const berth = (D) => { const [x, y, z] = D.at, q = (a, h, b) => D.to(a, y + h, b, V()).toArray(); return D === homeDock ? [q(24, 0.6, z), q(0, 0, z), q(-24, 0.6, z)] : [q(92, 34, z + 120), q(66, 12, z + 34), q(24, 0.8, z), q(0, 0, z), q(-24, 0.8, z), q(-66, 12, z + 34), q(-92, 34, z + 120)]; };
const V0 = 0.35, ACC = 1.0;
function route(legs, D) {
  const P = [...berth(homeDock).slice(1), ...legs[0]]; if (D) P.push(...berth(D), ...legs[1]); P.push(berth(homeDock)[0]);
  // 除了貼著棧橋的那幾點，都要離山坡夠高（沙漠上還有沙丘）
  const c0 = D ? D.to(...D.at, V()) : V(0, 1e5, 0), pts = P.map((p, i) => { const q = V(...p); if (i > 1 && i < P.length - 1 && q.distanceTo(c0) > 30) { let g = -999; for (let a = 0; a < 6; a++) g = Math.max(g, land(q.x + Math.sin(a) * 22, q.z + Math.cos(a) * 22)); q.y = Math.max(q.y, g + 34 + (q.distanceTo(c0) < 420 && c0.x > 500 && c0.z < -300 ? 22 : 0)); } return q; });
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal'); curve.arcLengthDivisions = 1200; const L = curve.getLength(), stops = [0];
  if (D) { const c = D.to(...D.at, V()), p = V(); let best = 1e9, u0 = 0; for (let i = 0; i <= 4000; i++) { const d = curve.getPointAt(i / 4000, p).distanceTo(c); if (d < best) { best = d; u0 = i / 4000; } } stops.push(u0 * L); }
  // 時刻表：離碼頭越近越慢，整圈剛好一個週期
  const n = 1600, near = (x) => Math.min(...stops.map((q) => { const d = Math.abs(x - q); return Math.min(d, L - d); })), table = (vm) => { const T = [0]; for (let i = 0; i < n; i++) { const d = near(((i + 0.5) / n) * L); T.push(T[i] + L / n / Math.min(vm, Math.sqrt(V0 * V0 + 2 * ACC * d))); } return T; };
  let lo = 3, hi = 60; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (table(m)[n] > PERIOD - STAY * stops.length) lo = m; else hi = m; } const T = table(hi), when = (x) => { const k = clamp(x / L) * n, i = Math.min(n - 1, Math.floor(k)); return lerp(T[i], T[i + 1], k - i); };
  const legsT = stops.map(when); return { curve, L, stops, speed: hi, legsT, // legsT：走到每一站要多久（不含停靠）
    // 班表上的第幾秒 → 走到哪裡、停在哪一站（沒停就是 -1）、離上一次靠岸幾秒
    at(c) { const k = stops.length > 1 && c >= legsT[1] + STAY ? 1 : 0, start = legsT[k] + STAY * k, u = c - start; if (u < STAY) return { s: stops[k], stop: k, k, u }; const m = Math.min(c - STAY * (k + 1), T[n]); let a = 0, b = n; while (b - a > 1) { const q = (a + b) >> 1; if (T[q] <= m) a = q; else b = q; } return { s: ((a + clamp((m - T[a]) / Math.max(T[b] - T[a], 1e-6))) / n) * L, stop: -1, k, u }; } };
}

export function makeVoyage(scene) {
  MAT.whale = SKIN; MAT.whaleglow = LIT; const b = B(), { glass } = whale(b), docks = SISTERS.map(sisterDock), lines = LEGS.map((l, i) => route(l, docks[i - 1])), ways = lines.map((l) => l.curve), N = ways.length, C = V(SPIRE.x, 0, SPIRE.z), OFF = [0, 105, 195, 150], M = [], add = (g, m, o, ord) => { const x = new THREE.InstancedMesh(g, m, N); x.frustumCulled = false; x.raycast = () => {}; x.userData.skip = true; if (ord) x.renderOrder = ord; if (o) x.castShadow = true; scene.add(x); M.push(x); return x; };
  // 靠近的船畫完整的、描線；遠的船用併過的、不描線。編號要留著（游動的動作看編號），所以是兩組，不在那一組的縮成零
  const NEAR = 130, soft = [];
  for (const { geo, mat } of parts(b)) {
    add(geo, mat).userData.near = true; if (mat === SKIN) { const l = add(geo, LINE, false, 1.5); l.userData.line = l.userData.near = true; }
    simplify(geo); const far = add(twin(geo), mat); far.userData.far = true; soft.push(far);
  }
  add(glass, GLASS, false, 6);
  const now = ways.map(() => ({ s: 0, stop: -1, k: 0, u: 0, n: 0 })), hold = ways.map(() => 0), pos = V(), tan = V(), q4 = new THREE.Quaternion(), q = q4, e = new THREE.Euler(0, 0, 0, 'YXZ'), one = V(1, 1, 1), mats = ways.map(() => new THREE.Matrix4()), turn = ways.map(() => 0), yaws = ways.map(() => 0), gone = ways.map(() => false), NONE = new THREE.Matrix4().makeScale(0, 0, 0);

  // ---- 播種鳥 ----
  const n = 26, bird = new THREE.BufferGeometry(), BP = [], BW = [], BC = []; const tri = (c, ...L) => { const k = new THREE.Color(c); for (const [x, y, z, w] of L) { BP.push(x, y, z); BW.push(w ?? 0); BC.push(k.r, k.g, k.b); } };
  { const body = '#fff6e6', wing = '#ffb44a', tip = '#ff8a5a', bel = '#5fd6ff'; for (const s of [-1, 1]) { tri(body, [0, 0.16, 0.95], [s * 0.26, 0.02, 0.1], [0, 0.26, 0]); tri(body, [0, 0.26, 0], [s * 0.26, 0.02, 0.1], [0, 0.08, -0.95]); tri(bel, [0, 0.16, 0.95], [0, -0.22, 0.05], [s * 0.26, 0.02, 0.1]); tri(bel, [0, -0.22, 0.05], [0, 0.08, -0.95], [s * 0.26, 0.02, 0.1]); tri(tip, [0, 0.1, -0.8], [s * 0.34, 0.08, -1.55], [0, 0.08, -1.35]); tri(body, [s * 0.16, 0.12, 0.46], [s * 0.95, 0.14, 0.34, 0.5], [s * 0.16, 0.12, -0.34]); tri(wing, [s * 0.95, 0.14, 0.34, 0.5], [s * 0.86, 0.14, -0.4, 0.45], [s * 0.16, 0.12, -0.34]); tri(tip, [s * 0.95, 0.14, 0.34, 0.5], [s * 1.75, 0.16, -0.26, 1], [s * 0.86, 0.14, -0.4, 0.45]); } }
  bird.setAttribute('position', new THREE.Float32BufferAttribute(BP, 3)); bird.setAttribute('w', new THREE.Float32BufferAttribute(BW, 1)); bird.setAttribute('color', new THREE.Float32BufferAttribute(BC, 3));
  const birds = new THREE.InstancedMesh(bird, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: AIR.time, night: AIR.night, warm: AIR.rim }, vertexShader: 'attribute float w; attribute vec3 color; uniform float t, night; varying vec3 c; varying float b; void main(){ vec3 p = position; float i = float(gl_InstanceID), rest = smoothstep(0.75, 0.95, night), f = sin(t * (6.5 + mod(i, 3.0)) + i * 1.7); p.y += mix(f * w * 0.85, -w * 0.3, rest); p.x *= mix(1.0, 1.0 - w * 0.62, rest); c = color; b = step(0.9, color.b) * step(color.r, 0.5); gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(p, 1.0); }', fragmentShader: 'uniform float night; uniform vec3 warm; varying vec3 c; varying float b; void main(){ gl_FragColor = vec4(c * mix(mix(vec3(1.0), warm, 0.2) * (1.0 - night * 0.62), vec3(1.5), b), 1.0); }' }), n); birds.frustumCulled = false; birds.raycast = () => {}; birds.userData.skip = true; scene.add(birds);
  // 種子：從鳥身上飄下來，帶一點光
  const SN = 180, sp = new Float32Array(SN * 3), sb = new Float32Array(SN).fill(-99), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('b', new THREE.BufferAttribute(sb, 1)); const seeds = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: AIR.time, night: AIR.night, px: { value: 800 } }, vertexShader: 'attribute float b; uniform float t, px; varying float a; void main(){ float g = t - b; vec3 p = position; p += vec3(sin(g * 1.7 + b * 9.0) * 1.3 + g * 0.5, -g * 3.1, cos(g * 1.4 + b * 5.0) * 1.3); a = step(0.0, g) * smoothstep(0.0, 0.5, g) * smoothstep(9.0, 6.0, g); vec4 q = modelViewMatrix * vec4(p, 1.0); gl_PointSize = clamp(px * 0.62 / -q.z, 1.6, 26.0) * step(0.01, a); gl_Position = projectionMatrix * q; }', fragmentShader: 'uniform float night; varying float a; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; gl_FragColor = vec4(mix(vec3(1.0, 0.95, 0.62), vec3(1.0, 1.0, 0.86), smoothstep(0.5, 0.0, d)) * (1.0 + night * 0.3), a * smoothstep(1.0, 0.35, d)); }' })); seeds.frustumCulled = false; seeds.raycast = () => {}; seeds.renderOrder = 6; scene.add(seeds);
  const perch = Array.from({ length: n }, (_, i) => { const a = GAP.a + GAP.half + 0.12 + (i / n) * (TAU - GAP.half * 2 - 0.24), r = TOP.R + TOP.w - 1.35; return [V(...toWorld(Math.sin(a) * r, TOP.y + TOP.h + 1.02, Math.cos(a) * r)), a]; }), bp = V(), bq = V(), m = new THREE.Matrix4(), bs = V(1.5, 1.5, 1.5); let drip = 0, next = 0;
  const birdAt = (i, t, out) => { const a = (i / n) * TAU + t * 0.034 * (i % 2 ? 1 : -1) + Math.sin(t * 0.05 + i) * 0.3, w = Math.sin(t * 0.13 + i * 1.7), r = 122 + 46 * w, x = SPIRE.x + Math.sin(a) * r, z = SPIRE.z + Math.cos(a) * r; return out.set(x, Math.max(lerp(44, 6, ease((w + 1) / 2)) + Math.sin(t * 0.9 + i * 2) * 1.6, height(x, z) + 15), z); };

  const api = { mats, yaws, docks: [homeDock, ...docks], lines, now, hold, size(px) { seeds.material.uniforms.px.value = px; }, ways, clock: PERIOD - 55, haste: 1, ridden: -1, shy: 3, off: OFF, // 一打開，天上先空著；過一分鐘，第一艘才從岩台後面游過來
    dockOf: (i, k) => (k ? i : 0), // 第 i 艘的第 k 站是哪一座碼頭（0 是本城）
    // 本城碼頭：現在停著誰，或下一艘是誰、還要幾秒
    board() { let best = null; for (let i = 0; i < N; i++) { const c = (((api.clock + OFF[i]) % PERIOD) + PERIOD) % PERIOD; if (c < STAY - 3) return { ship: i, wait: 0 }; if (!best || PERIOD - c < best.wait) best = { ship: i, wait: PERIOD - c }; } return best; },
    depart(i, left = 6, k = 0) { api.clock += PERIOD * 2; const c = (api.clock + OFF[i]) % PERIOD; api.clock += (k ? lines[i].legsT[1] + STAY : STAY) - left - c; api.haste = 1; }, // 換到第 i 艘快要從第 k 站開走的那一刻
    // 船上的一個位置（船身座標）→ 世界座標，跟著船身一起起伏
    on(id, x, y, z, t, out) { return out.set(x, y + swayAt(id, z, t), z).applyMatrix4(mats[id]); }, deck: DECK - 0.24,
    gone, update(t, dt, cam) {
      { const r = api.ridden, q = now[r]; let far = 1; if (r >= 0 && q.stop < 0) { const l = lines[r], d = Math.min(...l.stops.map((x) => Math.min(Math.abs(q.s - x), l.L - Math.abs(q.s - x)))); far = 1 + (r ? 2.4 : 0.8) * ease((d - 110) / 130); } api.haste += (far - api.haste) * Math.min(1, dt * 0.9); api.clock += dt * api.haste; }
      ways.forEach((w, i) => { const a = api.clock + OFF[i], turnN = Math.floor(a / PERIOD), l = lines[i], q = Object.assign(now[i], l.at(a - turnN * PERIOD)); q.n = turnN * l.stops.length + q.k; const u = (q.s / l.L) % 1, next = PERIOD - (a - turnN * PERIOD), soon = l.stops.length > 1 && q.k === 0 ? l.legsT[1] + STAY - (a - turnN * PERIOD) : next; hold[i] = q.stop >= 0 ? 1 : Math.max(ease(1 - (q.u - STAY) / 5), ease(1 - soon / 6));
        w.getPointAt(u, pos); w.getTangentAt(u, tan); const y = Math.atan2(tan.x, tan.z); w.getTangentAt((u + 14 / l.L) % 1, bq); let d = Math.atan2(bq.x, bq.z) - y; d = Math.atan2(Math.sin(d), Math.cos(d)); turn[i] += (clamp(-d * 0.9, -0.22, 0.22) * (1 - hold[i]) - turn[i]) * Math.min(1, dt * 0.8 * (1 + hold[i] * 2)); yaws[i] = y; pos.y -= swayAt(i, 0, t) * hold[i]; GLASS.uniforms.open.value[i] = ease(clamp(q.stop < 0 ? 0 : Math.min(q.u, STAY - q.u) / 1.6));
        mats[i].compose(pos, q4.setFromEuler(e.set(-Math.asin(clamp(tan.y, -0.4, 0.4)) * 0.7 * (1 - hold[i]), y, turn[i] * (1 - hold[i] * 0.9))), one); });
      // 鏡頭剛好在別的船肚子裡時，那一艘先不畫，不然整個畫面是黑的
      if (cam) mats.forEach((k, i) => { bp.copy(cam).applyMatrix4(m.copy(k).invert()); gone[i] = i !== api.ridden && bp.y < DECK + 0.5 && Math.hypot(bp.x / 7.4, (bp.y - DECK) / 7.6, (bp.z + 3) / 31) < 1; }); // 甲板以上是透明罩，留著看
      const away = mats.map((k) => (cam ? Math.hypot(k.elements[12] - cam.x, k.elements[13] - cam.y, k.elements[14] - cam.z) : 0)), lod = Math.min(3, fit(Math.max(Math.min(...away.filter((d) => d > NEAR), 1e4) - 30, 1))); /* 再簡化，眼睛和窗框會破掉 */
      for (const x of soft) if (x.userData.l !== lod) setLod(x.geometry, (x.userData.l = lod));
      for (const x of M) {
        const { near, far } = x.userData; let some = false; mats.forEach((k, i) => { const on = !gone[i] && (near ? away[i] <= NEAR : far ? away[i] > NEAR : true); some ||= on; x.setMatrixAt(i, on ? k : NONE); });
        x.visible = some; x.instanceMatrix.needsUpdate = true;
      }
      const home = ease((AIR.night.value - 0.45) / 0.4); for (let i = 0; i < n; i++) { birdAt(i, t, bp); birdAt(i, t + 0.4, bq).sub(bp); let y = Math.atan2(bq.x, bq.z), p = -Math.asin(clamp(bq.y / Math.max(bq.length(), 1e-3), -0.6, 0.6)); if (home > 0) { bp.lerp(perch[i][0], home); if (home > 0.98) { y = perch[i][1] - 0.293; p = -0.12; } } m.compose(bp, q.setFromEuler(e.set(p, y, home > 0.9 ? 0 : Math.sin(t * 0.7 + i) * 0.18)), bs.setScalar(cam ? 1.5 * ease(clamp((bp.distanceTo(cam) - api.shy) / 2.5)) : 1.5)); /* 太靠近鏡頭的讓開，不擋畫面 */ birds.setMatrixAt(i, m); }
      birds.instanceMatrix.needsUpdate = true; if (home < 0.1 && (drip += dt) > 0.07) { drip = 0; const i = Math.floor(Math.random() * n); birdAt(i, t, bp); if (bp.distanceTo(C) > 118) { bp.toArray(sp, next * 3); sb[next] = t; next = (next + 1) % SN; sg.attributes.position.needsUpdate = sg.attributes.b.needsUpdate = true; } }
    } };
  return api;
}
