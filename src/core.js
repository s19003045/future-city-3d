// 主塔：四支弧形支柱、岩盤錨座、中央能源核心、檢修平台、可拉出的核心外罩、花園平台
import * as THREE from 'three';
import { B, V, PI, TAU, AIR, clamp, lerp, ease, rnd, seed, dark } from './kit.js';
import { DECK } from './plan.js';
import { CREAM, PALE, GREY, IRON, ORANGE, WOOD, OAK, STEEL, CYAN, AMBER, BLUE, plant, palm, tree, rail, pipe, bend, screen, flange } from './props.js';
import { grid } from './ring.js';

const H = PI / 2, { sin, cos } = Math;
const LEG = new THREE.CatmullRomCurve3([[29, 0], [22.5, 12], [14, 30], [8.5, 50], [7.6, 70], [5.2, 95], [1.6, 114], [0.5, 122]].map(([r, y]) => V(r, y, 0)));
// 一支支柱：奶油色外殼，內側是深灰的骨架，有一格一格的橫梁和一條青光
export function legs(b, k = 1, size = 1) {
  const c = V(), t = V(), at = (u, x, z) => { LEG.getPoint(clamp(u), c); LEG.getTangent(clamp(u), t); const w = lerp(4.3, 1.1, ease(u)); return [(c.x + t.y * x * w * 0.62) * size, (c.y - t.x * x * w * 0.62) * size, z * w * size]; };
  const O = [[1, 0], [0.93, 0.5], [0.7, 0.86], [0.2, 1], [-0.45, 0.98], [-0.62, 0.8], [-0.62, 0.62]], S = [...O, ...O.slice().reverse().map(([x, z]) => [x, -z])].filter(([, z], i) => !(i === O.length * 2 - 1 && z === 0)); // 斷面：外圓、內平
  for (let j = 0; j < 4; j++) b.at(0, 0, 0, PI / 4 + j * H, (b) => {
    b.use('panel').line(1.3); grid(b, (u, v) => { const q = (1 - u) * (S.length - 1), i = Math.min(S.length - 2, Math.floor(q)), f = q - i; return at(v * k, lerp(S[i][0], S[i + 1][0], f), lerp(S[i][1], S[i + 1][1], f)); }, S.length - 1, Math.round(44 * k), CREAM);
    b.use('city').line(0); grid(b, (u, v) => at(v * k, -0.4, lerp(-0.64, 0.64, u)), 2, Math.round(40 * k), IRON); for (const s of [-1, 1]) grid(b, (u, v) => at(v * k, s > 0 ? lerp(-0.62, -0.4, u) : lerp(-0.4, -0.62, u), s * 0.63), 1, Math.round(30 * k), dark(IRON, 0.8));
    const n = Math.round(30 * k); for (let i = 1; i < n; i++) { const u = (i / n) * k; b.line(0).tube([at(u, -0.56, -0.62), at(u, -0.56, 0.62)], 0.16 * size, GREY, { seg: 1, tube: 5 }); if (i % 2 && i + 1 < n) b.tube([at(u, -0.52, -0.6), at(((i + 1) / n) * k, -0.52, 0.6)], 0.1 * size, GREY, { seg: 1, tube: 4 }); }
    b.use('glow').tube(Array.from({ length: 24 }, (_, i) => at((0.03 + (i / 23) * 0.95) * k, -0.45, 0)), 0.1 * size, CYAN, { seg: 60, tube: 5 }).use('city');
  });
}
// 錨座：灌漿的基座、鎖緊的鋼靴、往下打進岩盤的錨樁
function anchor(b) {
  b.use('city').line(1.1).box(10.5, 1.5, 9.5, '#cdc3b4', 0, 0.1, 0, { r: 0.35 }).box(8.6, 1.1, 7.8, GREY, 0, 1.5, 0, { r: 0.25 }).box(6.8, 2.7, 6.2, IRON, -0.5, 2.4, 0, { r: 0.4 });
  for (const x of [-3.7, -1.25, 1.25, 3.7]) for (const z of [-3.35, 3.35]) b.line(0.6).cyl(0.42, 0.42, 0.34, STEEL, x, 2.6, z, { seg: 6 }).cyl(0.2, 0.2, 0.75, '#e8ebee', x, 2.6, z, { seg: 8 });
  for (const z of [-3.2, 3.2]) b.line(0.8).box(5.4, 0.9, 0.7, ORANGE, -0.5, 3.4, z, { r: 0.18 }); for (const s of [-1, 1]) b.line(0.7).box(2.6, 2.2, 0.5, PALE, 2.6, 2.4, s * 2.5, { r: 0.12, rz: -0.5 });
  for (const [x, z] of [[4.9, -4.2], [4.9, 4.2], [-4.9, -4.2], [-4.9, 4.2]]) b.line(0.8).cyl(0.62, 0.62, 0.8, ORANGE, x, 1.2, z, { seg: 12 }).tube([[x, 1.6, z], [x * 1.35, -6, z * 1.35]], 0.36, STEEL, { seg: 1, tube: 9 });
}
// 核心：奶油色外殼的大球，正面是青色十字光圈
function heart(b) {
  const R = 4.6; b.use('city').line(1.2); b.add(new THREE.SphereGeometry(R, 40, 26, PI + 0.92, TAU - 1.84, 0.72, PI - 0.72), CREAM, 0, 0, 0, { rx: H }); // 正面（+z）留一個圓口
  b.line(0.8); for (const a of [0.9, 1.5, 2.1]) b.ring(R * sin(a) + 0.06, 0.11, GREY, 0, 0, R * cos(a), { seg: 40, tube: 6 });
  const r = R * sin(0.72), z = R * cos(0.72); b.line(1).ring(r + 0.1, 0.34, IRON, 0, 0, z, { seg: 40, tube: 9 }).line(0).add(new THREE.CircleGeometry(r, 36), '#1d2a38', 0, 0, z - 0.3).use('glow').add(new THREE.RingGeometry(r * 0.72, r * 0.84, 40), '#2f9ad8', 0, 0, z - 0.24);
  for (let i = 0; i < 4; i++) { const a = i * H, S = new THREE.Shape(); S.moveTo(0.16, 0.5); S.lineTo(0.42, r * 0.68); S.lineTo(-0.42, r * 0.68); S.lineTo(-0.16, 0.5); b.add(new THREE.ShapeGeometry(S), '#8ff0ff', 0, 0, z - 0.2, { rz: a }); } b.ball(0.95, '#f4fdff', 0, 0, z - 0.15, { seg: 20, scale: [1, 1, 0.4] }).use('city');
  for (let i = 0; i < 4; i++) { const a = PI / 4 + i * H; b.line(0.6).box(1.15, 1.7, 0.3, PALE, sin(a) * r * 0.62, cos(a) * r * 0.62 - 0.85, z - 0.1, { r: 0.12, rz: -a }); }
}
// 核心側面打開後看得到的線圈
const coils = (b, s) => { b.use('city').line(0.7); for (let i = 0; i < 5; i++) b.ring(3.1 - Math.abs(i - 2) * 0.34, 0.27, i % 2 ? '#d98a34' : '#e8a85a', s * (1.6 + i * 0.56), 0, 0, { ry: H, seg: 30, tube: 8 }); b.line(0).use('glow').cyl(1.5, 1.5, 3, '#a8f4ff', s * 2.6, -1.5, 0, { rz: H, seg: 20 }).ball(1.5, '#d8fcff', s * 4.1, 0, 0, { seg: 16, scale: [0.3, 1, 1] }).use('city'); };

export function makeCore(scene, G, HALO) {
  seed(909); const b = B(); b.out = true; legs(b); for (let j = 0; j < 4; j++) b.at(sin(PI / 4 + j * H) * 28.4, 0.4, cos(PI / 4 + j * H) * 28.4, PI / 4 + j * H - H, (b) => anchor(b));
  // 地面和底座
  b.use('city').line(1).lathe([[36.4, -3], [36.4, 0.15], [36, 0.5], [0, 0.5]], '#cdbb9c', 0, 0, 0, { seg: 64 }).line(0); for (const [r, w, c] of [[33.4, 0.3, ORANGE], [23.6, 0.22, PALE]]) b.ring(r, w, c, 0, 0.42, 0, { rx: H, seg: 72, tube: 4 });
  b.line(1.1).use('panel').lathe([[20.4, 0.5], [20.4, 1.5], [19.8, 1.9], [19.8, 2.3]], GREY, 0, 0, 0, { seg: 56 }).lathe([[19.8, 5.7], [19.8, 7], [18.6, 7.9], [17.6, 9.4], [17.9, 9.8], [17.9, 10.4]], CREAM, 0, 0, 0, { seg: 56 }).use('pane').line(0).lathe([[19.55, 2.3], [19.55, 5.7]], '#8fc8e8', 0, 0, 0, { seg: 56 }).use('city');
  for (let i = 0; i < 28; i++) { const a = ((i + 0.5) / 28) * TAU; b.line(0.6).box(0.55, 3.8, 0.7, IRON, sin(a) * 19.6, 2.1, cos(a) * 19.6, { r: 0.1, ry: a }); } b.line(0).use('glow').ring(18.35, 0.12, CYAN, 0, 8.1, 0, { rx: H, seg: 72, tube: 5 }).use('city');
  // 機櫃和門
  for (let i = 0; i < 9; i++) { const a = 1.9 + i * 0.3; b.at(sin(a) * 21.6, 0.5, cos(a) * 21.6, a, (b) => { b.line(0.8).box(1.9, 2.5, 1.2, i % 3 ? PALE : '#d8dcde', 0, 0, 0, { r: 0.14 }).box(1.5, 0.3, 0.1, ORANGE, 0, 2, 0.6, { r: 0.05 }).line(0).box(1.3, 0.9, 0.06, IRON, 0, 0.8, 0.6); b.use('glow'); for (let k = 0; k < 3; k++) b.box(0.18, 0.12, 0.04, [CYAN, '#8affa0', AMBER][(k + i) % 3], -0.4 + k * 0.4, 1.35, 0.65); b.use('city'); }); }
  for (const a of [0.22, -0.02 + PI, -H]) b.at(sin(a) * 20.3, 0.5, cos(a) * 20.3, a, (b) => { b.line(1).box(4.4, 4.9, 1.6, CREAM, 0, 0, 0, { r: 0.4 }).box(3, 3.7, 1.9, '#7f8894', 0, 0, 0, { r: 0.25 }).line(0.4).box(0.1, 3.4, 2, IRON, 0, 0.1, 0).line(0).use('glow').box(3.4, 0.18, 0.1, CYAN, 0, 4.1, 0.85).use('city'); });
  // 隧道口：列車從這裡進塔
  b.at(sin(-0.494) * 20, 0, cos(-0.494) * 20, -0.494, (b) => b.line(1).box(8.4, 8.4, 3, CREAM, 0, 1.2, 0, { r: 1.2, seg: 3 }).line(0).box(6.4, 6, 3.1, '#18222c', 0, 3.3, 0.06, { r: 0.8, seg: 3 }));
  // 核心平台：木地板、黃欄杆、控制台
  const y1 = DECK[1].y, y2 = DECK[2].y; b.line(0).cyl(17.4, 17.4, 0.1, WOOD, 0, y1 - 0.1, 0, { seg: 56 }); for (let i = -14; i <= 14; i++) { const x = i * 1.18, w = Math.sqrt(17.2 ** 2 - x * x); b.box(0.05, 0.012, w * 2, dark(OAK, 0.8), x, y1, 0); } b.line(0.8).ring(17.4, 0.28, PALE, 0, y1 - 0.12, 0, { rx: H, seg: 60, tube: 6 }); rail(b, Array.from({ length: 41 }, (_, i) => { const a = (i / 40) * TAU; return [sin(a) * 17, y1 + 0.05, cos(a) * 17]; }), 1.1, ORANGE);
  for (const a of [0.62, -0.62]) b.at(sin(a) * 12.6, y1, cos(a) * 12.6 + 0.6, a + PI, (b) => { b.line(0.8).box(3, 1, 1, PALE, 0, 0, 0, { r: 0.12 }).box(2.8, 0.12, 0.9, IRON, 0, 1, 0.05, { r: 0.04, rx: 0.3 }); screen(b, 0, 1.3, -0.25, 2.2, 1.1, 0, '#1d5f78', 2); b.use('city'); }); for (const a of [2.2, 2.7, 3.6, 4.1]) { const x = sin(a) * 14.6, z = cos(a) * 14.6; b.line(0.7).box(1.6, 0.6, 1.6, PALE, x, y1, z, { r: 0.12 }); tree(b, x, y1 + 0.4, z, 1.05, undefined, true); b.use('city'); }
  // 核心的托架：下面兩條弧形腳、外圍深色大環、橘色夾具
  b.at(0, 18.8, 2, 0, (b) => { heart(b); b.line(0).ball(3.3, '#2a3442', -0.9, 0, -0.4, { seg: 24 }); coils(b, 1); for (const s of [-1, 1]) { b.line(1).tube([[s * 6.2, -8.3, 0], [s * 6.4, -4.4, 0], [s * 5.4, -2.2, 0]], 0.7, CREAM, { seg: 10, tube: 10 }).box(4, 0.7, 4.4, GREY, s * 6.2, -8.4, 0, { r: 0.18 }); } b.line(1.1).ring(6.7, 0.62, IRON, 0, 0, 1.1, { seg: 56, tube: 9 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + PI / 8; b.line(1).box(2.5, 1.55, 1.8, ORANGE, cos(a) * 6.75, sin(a) * 6.75 - 0.78, 1.1, { r: 0.3, rz: a + H }).box(1.5, 0.5, 2, PALE, cos(a) * 7.1, sin(a) * 7.1 - 0.25, 1.1, { r: 0.12, rz: a + H }); } b.line(0).use('glow').ring(5.75, 0.15, CYAN, 0, 0, 1.4, { seg: 50, tube: 6 }).use('city');
    for (let i = 0; i < 4; i++) { const a = PI / 4 + i * H; b.line(0.7).tube([[cos(a) * 7.2, sin(a) * 7.2, 0.6], [cos(a) * 9, sin(a) * (sin(a) > 0 ? 8.6 : 11.4), -1]], 0.34, GREY, { seg: 1, tube: 8 }); } });
  for (const [s, c] of [[-1, CYAN], [1, CYAN]]) { pipe(b, bend([[s * 3.2, y1, -4.5], [s * 3.2, 15.5, -4.5], [s * 2, 18.6, -2]], 1), 0.34, c, 'flow', 26); b.use('city'); flange(b, s * 3.2, y1 + 0.2, -4.5, 0.4); }
  // 外罩的滑軌
  for (const z of [-0.6, 4.6]) b.line(0.7).box(8.4, 0.3, 0.42, STEEL, 10.6, y1, z, { r: 0.06 }).box(0.5, 0.75, 0.8, ORANGE, 14.7, y1, z, { r: 0.1 });
  // 花園平台：中間讓光束穿過去
  b.line(1).lathe([[2.6, y2 - 1.6], [6, y2 - 2.1], [10.6, y2 - 1.1], [11.4, y2 - 0.5], [11.4, y2], [2.6, y2]], CREAM, 0, 0, 0, { seg: 48 }).line(0).lathe([[11, y2 + 0.02], [2.7, y2 + 0.02]], WOOD, 0, 0, 0, { seg: 48 }); rail(b, Array.from({ length: 31 }, (_, i) => { const a = (i / 30) * TAU; return [sin(a) * 11, y2, cos(a) * 11]; }), 1.1, ORANGE); b.line(0.8).ring(2.6, 0.24, PALE, 0, y2 + 0.1, 0, { rx: H, seg: 32, tube: 7 }).use('dome').line(0).cyl(2.4, 2.4, 3.4, '#a8ecff', 0, y2, 0, { seg: 28, open: true }).use('city').line(0.6).ring(2.4, 0.1, PALE, 0, y2 + 3.4, 0, { rx: H, seg: 32, tube: 6 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.5, x = sin(a) * 8.9, z = cos(a) * 8.9; b.use('city').line(0.7).box(2.3, 0.6, 1.4, PALE, x, y2, z, { r: 0.15, ry: a }).line(0).box(2, 0.05, 1.1, '#5c3b22', x, y2 + 0.57, z, { ry: a }); for (let k = -1; k <= 1; k++) plant(b, x + cos(a) * k * 0.7, y2 + 0.55, z - sin(a) * k * 0.7, 0.75, 12); if (i % 2) palm(b, x, y2 + 0.5, z, 1.3); else tree(b, x, y2 + 0.5, z, 1.1, undefined, true); } b.use('city');
  for (const j of [0, 1, 2, 3]) { const a = PI / 4 + j * H; b.line(0.8).tube([[sin(a) * 10.6, y2 - 1, cos(a) * 10.6], [sin(a) * 13.6, y2 - 2.4, cos(a) * 13.6]], 0.5, GREY, { seg: 1, tube: 8 }); }
  // 側面陽台
  b.at(sin(1.2) * 9.2, 38, cos(1.2) * 9.2, 1.2, (b) => { b.line(1).box(5, 0.5, 3.4, CREAM, 0, -0.5, 1.2, { r: 0.15 }).line(0).box(4.7, 0.04, 3.1, WOOD, 0, 0, 1.2); rail(b, [[-2.4, 0, 0], [-2.4, 0, 2.8], [0, 0, 2.8], [2.4, 0, 2.8], [2.4, 0, 0]], 1.05); });
  // 光束
  b.line(0).use('glow').cyl(0.2, 0.2, 9, '#d8f8ff', 0, 23.4, 0, { seg: 10 }).cyl(1.05, 0.2, 14, '#c8f4ff', 0, 32.4, 0, { seg: 14 }).cyl(1.05, 1.05, 78, '#c8f4ff', 0, 46.4, 0, { seg: 14 }).cyl(0.45, 0.45, 300, '#a8ecff', 0, 122, 0, { seg: 8 }).use('city'); for (const [y, r] of [[74, 9.6], [101, 6.6]]) b.line(0.9).ring(r, 0.42, GREY, 0, y, 0, { rx: H, seg: 60, tube: 8 }).line(0).use('glow').ring(r + 0.3, 0.15, CYAN, 0, y - 0.35, 0, { rx: H, seg: 60, tube: 5 }).use('city');
  // 地面上的圓頂小屋
  for (const [x, z, r] of [[24, 20, 3.8], [29.5, 11.5, 2.9]]) b.line(1.1).use('pane').cyl(r, r, 2.6, '#8fc8e8', x, 0.5, z, { seg: 26 }).use('panel').lathe([[r + 0.45, 3.0], [r + 0.45, 3.7], [r * 0.72, 4.8], [0, 5.1]], CREAM, x, 0, z, { seg: 26 }).use('city').line(0).cyl(r * 0.5, r * 0.5, 0.3, '#2456a6', x, 4.8, z, { seg: 20 });
  G.add(b.build({ cell: 26 }));

  // 可拉出的核心外罩：沿著滑軌往外滑
  const c = B(); c.use('city').line(1.2).add(new THREE.SphereGeometry(5.0, 22, 24, -1.02, 2.04, 0.66, PI - 1.32), CREAM, 0, 0, 0, { ry: PI }).line(0).add(new THREE.SphereGeometry(4.86, 22, 24, -1.02, 2.04, 0.66, PI - 1.32).scale(1, 1, -1), '#c9bfb2', 0, 0, 0, { ry: PI }); c.line(0.9).ring(2.5, 0.16, GREY, 4.36, 0, 0, { ry: H, seg: 36, tube: 6 }).ring(1.3, 0.12, GREY, 4.84, 0, 0, { ry: H, seg: 30, tube: 6 }); for (const s of [-1, 1]) c.line(0.9).box(0.4, 0.5, 2.1, ORANGE, 4.9, s * 1.5 - 0.25, 0, { r: 0.16 }).tube([[4.5, s * 1.5, -0.8], [5.7, s * 1.5, -0.8], [5.7, s * 1.5, 0.8], [4.5, s * 1.5, 0.8]], 0.14, ORANGE, { seg: 12, tube: 7 }); for (const z of [-2.6, 2.6]) c.line(0.8).box(3.6, 0.6, 0.6, GREY, 2.2, -7.9, z, { r: 0.1 }).box(0.5, 4.2, 0.5, GREY, 2.2, -7.6, z, { r: 0.1 }).cyl(0.3, 0.3, 0.7, IRON, 1, -8.05, z - 0.35 + 0.35, { rx: H, seg: 12 }).cyl(0.3, 0.3, 0.7, IRON, 3.4, -8.05, z, { rx: H, seg: 12 });
  const cover = c.build({ live: true }), at = V(0, 18.8, 2); cover.userData.live = true; cover.position.copy(at); G.add(cover);
  const beam = new THREE.Mesh(new THREE.LatheGeometry([[1.2, 0], [1.3, 8], [2, 13], [3.2, 24], [3.2, 400]].map(([r, y]) => new THREE.Vector2(r, y)), 20), HALO('#38b8ff', 0.5)); beam.position.y = 24; const orb = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 16), HALO('#4fc0ff', 0.5)); orb.position.set(0, 18.8, 5); for (const m of [beam, orb]) { m.renderOrder = 8; m.raycast = () => {}; G.add(m); }
  const st = { k: 0, goal: 0 }; return { st, update(t, dt) { st.k += clamp(st.goal - st.k, -dt * 0.35, dt * 0.35); cover.position.x = at.x + ease(st.k) * 6.6; orb.scale.setScalar(1 + Math.sin(t * 1.7) * 0.03); } };
}
void AIR; void BLUE; void rnd;
