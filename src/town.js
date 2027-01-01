// 屋頂街區和上層環的人群：白天一群一群在一起，黃昏提著燈走上來，等花瓣合起來
import { B, TAU, PI, AIR, V, clamp, ease, lerp } from './kit.js';
import { MID, TOP, GAP, YAW, toWorld, inTower, TOWERS, TBASE, PLINTH, TF } from './plan.js';
import { makeCrowd } from './mini.js';
import { grid } from './ring.js';

const { sin, cos, abs } = Math, ROOF = MID.y + MID.h + 0.02, HIGH = TOP.y + TOP.h + 0.02;
// 一群人自己的座標：x 沿著環、z 往外
const near = (phi, r, x, z, y, yaw) => { const s = sin(phi), c = cos(phi), a = s * (r + z) + c * x, b = c * (r + z) - s * x, w = toWorld(a, y, b); return { x: w[0], y: w[1], z: w[2], yaw: yaw + phi + YAW }; };
const STEP = (TAU - GAP.half * 2) / 14; export const DOORS = [2, 5, 7, 9, 12].map((i) => GAP.a + GAP.half + i * STEP), DOOR_R = TOP.R - 2.6, DUSKSPOT = GAP.a + GAP.half + 10.5 * STEP + 0.054; // 上層環的五個樓梯口，開在兩段花圃中間
// 樓梯口：一顆剖開的種莢，裡面亮著燈
function hatches() { const b = B(); for (const p of DOORS) { const [x, y, z] = toWorld(sin(p) * DOOR_R, HIGH, cos(p) * DOOR_R); b.at(x, y, z, p + YAW, (b) => { b.use('tshell').line(0.8); grid(b, (u, v) => { const a = lerp(0.62, TAU - 0.62, u), k = Math.sqrt(1 - (v * 0.98) ** 2) ** 0.8; return [sin(a) * 1.5 * k, v * 3.1, cos(a) * 1.35 * k - 0.1]; }, 18, 8, (x, y) => (y > 2.5 ? '#8fb85a' : '#f3ead6')); b.use('toon').line(0).cyl(1.34, 1.34, 0.03, '#ffcf7a', 0, 0.01, -0.1, { seg: 18 }); b.line(0).leaves(7, 0.8, 0.42, ['#6cb23c', '#86c548', '#4f9a34'], 0, 2.9, -0.2, [1, 0.45, 1]); }); } return b.build({ cast: false }); }

export function makeTown(scene) {
  const day = [], add = (o) => (day.push(o), o);
  // 手牽手轉圈的孩子
  for (let i = 0; i < 7; i++) add({ v: i, s: i % 3 ? 0.78 : 0.95, go(t, o) { const a = (i / 7) * TAU + t * 0.42; Object.assign(o, near(TAU / 12, 45.6, sin(a) * 2, cos(a) * 2, ROOF, a - PI / 2)); o.walk = 0.75; o.wave = -0.5; } });
  // 聽故事：說的人站著比手勢，聽的人坐成一圈
  add({ v: 3, s: 1.18, go(t, o) { Object.assign(o, near(0, 43.4, 0, -2.4, ROOF, 0.25 * sin(t * 0.5))); o.wave = sin(t * 0.7) > 0 ? 0.8 : -0.7; } });
  for (let i = 0; i < 7; i++) add({ v: i * 5 + 1, s: i % 2 ? 0.75 : 0.98, go(t, o) { const a = (i / 6 - 0.5) * 2.3; Object.assign(o, near(0, 43.4, sin(a) * 2.7, -2.4 + cos(a) * 2.7, ROOF - 0.5 * o.s, a + PI + 0.06 * sin(t + i))); o.sit = 1; o.wave = i === 2 && sin(t * 0.31) > 0.8 ? 1 : 0; } });
  // 一起慢慢伸展：手一起抬起來、一起放下
  for (let i = 0; i < 8; i++) add({ v: i * 3 + 2, s: 1.05, go(t, o) { Object.assign(o, near(-TAU / 6, 45, ((i % 4) - 1.5) * 1.7 + (i > 3 ? 0.8 : 0), i > 3 ? 1.8 : 0, ROOF, 0)); o.wave = -(0.5 + 0.5 * sin(t * 0.55 - (i % 4) * 0.12)); } });
  // 圍著挑菜，兩個人在旁邊抱在一起
  for (let i = 0; i < 6; i++) add({ v: i * 2 + 4, s: 1.05, go(t, o) { if (i > 3) { Object.assign(o, near(TAU / 4, 45, -2.6 + (i - 4) * 0.95, 3.4, ROOF, i > 4 ? -PI / 2 : PI / 2)); o.wave = -1; return; } const a = (i / 4) * TAU + 0.6; Object.assign(o, near(TAU / 4, 45, sin(a) * 1.5, cos(a) * 1.5, ROOF, a + PI)); o.wave = -0.35 - 0.25 * sin(t * 1.3 + i * 2); } });
  // 沿著欄杆追來追去
  for (let i = 0; i < 4; i++) add({ v: i + 7, s: 0.74, go(t, o) { const q = (t * 0.075 - i * 0.035) % 2, k = q < 1 ? q : 2 - q, dir = q < 1 ? 1 : -1, phi = lerp(0.12, 0.86, k); Object.assign(o, near(phi, MID.R + 5.6, 0, 0, ROOF, (dir * PI) / 2)); o.walk = 1; o.wave = i === 0 ? 0.9 : 0; } });

  // 黃昏提燈的人：從樓梯口上來，沿著環走到自己的位子，面向中間
  const dusk = [], n = 54, open = TAU - GAP.half * 2 - 0.3; for (let i = 0; i < n; i++) { const phi = GAP.a + GAP.half + 0.15 + ((i + 0.5) / n) * open + 0.03 * sin(i * 7), r = TOP.R + 0.9 + (i % 3) * 1.1, door = DOORS.reduce((a, b) => (abs(Math.atan2(sin(b - phi), cos(b - phi))) < abs(Math.atan2(sin(a - phi), cos(a - phi))) ? b : a)); dusk.push({ v: i * 5 + (i >> 2), s: i % 5 === 2 ? 0.76 : 1.05, phi, r, door, late: ((i * 7) % 9) * 0.9 }); }
  // 看花合起來的地方：幾家人站在一起，大人牽著小孩
  [[-0.2, 0.6, 1.05], [-0.177, 0.9, 0.76], [-0.155, 0.6, 1.05], [-0.1, 1.5, 1.05], [-0.08, 1.7, 1.02], [0.082, 0.5, 1.05], [0.102, 0.8, 0.72], [0.12, 0.9, 0.8], [0.142, 0.5, 1.05], [0.185, 1.4, 1.05], [0.206, 1.2, 1.05]].forEach(([a, z, s], i) => { const phi = DUSKSPOT + a; dusk.push({ v: i * 7 + 3, s, phi, r: TOP.R + z, door: DOORS[a < 0 ? 3 : 4], late: (i % 4) * 0.7 }); });
  const H = hatches(); scene.add(H); H.traverse((o) => { o.raycast = () => {}; });
  // 共用的窗，對面那一家：坐著吃飯，你走近就一個一個抬頭揮手。at 是塔裡的座標
  const pane = (x, z) => toWorld(...(([a, b]) => [a, TBASE + PLINTH + 4 * TF, b])(inTower(TOWERS[0], x, z))), twin = [[0, -1.3, 0, 0.82, 1], [-0.82, -0.62, 1.15, 0.78, 3], [0.82, -0.66, -1.15, 0.6, 5]].map(([x, z, ry, s, v], i) => { const p = pane(-2.1 + x, z), q = pane(-2.1 + x, z + 1), yaw = Math.atan2(q[0] - p[0], q[2] - p[2]) + ry; return { x: p[0], y: p[1] + 0.42 - 0.52 * s, z: p[2], yaw, home: yaw, sit: 1, s, v, i, wave: 0 }; }), W = makeCrowd(scene, twin, 46, 'tide'), wc = V(...pane(-2.1, 0.4)); let met = 0;
  const A = makeCrowd(scene, day, 170), C = makeCrowd(scene, dusk, 330), c0 = V(...toWorld(0, ROOF, 0)), c1 = V(...toWorld(0, HIGH, 0)), at = V();
  const T = { t: 0, day, dusk, twin, rise: 0, // rise：大家把燈舉高
    update(cam, t, dt) {
      const k = AIR.night.value, up = k > 0.14; T.t = up ? T.t + dt : Math.max(0, T.t - dt * 4); const lit = ease((k - 0.2) / 0.3);
      A.on = cam.distanceTo(c0) < 230; if (A.on || day[0].show !== 0) { const vis = 1 - ease((k - 0.5) / 0.2); for (const o of day) { o.go(t, o); o.lamp = 0; o.show = vis; } let m = 1e9; for (const o of day) { const d = (o.x - cam.x) ** 2 + (o.y - cam.y) ** 2 + (o.z - cam.z) ** 2; if (d < m) { m = d; at.set(o.x, o.y, o.z); } } A.update(cam, vis > 0 ? at : at.set(1e5, 0, 0), dt); }
      if (T.t > 0 || C.on) { let m = 1e9; for (const o of dusk) { const go = Math.atan2(sin(o.phi - o.door), cos(o.phi - o.door)), L = abs(go) * TOP.R + 3, d = (T.t - o.late) * 1.9, u = clamp((d - 3) / (L - 3)), here = d >= L; const r = d < 3 ? lerp(DOOR_R - 0.2, TOP.R + 0.4, clamp(d / 3)) : lerp(TOP.R + 0.4, o.r, ease(clamp((d - L + 4) / 4))), w = toWorld(sin(o.door + go * u) * r, HIGH, cos(o.door + go * u) * r); o.x = w[0]; o.y = w[1]; o.z = w[2]; const phi = o.door + go * u; o.yaw = YAW + phi + (d < 3 ? 0 : here ? PI + 0.14 * sin(t * 0.4 + o.v) : go > 0 ? PI / 2 : -PI / 2); o.walk = here ? 0 : 0.8; o.show = d > 0 ? 1 : 0; o.lamp = lit; o.wave = here && T.rise > 0.05 && o.v % 4 !== 1 ? -T.rise * (0.9 + 0.1 * sin(t * 1.4 + o.v)) : 0; const q = (o.x - cam.x) ** 2 + (o.y - cam.y) ** 2 + (o.z - cam.z) ** 2; if (q < m) { m = q; at.set(o.x, o.y, o.z); } } C.update(cam, T.t > 0 ? at : at.set(1e5, 0, 0), dt); }
      const d = cam.distanceTo(wc); if (d < 5.2) met += dt; else if (d > 9) met = 0; for (const o of twin) { const k = met - o.i * 0.5; if (k > 0.4 && k - dt <= 0.4) o.hey = 3.2; o.yaw = o.home + 0.1 * sin(t * 0.5 + o.i * 2); o.wave = o.hey > 0 ? 0 : -0.3 - 0.14 * sin(t * 1.5 + o.i * 2.1); } W.update(cam, wc, dt);
      void c1; } };
  return T;
}
