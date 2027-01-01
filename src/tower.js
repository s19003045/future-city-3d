// 兩種塔樓：居住塔、生態研究塔。外觀是完整的房子；內部是同一個位置上的真房間，走進去或開透視才看得到
// 每一棟自己的座標：y=0 是一樓地板，+z 朝城市外面（大門），前半邊是房間，電梯井、樓梯、管線在右邊
import * as THREE from 'three';
import { B, V, PI, TAU, lerp, rnd, seed, dark } from './kit.js';
import { TOWERS, TR, TF, TBASE, PLINTH, RT, SHAFT, SOLID } from './plan.js';
import { Field, place } from './skin.js';
import * as P from './props.js';
import * as N from './nest.js';
import { later } from './later.js';
import { treeTower, budTower, dewTower, limb } from './grown.js';

const { CREAM, PALE, GREY, IRON, ORANGE, WOOD, OAK, STEEL, CYAN, AMBER, BLUE } = P, H = PI / 2, { sin, cos } = Math;

// ---- 內部 ----
const half = (b, R, y, c, th = 0.28) => { const S = new THREE.Shape(); S.moveTo(-R, 0); S.absarc(0, 0, R, PI, 0, true); S.closePath(); b.line(0).add(new THREE.ExtrudeGeometry(S, { depth: th, bevelEnabled: false, curveSegments: 20 }), c, 0, y, 0.18, { rx: H }); }; // 半圓形的樓板
const back = (b, R, y, c) => { b.line(0.6).box(R * 2 - 0.1, TF - 0.28, 0.16, c, 0, y, 0.22).line(0).box(R * 2 - 0.2, 0.16, 0.05, dark(c, 0.8), 0, y, 0.32); };
function shaft(b, floors, R) { // 電梯井、折返樓梯、管線
  const [x0, x1] = SHAFT, xm = (x0 + x1) / 2, h = floors * TF, r = 0.6; b.use('room').line(0.5);
  for (let k = 0; k < 4; k++) limb(b.line(0.6), Array.from({ length: floors * 3 + 1 }, (_, i) => { const a = (k / 4) * TAU + 0.5 + (i / 3) * H; return [xm + sin(a) * (r + 0.05), (i / 3) * TF, 1 + cos(a) * (r + 0.05)]; }), 0.085, 0.06, k % 2 ? '#8fb45e' : '#c99a62', { seg: floors * 9, tube: 5 });
  for (let i = 0; i < floors; i++) { const y = i * TF; N.arch(b, xm, y, 1.62, 1.0, 2.5, '#b9844e', 0.07); const w = Math.sqrt(Math.max(0, (R[i] - 0.45) ** 2 - 1.8 ** 2)), xe = Math.min(4.15, w); if (i < floors - 1) { P.flight(b, 2.35, xe - 0.5, y, y + TF / 2, 1.45, 0.75, WOOD, 6); P.pod(b.line(0.5), xe - 0.25, y + TF / 2 - 0.14, 1.1, 0.72, 0.14, 1.6, '#9fc25e', { n: 3.4, seg: 16 }); limb(b.line(0.4), [[xe - 0.1, y + TF / 2 - 0.1, 1.0], [xe + 0.05, y + TF / 2 - 0.9, 0.7], [xe - 0.1, y, 0.5]], 0.09, 0.12, '#9a7048', { seg: 6, tube: 6 }); P.flight(b, xe - 0.5, 2.35, y + TF / 2, y + TF, 0.68, 0.7, WOOD, 6); } }
  b.use('glow').line(0).ring(r - 0.06, 0.035, '#8fffe0', xm, 0.06, 1, { rx: H, seg: 22, tube: 4 }).use('room'); P.pod(b.line(0.8), xm, TF * 2 + 0.05, 1, 0.98, 2.2, 0.98, '#f4e6c8', { n: 2.7, seg: 18 }); P.pod(b.line(0.4), xm, TF * 2 + 0.55, 1.06, 0.72, 1.3, 0.98, '#a8dcf4', { n: 2.7, seg: 16 }); limb(b.line(0.3), [[xm, TF * 2 + 2.2, 1], [xm + 0.03, TF * 2.9, 1], [xm, h, 1]], 0.05, 0.03, '#7f9f56', { seg: 10, tube: 5 }); b.use('dome').line(0).cyl(r, r, h - 0.1, '#a8ecff', xm, 0, 1, { seg: 20, open: true }).use('room');
}
const SHUT = {}, plate = (b, k, i, L) => { SHUT[`${k}${i}`] = L; void b; };
function homeIn() {
  seed(303); const b = B(), R = TR.home, C = ['#ead9bd', '#e4d2ba', '#f0dcb4', '#d8dccb', '#eed6bc', '#d5dde0', '#dfe8cf']; b.use('room');
  for (let i = 0; i < 7; i++) {
    const y = i * TF; half(b, R[i] - 0.3, y, i === 6 ? '#8fb85a' : i === 0 ? '#dccab0' : WOOD);
    if (i === 4) { const W = R[4] - 0.35; b.line(0.6).box(W - 3.0, TF - 0.28, 0.16, C[4], -(W + 3.0) / 2, y, 0.22).box(W + 1.2, TF - 0.28, 0.16, C[4], (W - 1.2) / 2, y, 0.22).box(1.8, TF - 2.95, 0.16, C[4], -2.1, y + 2.7, 0.22); } else back(b, R[i] - 0.3, y, C[i]);
    if (i < 6) for (const x of [-2.6, -0.5]) N.berry(b, x, y + TF - 0.3, 2.4);
  }
  shaft(b, 7, R); half(b, 4.1, 7 * TF, PALE);
  for (const [x, c, m] of [[4.35, CYAN, 'flow'], [4.7, ORANGE, 'room']]) { P.pipe(b, [[x - 0.35, 0.1, 0.5], [x - 0.35, 12, 0.5], [x - 0.35 - 0.25, 24, 0.5]], 0.11, c, m, 14); b.use('room'); }
  let y = 0; // 門廳與收件區
  N.moss(b, -5.2, 0.6, y + 0.3, y + 2.8, 0.31, { dots: 22 }); N.boughs(b, -3.6, y, 0.78, 2.2, 2.6, 4, 'box'); N.stump(b, -4.3, y, 2.7, 0.62); for (const [x, z, s] of [[-2.2, 0.95, 0.42], [-1.5, 0.9, 0.34]]) b.line(0.6).ball(s, '#d8b07a', x, y + s * 0.8, z, { seg: 12, scale: [1.05, 0.85, 1] }).line(0).ring(s * 0.9, 0.03, '#7f9f56', x, y + s * 0.9, z, { rx: H, seg: 16, tube: 4 });
  b.line(0.7).cyl(0.75, 0.6, 0.55, PALE, -2.2, y, 4.0, { seg: 18 }); P.tree(b, -2.2, y + 0.4, 4.0, 0.85); P.rug(b, 0, y, 4.2, 2, 2.4, '#7fa8a0'); for (const [x, z, c] of [[2.6, 3.0, '#e8b27a'], [2.4, 3.9, '#8fb0a8'], [3.3, 3.5, '#e8a0b0']]) N.cap(b, x, y, z, c);
  plate(b, 'home', 0, [[-5.4, -3.2, 0, 3.6], [-3.2, -1.1, 0, 1.25], [-2.9, -1.5, 3.3, 4.7]]);
  const flat = (i, k) => {
    const y = i * TF, r = R[i]; N.moss(b, -r + 0.9, 0.55, y + 0.5, y + 2.85, 0.31, { tone: k, dots: 24 }); N.nest(b, -r + 2.2, y, 1.75, ['#8fc0b0', '#f0b088', '#8fb0d8'][k]); P.rug(b, -1.2, y, 2.8, 2, 1.8, ['#d8b48a', '#8fb0a8', '#d89a8a'][k]);
    N.stump(b, -r + 3.95, y, 0.85, 0.52, 0.9); b.line(0.4).box(0.42, 0.3, 0.03, '#e8f6d8', -r + 3.9, y + 0.98, 0.72, { rx: -0.3, r: 0.05 }).use('glow').line(0); for (let q = 0; q < 3; q++) b.box(0.26 - q * 0.05, 0.02, 0.01, '#c8ffa0', -r + 3.9, y + 1.08 + q * 0.06, 0.75 - q * 0.02); b.use('room'); // 葉子做的信
    N.cap(b, -r + 3.9, y, 1.6, ['#e8a878', '#8fc0b0', '#e8a0b0'][k]); N.boughs(b, -0.1, y, 0.66, 0.8, 2.2, 4, 'book'); P.pot(b, -0.3, y, r - 1.5, 0.7, 12);
    if (k === 1) { N.stump(b, -1.2, y, 3.2, 0.6); P.meal(b, -1.2, y + 0.92, 3.2); N.cap(b, -2.1, y, 3.3); N.cap(b, -0.35, y, 3.3, '#8fb0a8'); }
    plate(b, 'home', i, [[-r, -r + 3.15, 0, 3.1], [-r + 3.15, -r + 4.9, 0, 1.2], ...(k === 1 ? [[-1.8, -0.6, 2.6, 3.8]] : [])]);
  }; flat(1, 0); flat(3, 1); flat(5, 2);
  y = 2 * TF; // 共享廚房：泥爐在中間，誰煮都可以
  N.moss(b, -5.2, 0.5, y + 1.6, y + 2.9, 0.31, { tone: 2, dots: 16 }); N.hearth(b, -2.3, y, 0.95, 0.82); N.boughs(b, -4.0, y, 0.72, 1.5, 2.2, 4); N.boughs(b, -0.75, y, 0.72, 0.9, 2.0, 3); N.herbs(b, -4.8, -0.2, y + 2.9, 1.5, 9);
  for (const [x, z] of [[-3.2, 3.5], [-0.8, 4.3]]) { N.stump(b, x, y, z, 0.72); P.meal(b, x, y + 0.92, z); for (const a of [0.7, 2.6, 4.6]) N.cap(b, x + sin(a) * 1.05, y, z + cos(a) * 1.05, a > 4 ? '#e8b27a' : '#8fc0b0'); }
  plate(b, 'home', 2, [[-5, -0.3, 0, 1.75], [-3.95, -2.45, 2.75, 4.25], [-1.55, -0.05, 3.55, 5.05]]);
  y = 4 * TF; // 客廳：一張桌子，一半在這裡，一半在潮城
  N.twinWindow(b, -2.1, y, 0.3); N.moss(b, -5.0, -3.1, y + 0.3, y + 2.9, 0.31, { tone: 1, dots: 10 }); N.moss(b, -1.1, 0.6, y + 0.3, y + 2.9, 0.31, { tone: 1, dots: 10 }); P.rug(b, -2, y, 2.6, 3, 2.2, '#c98a6a');
  for (const [x, z, c] of [[-2.95, 1.0, '#e8b27a'], [-1.25, 1.0, '#8fc0b0'], [-2.1, 1.85, '#e8a0b0']]) N.cap(b, x, y, z, c); N.stump(b, -0.2, y, 3.3, 0.5, 0.6, 4); for (const [x, z, c] of [[-0.75, 4.0, '#e8b27a'], [0.35, 3.9, '#8fc0b0'], [-3.9, 2.6, '#e8a0b0']]) N.cap(b, x, y, z, c); P.pot(b, -4.2, y, 1.0, 0.8, 14); P.pot(b, -3.6, y, 3.5, 0.7, 12);
  plate(b, 'home', 4, [[-0.7, 0.3, 2.8, 3.8], [-2.9, -1.3, 0, 1.5]]);
  y = 6 * TF; // 空中花園
  P.tree(b, -2.9, y, 1.6, 1.0, ['#e8a0b8', '#f0b8c8', '#e58aa8']); P.tree(b, -0.9, y, 1.1, 0.85); for (let i = 0; i < 16; i++) { const a = -1.4 + (i / 15) * 2.6; P.plant(b, sin(a) * 3.6, y, cos(a) * 3.6, rnd(0.5, 0.8), 9, i % 3 ? undefined : ['#f0b0d0', '#ffd86a', '#c9a0e8']); } for (const [x, z] of [[-2.2, 2.7], [-1.4, 2.9], [-0.7, 2.5]]) N.cap(b, x, y, z, '#d8b07a', 1.1); plate(b, 'home', 6, [[-3.3, -2.5, 1.2, 2.0]]);
  P.drum(b, 0.2, 7 * TF, 1.2, 1.0, 0.7, '#2fa6e0'); return b;
}
// 螢幕上的動物：鹿、鳥、狐狸
const beast = (b, x, y, z, k) => { const m = b.mt, c = '#c8ffdc'; b.use('glow').line(0); if (k === 0) { b.box(0.34, 0.16, 0.01, c, x, y, z); for (const s of [-0.13, -0.05, 0.08, 0.14]) b.box(0.03, 0.2, 0.01, c, x + s, y - 0.18, z); b.box(0.07, 0.2, 0.01, c, x + 0.17, y + 0.1, z, { rz: -0.4 }).box(0.14, 0.07, 0.01, c, x + 0.25, y + 0.27, z).box(0.02, 0.16, 0.01, c, x + 0.21, y + 0.33, z, { rz: 0.3 }).box(0.02, 0.16, 0.01, c, x + 0.25, y + 0.33, z, { rz: -0.3 }); } else if (k === 1) { b.ball(0.1, '#ffe0a8', x, y + 0.08, z, { seg: 9, scale: [1.6, 0.8, 0.1] }); for (const s of [-1, 1]) b.box(0.34, 0.05, 0.01, '#ffe0a8', x + s * 0.18, y + 0.14, z, { rz: s * 0.45 }); } else { b.ball(0.12, '#ffb878', x, y + 0.05, z, { seg: 9, scale: [1.7, 0.8, 0.1] }).ball(0.08, '#ffb878', x + 0.24, y + 0.16, z, { seg: 8, scale: [1, 1, 0.1] }).box(0.05, 0.1, 0.01, '#ffb878', x + 0.2, y + 0.22, z).box(0.05, 0.1, 0.01, '#ffb878', x + 0.28, y + 0.22, z).ball(0.08, '#ffe8d0', x - 0.27, y + 0.1, z, { seg: 8, scale: [2, 0.7, 0.1] }); } b.use(m); };
function labIn() {
  seed(304); const b = B(), R = TR.lab, C = ['#e3e0d4', '#c8d4d8', '#c4d6de', '#b9c8c4', '#e2e4dc', '#d8e2c8', '#d8e2c8']; b.use('room'); for (let i = 0; i < 7; i++) { half(b, R[i] - 0.3, i * TF, i === 1 ? '#a8b0b4' : i === 5 ? '#c8b48a' : i === 6 ? '#a98a5a' : '#ddd8cc'); if (i < 6) { back(b, R[i] - 0.3, i * TF, C[i]); for (const x of [-2.8, -0.8]) b.use('glow').line(0).box(1.3, 0.06, 0.3, '#fff4d8', x, i * TF + TF - 0.36, 2.2).use('room'); } } shaft(b, 6.9 | 0, R);
  let y = 0; // 收送樣本
  P.counter(b, -3.5, y, 2.5, 2.6, 0.5, PALE); P.screen(b, -3.6, y + 0.98, 2.4, 0.7, 0.45, 0.5); b.use('room'); P.cart(b, -1.1, y, 4.2, 0.5); P.shelf(b, -3.9, y, 0.7, 2, 2.5, 0, 'box'); P.shelf(b, -1.8, y, 0.7, 1.7, 2.5, 0, 'jar'); P.crate(b, -4.6, y, 3.6, 0.6, '#9fc4d4', 0.6); P.pot(b, 2.6, y, 4.2, 0.9); plate(b, 'lab', 0, [[-4.9, -2.3, 1.9, 3.5], [-5, -0.9, 0, 1.15], [-1.8, -0.4, 3.7, 4.7]]);
  y = TF; // 蓄水機房：水從這裡打上去
  P.tank(b, -3.7, y, 1.6, 2.4, 2.2, 1.5); P.pump(b, -1.35, y, 1.5, 0.82); b.line(0.6); P.pipe(b, P.bend([[-2.5, y + 0.6, 1.6], [-1.95, y + 0.6, 1.5]], 0.1), 0.13, CYAN, 'flow', 6); b.use('room'); P.wheel(b, -2.2, y + 1.25, 1.55, 0.26); P.drum(b, -2.6, y, 3.6, 0.6, 1.5); plate(b, 'lab', 1, [[-5, -2.35, 0, 2.5], [-2.35, -0.3, 0.8, 2.1], [-3.25, -1.95, 2.95, 4.25]]);
  const X = 0.62, Z = 0.56, up = [[-1.22, y + 1.5, 1.5], [-1.22, y + 2.3, 1.5], [X, y + 2.3, 1.2], [X, y + 2.9, Z], [X, 6 * TF + 3.1, Z], [X, 6 * TF + 3.7, Z + 0.4]]; P.pipe(b, P.bend(up, 0.35), 0.15, CYAN, 'flow', 90); b.use('room'); for (let i = 2; i < 7; i++) P.flange(b, X, i * TF, Z, 0.17); P.wheel(b, X, 3 * TF + 1.6, Z + 0.25, 0.22);
  y = 2 * TF; // 種子庫：一面蜂巢，一格一顆種子
  P.comb(b, -2.4, y, 0.62, 9, 6); P.table(b, -2.2, y, 3.2, 0.75); P.flasks(b, -2.2, y + 0.92, 3.1, 5, 0.22); for (const [x, z] of [[-4.0, 2.4], [-0.6, 4.2]]) P.drum(b, x, y, z, 0.42, 1.5, '#8fd8e0'); plate(b, 'lab', 2, [[-5, -0.3, 0, 1.2], [-2.95, -1.45, 2.45, 3.95], [-4.5, -3.5, 1.9, 2.9], [-1.05, -0.15, 3.75, 4.65]]);
  y = 3 * TF; // 野生動物監測室
  [-3.6, -2.25, -0.9].forEach((x, i) => { P.screen(b, x, y + 1.35, 0.42, 1.25, 1.05, 0, ['#14493c', '#17456a', '#4a3a24'][i], 9); beast(b, x, y + 1.72, 0.5, i); b.use('room'); }); P.desk(b, -2.25, y, 1.25, 3.6, 0, 0.8, PALE); for (let i = 0; i < 9; i++) b.line(0).box(0.24, 0.04, 0.16, ['#8ac04a', '#f0a83a', '#8fc8e8'][i % 3], -3.7 + i * 0.36, y + 0.97, 1.3); P.chair(b, -3.0, y, 2.2, PI, '#7fb89a'); P.chair(b, -1.4, y, 2.2, PI, '#7fb89a'); P.pot(b, -3.8, y, 3, 0.7); plate(b, 'lab', 3, [[-4.1, -0.4, 0, 1.7]]);
  y = 4 * TF; // 實驗室
  P.counter(b, -2.4, y, 0.8, 3.6, 0, '#e8ecee'); P.flasks(b, -3.2, y + 0.98, 0.75, 5); P.scope(b, -1.6, y + 0.98, 0.8, 1); P.screen(b, -0.8, y + 1.05, 0.55, 0.7, 0.5); b.use('room'); P.counter(b, -2.3, y, 2.9, 2.4, 0, '#e8ecee'); P.scope(b, -2.9, y + 0.98, 2.9, 1); P.flasks(b, -1.8, y + 0.98, 2.9, 4); P.cupboard(b, -2.4, y + 1.95, 0.55, 3.2, 0.5); plate(b, 'lab', 4, [[-4.4, -0.5, 0, 1.3], [-3.6, -1, 2.4, 3.4]]);
  y = 5 * TF; // 育苗室
  P.rack(b, -2.9, y, 0.75, 2.0, 4); P.rack(b, -0.95, y, 0.75, 1.5, 4); P.rack(b, -2.2, y, 2.7, 1.9, 3, 0.25, '#ffe0a8'); plate(b, 'lab', 5, [[-4, -0.1, 0, 1.15], [-3.2, -1.2, 2.2, 3.2]]);
  y = 6 * TF; // 玻璃溫室：水從管子滴下來
  for (const [x, z, s] of [[-2.2, 1.2, 0.85], [-0.6, 2.6, 0.7]]) P.tree(b, x, y, z, s, ['#6ab83c', '#86c548', '#ffb04a']); for (let i = 0; i < 12; i++) { const a = -1.5 + (i / 11) * 2.6; P.plant(b, sin(a) * 3.1, y, cos(a) * 3.1 + 0.1, 0.6, 9); } for (let i = 0; i < 9; i++) { const a = PI - 0.9 + (i / 8) * 1.8; P.plant(b, sin(a) * 2.6, y, cos(a) * 2.6, 0.8, 10); } P.palm(b, -0.4, y, -1.6, 1.15, false); const ring = Array.from({ length: 15 }, (_, i) => { const a = 0.55 - (i / 14) * 2.6; return [sin(a) * 2.1, y + 3.7, cos(a) * 2.1 - 0.4]; }); P.pipe(b, [[X, y + 3.7, Z + 0.4], ...ring], 0.09, CYAN, 'flow', 34); b.use('glow').line(0); for (let i = 1; i < 14; i += 2) for (let k = 0; k < 3; k++) b.ball(0.05, '#a8f0ff', ring[i][0], y + 3.3 - k * 0.9 - (i % 3) * 0.2, ring[i][2], { seg: 5, scale: [1, 1.8, 1] }); b.use('room'); plate(b, 'lab', 6, [[-2.5, -1.9, 0.9, 1.5]]); return b;
}

export function makeTowers(scene) {
  const y = TBASE + PLINTH, m = (t) => place(sin(t.phi) * RT, y, cos(t.phi) * RT, t.phi), F = {}, out = {};
  for (const [k, inn] of [['home', homeIn], ['lab', labIn]]) { const L = TOWERS.filter((t) => t.kind === k); const f = later(() => new Field(scene, inn(), L.map(m), { near: 30 })); F[k] = { L, inn: f }; for (let i = 0; i < 7; i++) Object.defineProperty(SOLID, `${k}${i}`, { enumerable: true, configurable: true, get: () => { f(); return SHUT[`${k}${i}`]; } }); }
  for (const [k, make] of [['tree', treeTower], ['bud', budTower], ['dew', dewTower]]) out[k] = new Field(scene, make(), TOWERS.filter((t) => t.form === k).map(m), { near: 36, cast: true });
  return { F, out, room: null, update() {}, show(cam, want, hide, far) { for (const k in out) out[k].update(cam, hide ? () => false : null, far); for (const k in F) { const on = (i) => !!want?.(F[k].L[i]); if (F[k].inn.done() || F[k].L.some((_, i) => on(i))) F[k].inn().update(cam, on); } } };
}
void V; void lerp; void AMBER;
