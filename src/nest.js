// 五百年後的家：牆是會發光的苔，床、桌、架子從地板長出來，窗的另一邊是別座城市的朋友
// 擺的位置和 plan.js 的 SOLID 對得上，走路不會穿過去
import * as THREE from 'three';
import { MAT, AIR, PI, TAU, clamp, lerp, rnd, pick, mixc } from './kit.js';
import { grid } from './ring.js';
import { limb } from './grown.js';
import { OAK, PALE, plant, meal, leafy, LEAF } from './props.js';

const { sin, cos } = Math, H = PI / 2, SAP = ['#c99a62', '#b9844e', '#d8b07a'], GLOW = ['#d9ffa6', '#b8ffd0', '#ffe7a0'];

// 窗的另一邊：晚上跟著變成夜晚，太陽變成月亮
MAT.beyond = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); MAT.beyond.onBeforeCompile = (sh) => { sh.uniforms.uNight = AIR.night; sh.fragmentShader = `uniform float uNight;\n${sh.fragmentShader}`.replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 c = diffuseColor.rgb; diffuseColor.rgb = mix(c, mix(c * vec3(0.1, 0.16, 0.36), vec3(0.86, 0.9, 1.0), smoothstep(0.7, 0.84, c.g)), uNight); }'); };

// 會發光的苔牆：軟軟的起伏，亮點夜裡就是燈
export function moss(b, x0, x1, y0, y1, z, { ry = 0, tone = 0, dots = 14 } = {}) {
  const w = x1 - x0, h = y1 - y0, nx = Math.max(4, Math.round(w * 2.6)), ny = Math.max(3, Math.round(h * 2.6)), hill = (x, y) => 0.19 + 0.08 * sin(x * 2.3 + y * 1.1 + tone) + 0.06 * sin(y * 3.1 - x * 1.4), m = b.mt;
  const edge = (u, v) => clamp(Math.min(u, 1 - u, v, 1 - v) * 9), P = (u, v) => { const x = (u - 0.5) * w, y = v * h; return [x + 0.12 * sin(v * 9 + tone) * (u < 0.01 || u > 0.99), y0 + y + 0.1 * sin(u * 11 + tone) * (v > 0.99), hill(x, y) * edge(u, v)]; };
  b.at((x0 + x1) / 2, 0, z, ry, (b) => {
    b.line(0); grid(b, (u, v) => P(u, v), nx, ny, (x, y) => mixc(mixc('#5f9a48', '#9fcf62', clamp(0.5 + 0.6 * sin(x * 3.7 + y * 2.9))), ['#cfe88a', '#a8e0b0', '#f0dc9a'][tone % 3], clamp((y - y0) / h) * 0.55));
    b.use('glow'); for (let i = 0; i < dots; i++) { const u = rnd(0.08, 0.92), v = rnd(0.12, 0.92), [x, y, q] = P(u, v); b.ball(rnd(0.022, 0.05), GLOW[(i + tone) % 3], x, y, q + 0.02, { seg: 5 }); } b.use(m);
  });
}
// 掛在天花板上的發光果子
export const berry = (b, x, y, z, n = 3) => { const m = b.mt; b.line(0); for (let i = 0; i < n; i++) { const a = i * 2.4 + x, L = 0.3 + 0.2 * ((i * 2) % 3), q = 0.22 * (n > 1); b.use('room').tube([[x, y, z], [x + sin(a) * q * 0.5, y - L * 0.4, z + cos(a) * q * 0.5], [x + sin(a) * q, y - L, z + cos(a) * q]], 0.014, '#6f8f4a', { seg: 3, tube: 4 }).use('glow').ball(0.1 + 0.02 * (i % 2), GLOW[(i + 2) % 3], x + sin(a) * q, y - L - 0.08, z + cos(a) * q, { seg: 8, scale: [1, 1.2, 1] }); } b.use(m); };
// 樹樁桌：底下是張開的根
export function stump(b, x, y, z, r = 0.7, h = 0.92, roots = 5) {
  b.line(0.7).lathe([[r * 0.62, 0], [r * 0.34, h * 0.34], [r * 0.4, h * 0.7], [r * 0.96, h - 0.1], [r, h - 0.03], [r * 0.94, h]], SAP[1], x, y, z, { seg: 18 }).line(0).cyl(r * 0.95, r * 0.95, 0.02, SAP[2], x, y + h - 0.015, z, { seg: 18 }).ring(r * 0.55, 0.012, SAP[1], x, y + h + 0.008, z, { rx: H, seg: 16, tube: 3 });
  for (let i = 0; i < roots; i++) { const a = (i / roots) * TAU + x; limb(b, [[x + sin(a) * r * 0.3, y + h * 0.4, z + cos(a) * r * 0.3], [x + sin(a) * r * 0.62, y + 0.1, z + cos(a) * r * 0.62], [x + sin(a) * r * 1.05, y - 0.02, z + cos(a) * r * 1.05]], 0.1, 0.03, SAP[1], { seg: 5, tube: 5 }); }
}
// 蘑菇凳
export const cap = (b, x, y, z, c = '#e8a878', s = 1) => b.line(0.6).lathe([[0.2 * s, 0], [0.13 * s, 0.22], [0.16 * s, 0.4], [0.34 * s, 0.44], [0.37 * s, 0.5], [0.28 * s, 0.59], [0, 0.62]], c, x, y, z, { seg: 13 });
// 窩床：像半個豆莢
export function nest(b, x, y, z, c = '#9cc4b4') {
  b.line(0); b.tube(Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * TAU; return [x + sin(a) * 0.97, y + 0.34 + 0.62 * clamp(-cos(a) * 0.7 + 0.35) ** 1.3, z + cos(a) * 1.24]; }), 0.06, SAP[2], { seg: 32, tube: 6, closed: true }); grid(b, (u, v) => { const a = u * TAU, k = 0.72 + 0.28 * sin(v * H), up = 0.34 + 0.62 * clamp(-cos(a) * 0.7 + 0.35) ** 1.3; return [x + sin(a) * 1.0 * k, y + v * up, z + cos(a) * 1.28 * k]; }, 20, 4, (px, py) => mixc(SAP[1], '#e6c998', clamp((py - y) * 1.3)));
  grid(b, (u, v) => { const a = -u * TAU, k = (0.72 + 0.28 * sin(v * H)) * 0.94, up = 0.34 + 0.62 * clamp(-cos(a) * 0.7 + 0.35) ** 1.3; return [x + sin(a) * 1.0 * k, y + 0.05 + v * (up - 0.05), z + cos(a) * 1.28 * k]; }, 20, 3, '#d9bd92');
  b.line(0.5).ball(0.86, '#fbf6ee', x, y + 0.26, z, { seg: 16, scale: [1, 0.3, 1.32] }).ball(0.84, c, x, y + 0.36, z + 0.34, { seg: 16, scale: [1, 0.3, 0.95] }).ball(0.34, PALE, x - 0.12, y + 0.55, z - 0.68, { seg: 10, scale: [1.3, 0.5, 0.8] });
  b.line(0); for (let i = 0; i < 6; i++) { const a = PI - 0.9 + i * 0.36; leafy(b.use('green'), x + sin(a) * 0.98, y + 0.8, z + cos(a) * 1.25, a, 0.7, 0.4, 0.12, LEAF[i % 4], 0.6); } b.use('room');
}
// 枝條架：兩根彎彎的樹枝中間長出一格一格的托盤
export function boughs(b, x, y, z, w = 1.6, h = 2.2, rows = 4, kind = 'jar') {
  for (const s of [-1, 1]) limb(b.line(0.6), [[x + s * w * 0.5, y - 0.05, z], [x + s * w * 0.56, y + h * 0.35, z + 0.04], [x + s * w * 0.42, y + h * 0.72, z], [x + s * w * 0.6, y + h, z]], 0.1, 0.045, SAP[0], { seg: 9, tube: 6 });
  for (let i = 0; i < rows; i++) {
    const q = y + 0.3 + (i * (h - 0.45)) / rows; b.line(0.5).box(w * 0.98, 0.06, 0.38, SAP[2], x, q, z, { r: 0.03 }).line(0);
    for (let j = 0; j < Math.round(w * 2.6); j++) { const px = x - w * 0.4 + (j / Math.max(1, Math.round(w * 2.6) - 1)) * w * 0.8, c = ['#d9764a', '#e8c25a', '#7fb89a', '#8fc8e8', PALE, '#c9a0e8'][(i * 3 + j * 2) % 6]; if (kind === 'jar') b.cyl(0.075, 0.09, 0.2 + ((i + j) % 2) * 0.07, c, px, q + 0.06, z, { seg: 8 }); else if (kind === 'box') b.ball(0.13, SAP[(i + j) % 3], px, q + 0.17, z, { seg: 7, scale: [1.1, 0.8, 1] }); else if ((i + j) % 3) b.box(0.07, 0.27 + (j % 2) * 0.05, 0.2, c, px, q + 0.06, z); else plant(b, px, q + 0.05, z, 0.28, 6); }
  }
}
// 吃飯的人（窗的另一邊、坐著，只看得到上半身）
function diner(b, x, y, z, ry, c, hair, skin, s = 1) {
  b.at(x, y, z, ry, (b) => { b.line(0.5).lathe([[0.34, 0], [0.3, 0.3], [0.2, 0.66], [0, 0.7]], c, 0, 0, 0, { seg: 12 }).ball(0.3, skin, 0, 0.94, 0.02, { seg: 13 }).ball(0.33, hair, 0, 1.03, -0.07, { seg: 13, scale: [1, 0.95, 0.96] }).line(0); for (const k of [-1, 1]) { b.ball(0.033, '#2a2420', k * 0.11, 0.93, 0.29, { seg: 6 }).ball(0.045, '#f0a08a', k * 0.18, 0.85, 0.25, { seg: 6, scale: [1, 0.6, 0.5] }); limb(b, [[k * 0.22, 0.56, 0.04], [k * 0.36, 0.36, 0.24], [k * 0.18, 0.34, 0.5]], 0.085, 0.06, c, { seg: 5, tube: 5 }); b.ball(0.065, skin, k * 0.18, 0.34, 0.52, { seg: 7 }); } b.tube([[-0.075, 0.85, 0.285], [0, 0.815, 0.305], [0.075, 0.85, 0.285]], 0.012, '#a04a3c', { seg: 5, tube: 4 }); }, s);
}
// 兩座城共用的窗：桌子一半在這裡，一半在潮城那一家。窗框是長成一圈的樹根
export function twinWindow(b, x, y, z, w = 1.5, h = 2.5) {
  const m = b.mt, deep = 2.1; b.at(x, y, z, 0, (b) => {
    // 另一邊：黃昏的海、潮城的大樹、他們家的牆
    b.use('beyond').line(0); grid(b, (u, v) => [(u - 0.5) * w * 2.5, v * (h + 0.5) - 0.3, -deep - 0.02], 1, 8, (px, py) => (py < 1.15 ? mixc('#1c6f86', '#4fb0b4', clamp(py / 1.15)) : mixc('#e8a07a', '#6a86b8', clamp((py - 1.15) / 1.7))));
    b.box(w * 2.4, 0.02, 0.01, '#ffe0b0', 0, 1.15, -deep).ball(0.17, '#fff0c0', -0.55, 1.42, -deep, { seg: 14, scale: [1, 1, 0.1] }); for (let i = 0; i < 7; i++) b.box(0.34 - i * 0.03, 0.018, 0.01, '#ffd9a0', -0.55 + sin(i * 2) * 0.05, 1.05 - i * 0.09, -deep + 0.01);
    b.use('room').tube([[0.7, 1.05, -deep + 0.05], [0.74, 1.5, -deep + 0.05], [0.68, 1.95, -deep + 0.05]], 0.06, '#5a4a44', { seg: 5, tube: 5 }); for (const [dx, dy, r] of [[0, 2.05, 0.3], [-0.26, 1.94, 0.2], [0.28, 1.92, 0.22], [0.05, 1.68, 0.17]]) b.ball(r, '#3f6a58', 0.7 + dx, dy, -deep + 0.06, { seg: 10, scale: [1.4, 0.5, 0.15] }); b.use('glow'); for (let i = 0; i < 7; i++) b.ball(0.018, '#ffe0a0', 0.45 + (i % 4) * 0.17, 1.85 + (i % 3) * 0.1, -deep + 0.12, { seg: 4 });
    b.use('room'); b.box(w * 2.4, 0.08, deep, '#9a7048', 0, -0.08, -deep / 2); for (const s of [-1, 1]) grid(b, (u, v) => [s * (w * 0.62 + 0.1 + (1 - u) * 0.5), v * h * 1.1, -0.2 - u * (deep - 0.2)], 3, 4, (px, py) => mixc('#2f7f86', '#8fd0c0', clamp(py / h)));
    b.box(w * 2.4, 0.06, deep, '#a9dccb', 0, h + 0.03, -deep / 2); // 他們家的天花板
    // 桌子從這裡一直伸到那裡
    b.line(0); grid(b, (u, v) => { const q = v * PI, zz = lerp(1.05, -1.35, u), r = 0.62 * Math.max(0, 1 - Math.abs(u * 2 - 1) ** 5) ** 0.5; return [-cos(q) * r, 0.92 - sin(q) * 0.16, zz]; }, 14, 8, SAP[1]); grid(b, (u, v) => { const zz = lerp(1.05, -1.35, u), r = 0.62 * Math.max(0, 1 - Math.abs(u * 2 - 1) ** 5) ** 0.5; return [(1 - v * 2) * r, 0.92, zz]; }, 14, 2, SAP[2]);
    for (const zz of [0.55, -0.85]) limb(b, [[0, 0.8, zz], [0.06, 0.45, zz], [0, 0, zz]], 0.16, 0.24, SAP[1], { seg: 4, tube: 7 }); meal(b, 0, 0.93, 0.5); meal(b, 0, 0.93, -0.72); b.line(0.4).lathe([[0.1, 0], [0.24, 0.12], [0.26, 0.2], [0.2, 0.2], [0, 0.16]], '#7fc0c8', 0, 0.93, -0.12, { seg: 14 }).line(0).ball(0.13, '#ffb060', 0, 1.1, -0.12, { seg: 8, scale: [1, 0.6, 1] });
    diner(b, 0, 0.42, -1.62, 0, '#3fa0a0', '#2a2220', '#c98a5e'); diner(b, -0.84, 0.38, -0.86, 1.15, '#f0b04a', '#f4f0ea', '#e8b48c', 0.92); diner(b, 0.82, 0.42, -0.9, -1.15, '#e8788a', '#5a3a28', '#e0a878', 0.72);
    // 牆：圓窗外面補滿，才看不到牆後面
    b.line(0); grid(b, (u, v) => { const q = -u * TAU, sx = sin(q), sy = cos(q), k = Math.min(1.02 / Math.max(Math.abs(sx), 1e-3), 1.42 / Math.max(Math.abs(sy), 1e-3)); return [lerp(sx * w * 0.58, sx * k, v), lerp(h * 0.5 + sy * h * 0.49, 1.36 + sy * k, v), 0]; }, 32, 1, '#e4cfa8');
    // 這一邊的窗框
    const ring = (k, r) => Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * TAU; return [sin(a) * (w * 0.62 + 0.05 * sin(i * 1.7 + k)), h * 0.5 + cos(a) * h * 0.52, 0.02 + 0.05 * cos(i * 1.3 + k)]; }).map((p) => [p[0], Math.max(p[1], 0.02), p[2] + r]); b.line(0.7).tube(ring(0, 0), 0.12, SAP[0], { seg: 44, tube: 7 }).tube(ring(2, 0.07), 0.07, '#7f9f56', { seg: 44, tube: 5 });
    b.use('glow').line(0); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; b.ball(0.03, GLOW[i % 3], sin(a) * w * 0.7, h * 0.5 + cos(a) * h * 0.56, 0.08, { seg: 5 }); }
  }); b.use(m);
}
// 泥爐：大家一起煮飯的地方，肚子裡的光是地熱
export function hearth(b, x, y, z, s = 1) {
  const m = b.mt; b.line(0.8).lathe([[0.95 * s, 0], [1.0 * s, 0.35], [0.86 * s, 0.95], [0.52 * s, 1.3], [0.3 * s, 1.55], [0.26 * s, 2.7]], '#e8cba6', x, y, z, { seg: 18 }).line(0.5); const F = z + 0.86 * s; b.box(0.62 * s, 0.5 * s, 0.24, '#5a3a2a', x, y + 0.3, F - 0.1, { r: 0.2 }).use('glow').line(0).ball(0.22 * s, '#ff9a4a', x, y + 0.46, F, { seg: 9, scale: [1.2, 0.7, 0.3] }).use(m);
  b.line(0.4).cyl(0.26, 0.22, 0.24, '#d8643c', x - 0.62 * s, y + 0.98, z + 0.35, { seg: 14 }).cyl(0.2, 0.17, 0.18, '#7fb89a', x + 0.62 * s, y + 0.98, z + 0.35, { seg: 14 });
}
// 掛在窗邊的香草
export const herbs = (b, x0, x1, y, z, n = 7) => { const m = b.mt; b.line(0).tube([[x0, y, z], [(x0 + x1) / 2, y - 0.08, z], [x1, y, z]], 0.02, OAK, { seg: 5, tube: 4 }).use('green'); for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) leafy(b, lerp(x0, x1, (i + 0.5) / n), y - 0.1, z, k * 1.3 + i, -0.9, 0.42, 0.07, pick(i % 3 ? LEAF : ['#c9a0e8', '#e8a0b8']), 0.9); b.use(m); };
