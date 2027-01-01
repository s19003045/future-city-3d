// 城環裡面：五層樓，每層有房間（靠外側的窗）和一圈走道（靠內側，看得到能量光束）
// 每一格自己的座標：x 沿著環，z 往外，y=0 是那一層的地板；後牆在 z=-4.5，窗在 z=4.5，走道在 z=-14.4 到 -4.5
import * as THREE from 'three';
import { B, PI, TAU, clamp, lerp, mixc, rnd, seed, dark, pick } from './kit.js';
import { BAY, BAYS, FLOOR, FH, MID, ROOM, SOLID, DOOR, door, wide } from './plan.js';
import { Field, place } from './skin.js';
import * as P from './props.js';
import { leafy } from './props.js';
import { dropCar } from './vine.js';
import * as N from './nest.js';
import { grid } from './ring.js';
import { limb } from './grown.js';

const { CREAM, PALE, GREY, IRON, ORANGE, WOOD, OAK, STEEL, CYAN, BLUE } = P, H = PI / 2, { sin, cos } = Math, Y4 = FLOOR[4], up = (i) => FLOOR[i] - Y4;
const FLR = ['#d6ac78', '#d9d2c2', '#b89a72', '#b3b4a8', '#d2c09c'];
// 每層牆的顏色：下面是木頭，往上慢慢長滿苔
const TONE = [['#ecd3a6', '#a8c472'], ['#e2dcc6', '#9cc8a8'], ['#d6c694', '#86ad5c'], ['#d3d6c8', '#86b6b4'], ['#e8d4a8', '#aac878']];
const HOLE = [-3.2, 1.9, 2.3]; // 樓梯井：中心 x、z，半徑
const arc = (b, r0, r1, y, c, down) => b.add(new THREE.LatheGeometry((down ? [[r0, y], [r1, y]] : [[r1, y], [r0, y]]).map(([r, h]) => new THREE.Vector2(r, h)), 6, -BAY / 2, BAY), c, 0, 0, -ROOM.r);
const edge = (z) => 0.1989 * (ROOM.r + z);
// 有樓梯井的樓板：上面是地板，下面是樓下的天花板
function holed(b, y, c) {
  const S = new THREE.Shape(), n = 6, p = (r, k) => { const a = lerp(-BAY / 2, BAY / 2, k / n); return [sin(a) * r, cos(a) * r - ROOM.r]; };
  for (let k = 0; k <= n; k++) S[k ? 'lineTo' : 'moveTo'](...p(48.5, k)); for (let k = n; k >= 0; k--) S.lineTo(...p(57.4, k)); S.closePath();
  const H1 = new THREE.Path(); H1.absarc(HOLE[0], HOLE[1], HOLE[2], 0, TAU, true); S.holes.push(H1);
  b.add(new THREE.ExtrudeGeometry(S, { depth: 0.28, bevelEnabled: false, curveSegments: 15 }), (x, h) => (h > y - 0.1 ? c : '#f6ead0'), 0, y, 0, { rx: H });
}

// ---- 每一格的骨架：樓板、天花板、牆、燈、欄杆。像走在一顆剖開的種子裡：牆往上收，葉脈從牆爬到天花板 ----
function frame(core) {
  seed(500); const b = B().use('room'), TOPH = FH - 0.3;
  for (let i = 0; i < 5; i++) {
    const y = up(i), [d0, d1] = core ? DOOR.core : door(''), W = edge(-4.5) - 0.1, hole = core && i < 4, [lo, hi] = TONE[i], xm = (d0 + d1) / 2, hw = (d1 - d0) / 2;
    const skin = (x, h, z) => mixc(lo, hi, clamp((h - y) / TOPH - 0.12 + 0.16 * sin(x * 1.3 + z * 1.7 + i) + 0.07 * sin(x * 4.1 - z * 3.3)) ** 1.25);
    b.line(0); arc(b, 38.3, 48.5, y, i === 2 ? '#c9b48c' : '#dccfb8'); arc(b, 38.3, hole ? 48.5 : 57.4, y - 0.3, '#f6ead0', true); if (hole) holed(b, y, FLR[i]); else arc(b, 48.5, 57.4, y, FLR[i]);
    if (!i) arc(b, 38.3, 57.4, y + FH - 0.02, '#f6ead0', true);
    // 後牆：中間是樹根彎成的門
    const wave = (x, h) => 0.06 * sin(x * 1.7 + i) * sin(h * 1.4) + 0.05 * sin(h * 2.6 + x), face = (x0, x1, h0, s) => grid(b, (u, v) => { const x = s > 0 ? lerp(x0, x1, u) : lerp(x1, x0, u), q = h0(x), h = lerp(q, TOPH, v); return [x, y + h, -4.5 + s * (0.1 + 0.34 * clamp(h / TOPH - 0.62) ** 2 * 4) + s * wave(x, h)]; }, Math.round((x1 - x0) * 0.9) + 1, 5, skin);
    const top = (x) => 1.9 + 1.05 * Math.sqrt(Math.max(0, 1 - ((x - xm) / hw) ** 2)); b.line(0.5); for (const s of [1, -1]) { face(-W, d0, () => 0, s); face(d1, W, () => 0, s); face(d0, d1, top, s); }
    N.arch(b, xm, y, -4.5, d1 - d0, 2.95); b.line(0); if (d1 - d0 > 2) b.box(d1 - d0, 0.02, 0.5, FLR[i], xm, y, -4.5);
    // 兩格之間的牆：往上收成拱，三根葉脈。前緣一直接到外殼
    const out = (h) => MID.R + wide(MID, FLOOR[i] + h) - ROOM.r - 0.25;
    for (const s of [-1, 1]) {
      const at = (q, h) => { const z = lerp(-4.5, out(h), s > 0 ? q : 1 - q), k = h / TOPH; return [s * (edge(z) - 0.07 - 0.1 * (1 - k) ** 3 - 1.0 * clamp((k - 0.55) / 0.45) ** 2.2 - 0.05 * sin(z * 1.9 + h * 2)), y + h, z]; };
      b.line(0.4); grid(b, (u, v) => at(u, v * TOPH), 9, 7, skin);
      for (const q of [0.14, 0.5, 0.86]) { const P = [0, 0.3, 0.55, 0.78, 0.96].map((v) => at(q + 0.05 * sin(v * 4 + i), v * TOPH)); for (const e of P) e[0] -= s * 0.07; P[0][0] -= s * 0.1; P.push([P[4][0] - s * 1.5, y + TOPH - 0.02, P[4][2] + (q - 0.5) * 0.4], [P[4][0] - s * 2.3, y + TOPH + 0.16, P[4][2] + (q - 0.5) * 0.7]); /* 末端鑽進天花板 */ limb(b.line(0.4), P, 0.17, 0.008, i % 2 ? '#a9905c' : '#b98a55', { seg: 16, tube: 6 }); const e = P[5]; for (let k = 0; k < 4; k++) leafy(b.use('green').line(0), e[0] + s * 0.2 * k, e[1] - 0.05, e[2], k * 1.7 + q * 9, -0.5, 0.42, 0.13, ['#86c548', '#6aae3c', '#a4d860'][k % 3], 0.6); b.use('room'); }
      b.use('glow').line(0); for (let k = 0; k < 7; k++) { const [x, h, z] = at(rnd(0.06, 0.94), rnd(1.5, 3.1)); b.ball(rnd(0.025, 0.05), ['#d9ffa6', '#b8ffd0', '#ffe7a0'][(k + i) % 3], x - s * 0.03, h, z, { seg: 5 }); } b.use('room');
    }
    // 天花板：一根主脈、兩側的細脈，脈梢掛著發光的果子
    b.line(0.4); limb(b, [[0, y + TOPH + 0.02, -4.4], [0.4, y + TOPH - 0.04, -1], [-0.2, y + TOPH, 2], [0.1, y + TOPH + 0.02, 4.3]], 0.16, 0.06, '#b98a55', { seg: 8, tube: 5 });
    for (const s of [-1, 1]) for (const z of [-2.6, 0.9]) limb(b.line(0), [[0, y + TOPH, z], [s * 2.6, y + TOPH - 0.03, z + 0.7], [s * 5.6, y + TOPH + 0.02, z + 1.7]], 0.09, 0.03, '#a9905c', { seg: 6, tube: 4 });
    for (const [x, z] of core ? [[6.4, 0.6], [-7.6, -1.4]] : [[-5.6, 0.6], [0, -1.6], [5.6, 0.6]]) N.berry(b, x, y + TOPH, z, 3); for (const x of [-5, 5]) N.berry(b, x, y + TOPH, -9.4, 3);
    // 走道：大樹枝從牆邊彎過頭頂，欄杆是兩股纏在一起的藤
    b.use('room'); limb(b.line(0.6), [[-9.3, y, -4.9], [-9.0, y + 2.3, -5.2], [-8.5, y + 3.7, -7.2], [-7.9, y + TOPH - 0.1, -10.5], [-7.5, y + 3.5, -13.4]], 0.3, 0.08, '#b98a55', { seg: 14, tube: 6 }); for (let k = 0; k < 5; k++) P.leafy(b.line(0).use('green'), -7.6 + 0.1 * k, y + 3.6 - k * 0.1, -12.6 - k * 0.2, k * 1.4, -0.4, 0.8, 0.2, P.LEAF[k % 4], 0.6); b.use('room');
    { const n = 8, rr = 38.95, Q = Array.from({ length: n + 1 }, (_, k) => { const a = lerp(-BAY / 2, BAY / 2, k / n); return [sin(a) * rr, y, cos(a) * rr - ROOM.r]; });
      b.line(0.5).tube(Q.map(([x, h, z], k) => [x, h + 1.04 + 0.03 * sin(k * 2.2), z]), 0.085, '#c49a62', { seg: 18, tube: 6 }).line(0).tube(Q.map(([x, h, z], k) => [x, h + 0.72 + (k % 2 ? 0.14 : -0.12), z + 0.05]), 0.035, '#86a850', { seg: 24, tube: 4 }).tube(Q.map(([x, h, z], k) => [x, h + 0.42 + (k % 2 ? -0.14 : 0.12), z + 0.05]), 0.035, '#9cb860', { seg: 24, tube: 4 });
      for (let k = 0; k < n; k++) { const [x, h, z] = Q[k]; limb(b.line(0.3), [[x, h - 0.02, z], [x + 0.06, h + 0.5, z + 0.03], [x, h + 1.02, z]], 0.1, 0.05, '#b98a55', { seg: 4, tube: 5 }); } }
    // 窗邊的花圃：樓板和外殼之間種滿東西，人走到這裡就停下來
    const far = MID.R + wide(MID, FLOOR[i] + 0.1) - 0.2; if (far > 58.5) {
      b.line(0); arc(b, 57.3, far, y + 0.05, '#7c9a50'); arc(b, 57.3, far, y - 0.3, '#f6ead0', true); b.line(0.6).tube(Array.from({ length: 9 }, (_, k) => { const a = lerp(-BAY / 2, BAY / 2, k / 8), r = 57.45 + 0.07 * sin(k * 2.4); return [sin(a) * r, y + 0.1, cos(a) * r - ROOM.r]; }), 0.16, '#b98a55', { seg: 18, tube: 6 });
      for (let k = 0; k < 13; k++) { const a = ((k + 0.5) / 13 - 0.5) * BAY * 0.94, r = rnd(58.1, far - 0.9); P.plant(b, sin(a) * r, y, cos(a) * r - ROOM.r, rnd(0.5, 0.95), 7, k % 4 === i % 4 ? ['#f0b0d0', '#ffd86a', '#fff4e0', '#c9a0e8'] : undefined); } }
    b.line(0); arc(b, 42.7, 44.1, y + 0.012, '#b4bd86');
    for (const x of [-5.4, 5.4]) {
      if (i === 2) { N.turf(b, x, y, -12.6, 3.8, 1.2, '#7fa058'); for (let k = -2; k <= 2; k++) P.plant(b, x + k * 0.6, y + 0.02, -12.6, 0.9, 10); }
      else { b.line(0.7); N.slab(b, x, y + 0.56, -12.5, 2.5, 0.72, '#d8b07a', 0.13); for (const s of [-1, 1]) limb(b, [[x + s * 0.8, y + 0.5, -12.5], [x + s * 0.86, y + 0.2, -12.44], [x + s * 1.15, y - 0.02, -12.2]], 0.16, 0.06, '#b98a55', { seg: 5, tube: 5 }); P.pot(b, x + (x > 0 ? 2 : -2), y, -12.4, 0.9, 13); }
    }
    // 這是幾樓：葉子上第幾顆亮著
    { const x = core ? 5.8 : -3.4; b.line(0.5).ball(0.5, '#4f7f46', x, y + 2.25, -4.74, { seg: 12, scale: [1.7, 0.72, 0.1] }).line(0).use('glow'); for (let k = 0; k < 5; k++) b.ball(k === i ? 0.1 : 0.05, k === i ? '#ffd27a' : '#8ff0d8', x - 0.5 + k * 0.25, y + 2.25, -4.8, { seg: 7, scale: [1, 1, 0.4] }); b.use('room'); }
  }
  // 從屋頂一路往下的水：兩股藤抱著
  if (!core) { P.pipe(b, P.bend([[8.5, 0.3, -3.9], [8.5, up(0) + 3.6, -3.9]], 0.2), 0.22, CYAN, 'flow', 50); b.use('room').line(0.4); for (const k of [0, PI]) limb(b, Array.from({ length: 21 }, (_, j) => { const a = k + j * 1.05, h = (j / 20) * (up(0) + 4.1); return [8.5 + sin(a) * 0.3, h, -3.9 + cos(a) * 0.3]; }), 0.13, 0.08, k ? '#8f9f5c' : '#b98a55', { seg: 70, tube: 5 }); }
  return b;
}

// ---- 房間 ----
const KIND = {
  // 電梯井是一管包著莖的玻璃；樓梯是繞著樹幹長上去的葉子
  core(b) {
    N.stalk(b, 2.9, 0, -2.75, FH); N.arch(b, 2.9, 0, -4.66, 1.9, 2.7, '#d8b07a', 0.13); b.line(0.4); for (const s of [-1, 1]) b.box(0.84, 2.4, 0.06, '#8fb87a', 2.9 + s * 0.44, 0, -4.68, { r: 0.03 }); b.use('glow').line(0).box(0.05, 2.1, 0.03, '#c8fff0', 2.9, 0.15, -4.73).use('room');
    const [cx, cz, R] = HOLE; N.spiral(b, cx, 0, cz, FH, { R: R - 0.16, a0: PI + 0.35 });
    // 樓梯口的圍欄：只留上下的那一邊
    for (const [q0, q1] of [[-1.9, -0.05], [0.05, 2.4]]) { const P0 = Array.from({ length: 7 }, (_, i) => { const a = lerp(q0, q1, i / 6) + (q0 > 0 ? 0.25 : -0.25); return [cx + sin(a) * (R + 0.14), 0, Math.min(4.2, cz + cos(a) * (R + 0.14))]; }); b.line(0.4).tube(P0.map(([x, , z], i) => [x, 1.0 + 0.04 * sin(i * 2), z]), 0.07, '#c49a62', { seg: 14, tube: 5 }); for (const [x, , z] of P0) b.cyl(0.035, 0.05, 1.0, '#a9784a', x, 0, z, { seg: 5 }); }
    // 交換架：用不到的放上來，需要的拿走
    N.couch(b, 6.9, 0, 2.7, 2.5, PI, '#8fb0a8'); N.turf(b, 6.9, 0, 0.9, 3.4, 2.4); N.boughs(b, 7.2, 0, -4.0, 2.3, 2.6, 4, 'box'); N.stump(b, 8.8, 0, 0.6, 0.55, 0.56, 4); b.line(0.4).cyl(0.13, 0.1, 0.2, '#d9764a', 8.7, 0.57, 0.5, { seg: 10 }).cyl(0.11, 0.09, 0.17, '#8fc8e8', 9.0, 0.57, 0.8, { seg: 10 });
    N.moss(b, -8.9, -5.6, 1.1, 3.0, -4.26, { tone: 1 }); P.pot(b, -8.6, 0, -2.9, 1.1, 15); P.pot(b, 4.9, 0, 3.4, 0.9, 13);
    return [[1.3, 4.5, -4.5, -1.2], [cx - R, cx + R, cz - R, 4.5], [5.5, 8.3, 2.1, 3.4], [5.9, 8.5, -4.4, -3.6], [8.2, 9.4, 0, 1.2]];
  },
  // 餐廳：樹樁桌、蘑菇凳，中間一棵結著燈的樹
  lounge(b) {
    const S = [[-1.3, 1.3, 0.4, 3.0]]; b.line(0.6).lathe([[1.35, 0], [1.2, 0.34], [0.8, 0.5], [0, 0.56]], '#7fa058', 0, 0, 1.7, { seg: 20 }); P.tree(b, 0, 0.4, 1.7, 1.5); for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; limb(b.line(0.4), [[sin(a) * 0.2, 0.7, 1.7 + cos(a) * 0.2], [sin(a) * 0.7, 0.5, 1.7 + cos(a) * 0.7], [sin(a) * 1.5, 0, 1.7 + cos(a) * 1.3]], 0.13, 0.04, '#8a5c3a', { seg: 5, tube: 5 }); N.berry(b, sin(a + 0.5) * 1.35, 3.5, 1.7 + cos(a + 0.5) * 1.25, 1); }
    for (const [x, z, c] of [[-7.6, 1.8, '#e8a878'], [-4.0, 2.6, '#8fc0b0'], [3.9, 2.4, '#e8a0b0'], [-6.2, -2.2, '#e8c070']]) { N.stump(b, x, 0, z, 0.95, 0.92, 6); P.meal(b, x, 0.92, z); for (const a of [0.5, 2.1, 3.7, 5.3]) N.cap(b, x + sin(a) * 1.32, 0, z + cos(a) * 1.32, c, 1.05); S.push([x - 0.95, x + 0.95, z - 0.95, z + 0.95]); }
    N.turf(b, 7.0, 0, 0.8, 4.4, 3.4, '#b8895e'); N.couch(b, 7.2, 0, 2.9, 3, PI); N.couch(b, 9.15, 0, 0.5, 2.2, -H, '#8fb0a8'); N.stump(b, 7.0, 0, 0.9, 0.7, 0.5, 5); S.push([5.7, 8.7, 2.3, 3.5], [8.5, 9.9, -0.6, 1.8], [6.3, 7.7, 0.2, 1.6]);
    N.boughs(b, 4.6, 0, -4.0, 2.3, 2.7, 4, 'book'); N.boughs(b, -4.4, 0, -4.0, 1.9, 2.7, 4, 'book'); N.boughs(b, -7.4, 0, -4.0, 2.3, 2.7, 4, 'jar'); S.push([3.2, 6, -4.4, -3.7], [-8.9, -3.1, -4.4, -3.7]); N.moss(b, 6.3, 7.9, 1.0, 3.1, -4.26, { tone: 2, dots: 10 });
    for (const x of [-9.7, 9.9]) P.pot(b, x, 0, 3.4, 1.0, 16); for (const x of [-2.5, 2.1]) P.pot(b, x, 0, 3.9, 0.7, 12); N.herbs(b, -6.6, -2.4, 3.3, 4.1, 8); N.herbs(b, 2.4, 6.4, 3.3, 4.1, 8); return S;
  },
  // 廚房：泥爐、雨水盆、一塊木頭的長桌
  kitchen(b) {
    N.ledge(b, -6.7, 0, -3.85, 4.2); N.ledge(b, 3.7, 0, -3.85, 3.2); N.moss(b, -8.6, -4.7, 1.25, 3.0, -4.3, { dots: 16 }); N.moss(b, 2.2, 5.2, 1.25, 3.0, -4.3, { tone: 1, dots: 12 }); N.hearth(b, -3.4, 0, -3.55, 0.92); b.line(0.6).cyl(0.24, 0.24, FH - 2.9, '#e8cba6', -3.4, 2.6, -3.55, { seg: 12 }); N.boughs(b, 6.5, 0, -4.0, 1.9, 2.7, 4, 'jar');
    // 屋頂的雨，順著藤流進石盆
    b.line(0.6).lathe([[0, 0.02], [0.3, 0.02], [0.46, 0.2], [0.42, 0.22], [0.26, 0.1], [0, 0.08]], '#b8b4a4', -7.9, 0.98, -3.8, { seg: 18 }).line(0).use('aqua').cyl(0.38, 0.38, 0.02, '#7fdcf4', -7.9, 1.13, -3.8, { seg: 16 }).cyl(0.035, 0.05, 1.5, '#a8ecff', -7.9, 1.14, -3.8, { seg: 7 }).use('room'); limb(b.line(0.4), [[-8.9, 4.0, -4.2], [-8.5, 3.1, -4.0], [-7.95, 2.85, -3.8], [-7.9, 2.6, -3.8]], 0.12, 0.07, '#8fb45e', { seg: 9, tube: 6 });
    for (let i = 0; i < 5; i++) b.line(0.3).cyl(0.13, 0.11, 0.2, ['#d9764a', '#e8c25a', '#7fb89a', '#8fc8e8'][i % 4], -7.0 + i * 0.46, 0.98, -3.9, { seg: 10 });
    // 涼涼的莢：食物放在裡面不會壞
    b.line(0.8).lathe([[0.5, 0], [0.66, 0.5], [0.68, 1.2], [0.52, 1.9], [0.2, 2.35], [0, 2.4]], '#cfe4dc', -9.25, 0, -3.3, { seg: 18 }).line(0).use('glow').ball(0.34, '#a8f0ff', -9.1, 1.25, -2.84, { seg: 12, scale: [1, 1.5, 0.3] }).use('room');
    N.ledge(b, -5.4, 0, -0.9, 5, 1.1); for (const s of [-1]) limb(b, [[-7.6, 0.8, -1.3], [-7.5, 0.3, -1.3], [-7.7, 0, -1.6]], 0.12, 0.05, '#b9844e', { seg: 5, tube: 5 }); for (let i = 0; i < 5; i++) b.line(0.3).cyl(0.24, 0.17, 0.1, PALE, -7.3 + i * 0.9, 0.98, -0.9, { seg: 12 }).line(0).ball(0.17, ['#ff9a5a', '#7cc04a', '#e85a4a', '#ffd27a', '#8ad05a'][i], -7.3 + i * 0.9, 1.08, -0.9, { seg: 8, scale: [1, 0.7, 1] });
    N.herbs(b, -7.8, -3.0, 3.2, -0.9, 9); N.plank(b, 3.4, 0, 1.6, 7.5, 1.55);
    for (let i = 0; i < 5; i++) { const x = 0.7 + i * 1.35; P.meal(b, x, 0.99, 1.6 + (i % 2 ? 0.3 : -0.3)); N.cap(b, x, 0, 0.35, i % 2 ? '#e8b27a' : '#8fc0b0', 1.05); N.cap(b, x, 0, 2.85, i % 2 ? '#e8a0b0' : '#e8c070', 1.05); } for (const x of [1.4, 3.4, 5.4]) N.berry(b, x, FH - 0.3, 1.6, 2);
    P.pot(b, 9.4, 0, 2.9, 1.1, 16); P.pot(b, -9.9, 0, 3.2, 1.0, 16); N.couch(b, -6.4, 0, 2.7, 3, PI, '#e8b27a'); N.turf(b, -6.4, 0, 0.9, 3.6, 1.6); return [[-9.9, -4.4, -4.4, -3.3], [-4.4, -2.4, -4.4, -2.7], [2, 7.5, -4.4, -3.4], [-7.95, -2.85, -1.5, -0.3], [-0.4, 7.2, 0.7, 2.5], [-8, -4.8, 2.1, 3.4]];
  },
  // 實驗室：玻璃隔間、顯微鏡、玻璃器皿
  lab(b) {
    b.use('dome').line(0).box(7.6, 3.2, 0.03, '#c0ecff', -5.6, 0.05, 0.2).box(0.03, 3.2, 4.4, '#c0ecff', -1.8, 0.05, -2.1).use('room'); for (const x of [-9.4, -5.6, -1.8]) b.line(0.5).box(0.14, 3.3, 0.14, PALE, x, 0, 0.2); b.box(7.7, 0.14, 0.16, PALE, -5.6, 3.2, 0.2); P.counter(b, -6.2, 0, -3.9, 5.4, 0, '#eef1f2'); P.flasks(b, -7.6, 0.98, -3.9, 6); P.scope(b, -5.4, 0.98, -3.9, 1.1); P.screen(b, -4.2, 1.1, -4.1, 1.1, 0.7); b.use('room'); P.counter(b, -5.8, 0, -1.5, 3.8, 0, '#eef1f2', PALE, 0.9); P.scope(b, -6.8, 0.98, -1.5, 1.1); P.flasks(b, -5.2, 0.98, -1.5, 5); b.line(0.6).box(4.6, 0.6, 0.4, PALE, -6.4, 2.3, -4.15, { r: 0.05 });
    P.counter(b, 4.0, 0, 0.4, 5, 0, '#eef1f2', PALE, 1.0); P.scope(b, 2.4, 0.98, 0.4, 1.2); P.flasks(b, 3.6, 0.98, 0.35, 5); P.screen(b, 5.6, 1.0, 0.3, 1.0, 0.62, 0, '#14493c', 4); b.use('room'); P.rack(b, 5.2, 0, -3.9, 2.8, 5); P.rack(b, 8.2 - 1, 0, 3.0, 2.8, 4, PI, '#ffe0a8'); P.shelf(b, 3, 0, -4.05, 1.4, 2.7, 0, 'jar'); P.chair(b, 2.4, 0, 1.6, PI, '#7fb89a'); P.pot(b, -9.2, 0, 2.6, 1.1, 16); N.couch(b, -5.4, 0, 2.8, 2.6, PI, '#8fb0a8'); for (const x of [-1.2, 1.2]) P.pot(b, x, 0, 3.5, 0.9, 12); return [[-9.1, -3.3, -4.4, -3.4], [-7.8, -3.8, -2, -1], [1.4, 6.6, -0.2, 1], [3.7, 6.7, -4.4, -3.5], [5.7, 8.7, 2.6, 3.4], [2.2, 3.8, -4.4, -3.6], [-9.5, -1.7, 0.1, 0.3], [-6.8, -4, 2.2, 3.4]];
  },
  // 育苗架
  nursery(b) { for (const x of [-7.4, -4.4]) P.rack(b, x, 0, -3.9, 2.6, 5); for (const x of [4.2]) P.rack(b, x, 0, -3.9, 2.6, 5); for (const x of [-7.2, -3.6, 0.2, 4.0, 7.6]) P.rack(b, x, 0, 2.4, 2.8, 3, 0, x > 0 ? '#ffe0a8' : '#ffd0f0'); for (const x of [-5.4, 3.6]) { P.table(b, x, 0, -0.6, 0.95); P.flasks(b, x, 0.92, -0.6, 4); for (let k = 0; k < 3; k++) P.pot(b, x - 0.5 + k * 0.5, 0.92, -0.2, 0.34, 7); } P.pipe(b, P.bend([[8.5, 3.6, -3.9], [8.5, 3.6, 1.6], [-8.6, 3.6, 1.6]], 0.4), 0.1, CYAN, 'flow', 40); b.use('glow').line(0); for (let i = 0; i < 16; i++) b.ball(0.05, '#a8f0ff', -8 + i * 1.02, 3.2 - (i % 4) * 0.35, 1.6, { seg: 5, scale: [1, 1.8, 1] }); b.use('room'); return [[-8.7, -3.1, -4.4, -3.5], [2.9, 5.5, -4.4, -3.5], [-8.6, 9, 2, 2.8], [-6.3, -4.5, -1.5, 0.3], [2.7, 4.5, -1.5, 0.3]]; },
  marshL(b) { return marsh(b, -1); }, marshR(b) { return marsh(b, 1); },
  // 大水槽和控制台
  tank(b) { P.tank(b, -4.6, 0, -2.2, 8, 3.2, 3.2); for (const [x, z] of [[-9.4, 1.8], [9, 2.4]]) P.drum(b, x + (x < 0 ? 0.6 : 0), 0, z, 0.85, 2.2); P.pipe(b, P.bend([[-0.5, 2.6, -2.2], [1.4, 2.6, -2.2], [1.4, 0.7, -2.2], [3.4, 0.7, -2.2]], 0.4), 0.26, CYAN, 'flow', 24); b.use('room'); P.flange(b, 0.2, 2.67, -2.2, 0.26, { rz: H }); P.wheel(b, 1.4, 1.7, -1.8, 0.36, ORANGE); P.pump(b, 4.8, 0, -2.4, 1.1); b.line(0.7).box(4, 1, 0.9, PALE, 3.6, 0, 1.9, { r: 0.12 }).box(3.8, 0.1, 0.8, IRON, 3.6, 1, 1.9, { r: 0.03, rx: -0.2 }); P.screen(b, 2.8, 1.25, 2.25, 1.4, 0.85, PI, '#17456a', 2); P.screen(b, 4.5, 1.25, 2.25, 1.4, 0.85, PI, '#14493c', 5); b.use('room'); b.line(0.6).box(7.6, 0.1, 1.1, ORANGE, -4.6, 0.02, 0.25, { r: 0.03 }); P.rail(b, [[-8.4, 0.1, 0.75], [-4.6, 0.1, 0.75], [-0.8, 0.1, 0.75]], 1.0); b.use('glow').line(0); for (let i = 0; i < 10; i++) b.ball(rnd(0.07, 0.15), '#d8f6ff', -4.6 + rnd(-3.6, 3.6), rnd(0.7, 2.6), -0.58, { seg: 6 }); b.use('room'); P.pot(b, 0, 0, 3.4, 0.9, 13); return [[-8.8, -0.4, -4.4, 0.85], [3.5, 6.2, -3.2, -1.6], [1.6, 5.6, 1.4, 2.5]]; },
  // 三支過濾柱和橫放的水槽
  filter(b) { for (const x of [-7.4, -4.9, -2.4 - 0.2]) { P.drum(b, x, 0, -2.8, 1.0, 3.0); P.pipe(b, P.bend([[x, 3.8, -2.8], [x, 4.0, -2.8], [x + 1.25, 4.0, -2.8], [x + 1.25, 0.5, -2.8], [x + 1.5, 0.5, -2.8]], 0.25), 0.13, CYAN, 'flow', 26); b.use('room'); } b.line(0.8).use('aqua').add(new THREE.CapsuleGeometry(1.05, 4.6, 6, 18), '#2fa6e0', 4.6, 1.6, 1.9, { rz: H }).use('room'); for (const x of [2.4, 4.6, 6.8]) b.ring(1.12, 0.14, STEEL, x, 1.6, 1.9, { ry: H, seg: 24, tube: 6 }).box(0.5, 0.7, 2, GREY, x, 0, 1.9, { r: 0.06 }); P.pipe(b, P.bend([[-1.2, 0.5, -2.8], [2.6, 0.5, -2.8], [2.6, 0.5, -1], [7.8, 0.5, -1], [7.8, 0.5, -3.9], [8.4, 0.5, -3.9]], 0.4), 0.2, CYAN, 'flow', 36); b.use('room'); P.wheel(b, 0.8, 0.95, -2.8, 0.34, ORANGE); P.wheel(b, 5.2, 0.95, -1, 0.34, '#3f86c8'); for (let i = 0; i < 2; i++) b.line(0.7).box(1.4, 2.2, 0.7, PALE, 4.4 + i * 1.6, 0, -3.9, { r: 0.08 }).use('glow').line(0).box(0.9, 0.2, 0.05, ['#8affa0', CYAN][i], 4.4 + i * 1.6, 1.6, -3.53).use('room'); P.crate(b, -7.8, 0, 2.6, 0.9, '#9fc4d4', 0.3); P.crate(b, -6.6, 0, 2.9, 0.7, '#d8a868', -0.2); P.pot(b, -3, 0, 3.4, 0.9, 13); return [[-8.6, -1.0, -4.2, -1.7], [1.6, 7.9, 0.7, 3.1], [2.4, 8.6, -4.4, -0.7], [-8.4, -6.1, 2, 3.4]]; },
  // 候車室：坐在葉子裡等車，牆上的葉脈是路線圖，茶自己倒
  wait(b) {
    N.couch(b, -6.6, 0, -2.6, 3.2, 0, '#efe3d2'); N.couch(b, -3, 0, 2.6, 3, PI, '#e8b27a'); N.couch(b, 4.4, 0, 2.6, 3, PI, '#8fb0a8'); N.turf(b, -4.8, 0, 0.1, 4.8, 3.2, '#8fb0a0'); N.stump(b, -4.8, 0, 0.1, 0.75, 0.5, 6); for (const [x, z, c] of [[-4.6, 0.3, '#d9764a'], [-5.1, -0.1, '#e8c25a'], [-4.7, -0.25, '#8fc8e8']]) b.line(0.3).cyl(0.09, 0.07, 0.15, c, x, 0.5, z, { seg: 9 });
    N.routeLeaf(b, 5.0, 1.15, -4.3, 3.9, 1.9); N.moss(b, -8.8, -3.9, 1.5, 3.1, -4.26, { tone: 1, dots: 18 });
    // 茶壺莢：熱的，誰都可以倒
    N.stump(b, 2.35, 0, -3.5, 0.42, 0.8, 5); b.line(0.7).lathe([[0, 0], [0.3, 0.02], [0.42, 0.3], [0.3, 0.66], [0.1, 0.82], [0.13, 0.92], [0, 0.96]], '#e8a878', 2.35, 0.8, -3.5, { seg: 16 }); limb(b.line(0.4), [[2.65, 1.1, -3.4], [2.9, 1.2, -3.3], [3.0, 1.42, -3.25]], 0.08, 0.045, '#e8a878', { seg: 5, tube: 6 }); b.use('glow').line(0).ball(0.07, '#ffb060', 2.35, 1.1, -3.1, { seg: 7 }).use('room');
    b.line(0.6).lathe([[1.3, 0], [1.15, 0.3], [0.7, 0.44], [0, 0.5]], '#7fa058', 7.9, 0, -1.5, { seg: 20 }); P.tree(b, 7.9, 0.3, -1.5, 1.35, ['#e8a0b8', '#f0b8c8', '#e58aa8']); for (let i = 0; i < 5; i++) { const a = i * 1.25; limb(b.line(0.4), [[7.9 + sin(a) * 0.2, 0.6, -1.5 + cos(a) * 0.2], [7.9 + sin(a) * 0.7, 0.4, -1.5 + cos(a) * 0.7], [7.9 + sin(a) * 1.35, 0, -1.5 + cos(a) * 1.35]], 0.11, 0.04, '#8a5c3a', { seg: 5, tube: 5 }); }
    for (const x of [-9.7, 0.4, 9.7]) P.pot(b, x, 0, 3.3, 0.95, 14); N.boughs(b, 0.1 - 9.2, 0, -3.9, 0.9, 2.4, 4, 'book'); for (const [x, z, c] of [[1.3, 0.2, '#e8a0b0'], [2.3, 0.7, '#8fc0b0'], [1.9, -0.6, '#e8c070']]) N.cap(b, x, 0, z, c, 1.05);
    return [[-8.3, -4.9, -3.3, -2], [-4.6, -1.4, 2, 3.3], [2.8, 6, 2, 3.3], [6.7, 9.1, -2.7, -0.4], [1.9, 2.9, -4.1, -3.1], [-5.6, -4, -0.7, 0.9]];
  },
  // 露珠車站：藤從窗外長進來，車像果子一樣掛在上面，一台一台出發
  drop(b) {
    b.line(0); for (let i = 0; i < 34; i++) b.ball(rnd(0.24, 0.5), pick(['#6f9f4a', '#86b85a', '#5c8c44', '#a3c86a']), -10 + i * 0.6, 0.02, 1.05 + rnd(-0.12, 0.2), { seg: 7, scale: [1.3, 0.42, 1] }); b.box(20.4, 0.12, 3.2, '#8a7a52', 0, 0, 2.8);
    for (const [k, r, c] of [[0, 0.34, '#7a6a3e'], [1, 0.3, '#5f7a3c'], [2, 0.26, '#8a7a4a']]) b.tube(Array.from({ length: 22 }, (_, i) => { const a = i * 0.8 + (k * TAU) / 3; return [-10.4 + i * 0.99, 0.42 + sin(a) * 0.26, 2.75 + cos(a) * 0.5]; }), r, c, { seg: 80, tube: 6 }); b.use('glow'); for (const z of [1.9, 3.6]) b.tube([[-10.3, 0.72, z], [0, 0.72, z], [10.3, 0.72, z]], 0.07, '#8fffd8', { seg: 8, tube: 4 }); b.use('room');
    for (const [x, r] of [[-5.6, 0], [5.4, 0]]) b.at(x, 1.76, 2.75, H + r, (b) => dropCar(b, 'room', false), 0.84); b.use('room').line(0); for (let i = 0; i < 16; i++) P.plant(b, -9.6 + i * 1.28, 0.1, i % 2 ? 1.35 : 4.1, 0.5, 8);
    // 上車的葉子踏板、垂下來的燈、背後的苔牆
    for (const x of [-5.6, 5.4]) b.line(0.6).cyl(1.05, 0.9, 0.16, '#86b85a', x, 0, 0.75, { seg: 18, scale: [1, 1, 0.7] }); for (const x of [-7.8, -2.6, 2.6, 7.8]) N.berry(b, x, FH - 0.3, 0.2); N.moss(b, -7.4, -3.4, 1.3, 3.1, -4.32); N.moss(b, 3.4, 6.8, 1.3, 3.1, -4.32); b.use('room').line(0.7);
    N.couch(b, -5.4, 0, -3.3, 2.8, 0, '#efe3d2'); N.couch(b, 5, 0, -3.3, 2.8, 0, '#8fb0a8'); P.pot(b, -8.8, 0, -3.4, 1, 14); P.pot(b, 2.7, 0, -3.7, 0.8, 12); return [[-12, 12, 1.2, 4.5], [-7, -3.8, -4.2, -2.7], [3.4, 6.6, -4.2, -2.7]];
  },
  // ---- 雨水站：從屋頂到育苗架，一條看得完的水路 ----
  rain1(b) { // 落水管進來 → 沉澱槽 → 過濾鼓；右邊是最後澆到的育苗架
    P.pipe(b, P.bend([[-8.4, 4.4, 1.8], [-8.4, 2.6, 1.8], [-7.6, 2.6, 1.8]], 0.4), 0.3, '#5cc88a', 'flow', 14); b.use('room'); P.flange(b, -8.4, 3.6, 1.8, 0.32); P.tank(b, -6.2, 0, 1.5, 3, 2.5, 2.4, '#5fb08a'); for (let i = 0; i < 16; i++) b.line(0).ball(rnd(0.08, 0.16), pick(['#8a6a42', '#a88a52', '#6a8a42']), -6.2 + rnd(-1.3, 1.3), 0.36, 1.5 + rnd(-1, 1.15), { seg: 5 }); P.pipe(b, P.bend([[-4.6, 1.9, 1.5], [-3.3, 1.9, 1.5]], 0.2), 0.22, '#4fc0c0', 'flow', 8); b.use('room'); b.line(0.8).cyl(1.15, 1.15, 2.4, STEEL, -2.0, 1.55 - 1.2, 1.5, { rz: H, seg: 24 }).box(3, 0.4, 1.8, GREY, -2.0, 0, 1.5, { r: 0.08 }); for (const x of [-2.9, -2.0, -1.1]) b.ring(1.18, 0.1, ORANGE, x, 1.55, 1.5, { ry: H, seg: 26, tube: 6 }); b.line(0).use('aqua').cyl(1.0, 1.0, 0.12, '#4fc0d8', -0.78, 1.49, 1.5, { rz: H, seg: 22 }).use('room'); P.wheel(b, -2.0, 2.95, 1.9, 0.36, ORANGE); b.line(0.5).cyl(0.1, 0.1, 0.4, STEEL, -2.0, 2.6, 1.9, { seg: 8 }); P.pipe(b, P.bend([[-0.7, 1.0, 1.5], [0.2, 1.0, 1.5], [0.2, -0.4, 1.5]], 0.3), 0.24, CYAN, 'flow', 12); b.use('room'); P.flange(b, 0.2, 0.12, 1.5, 0.26);
    for (const x of [4.1, 7.1]) P.rack(b, x, 0, 1.4, 2.6, 4, 0, '#ffe0a8'); P.rack(b, 5.4, 0, -3.9, 3, 5); P.pipe(b, P.bend([[8.9, -0.4, 1.4], [8.9, 3.4, 1.4], [2.6, 3.4, 1.4]], 0.4), 0.17, CYAN, 'flow', 34); b.use('glow').line(0); for (let i = 0; i < 12; i++) b.ball(0.055, '#a8f0ff', 3 + i * 0.46, 3.1 - (i % 4) * 0.16, 1.4 + (i % 2) * 0.12, { seg: 5, scale: [1, 1.8, 1] }); b.use('room'); P.rail(b, [[-7.8, 0, 3.4], [-4, 0, 3.4], [0, 0, 3.4]], 1.0); P.shelf(b, -5, 0, -4.05, 2.6, 2.6, 0, 'box'); P.screen(b, -7.8, 1.5, -4.3, 1.6, 0.95); b.use('room'); P.pot(b, 2, 0, 3.4, 0.8, 12); return [[-7.9, -0.5, 0.2, 3.5], [-0.3, 0.7, 1, 2], [2.7, 8.5, 0.9, 1.9], [3.8, 7, -4.4, -3.5], [-6.4, -3.6, -4.4, -3.6]]; },
  rain2(b) { const S = marsh(b, -1, true); P.pipe(b, P.bend([[0.2, 4.4, 1.5], [0.2, 3.4, 1.5], [-6.6, 3.4, 1.5], [-6.6, 3.05, 1.5]], 0.4), 0.24, CYAN, 'flow', 26); P.pipe(b, [[8.9, -0.4, 1.4], [8.9, 4.4, 1.4]], 0.17, CYAN, 'flow', 10); P.pipe(b, P.bend([[7.6, 0.4, 2.4], [7.6, -0.5, 2.4]], 0.1), 0.22, CYAN, 'flow', 5); b.use('room'); return S; },
  rain3(b) { P.pipe(b, P.bend([[7.6, 4.4, 2.4], [7.6, 3.75, 2.4], [-0.6, 3.75, 2.2], [-0.6, 3.4, 2.2]], 0.3), 0.22, CYAN, 'flow', 24); b.use('room'); P.tank(b, -3.6, 0, 1.6, 7.6, 3.0, 2.8, '#2f9ae8'); b.use('glow').line(0); for (let i = 0; i < 12; i++) b.ball(rnd(0.06, 0.13), '#d8f6ff', -3.6 + rnd(-3.4, 3.4), rnd(0.6, 2.4), 3.02, { seg: 6 }); b.use('room'); P.pipe(b, P.bend([[0.4, 0.8, 1.6], [2.4, 0.8, 1.6], [2.9, 0.8, 1.6]], 0.2), 0.22, BLUE, 'flow', 10); b.use('room'); P.wheel(b, 1.6, 1.35, 1.75, 0.38, ORANGE); b.line(0.5).cyl(0.09, 0.09, 0.4, STEEL, 1.6, 0.95, 1.6, { seg: 8 }); P.pump(b, 4.5, 0, 1.6, 1.35, '#2f62c8'); P.pipe(b, P.bend([[4.7, 2.3, 1.6], [4.7, 2.9, 1.6], [8.9, 2.9, 1.6], [8.9, 4.4, 1.4]], 0.4), 0.2, CYAN, 'flow', 24); b.use('room'); P.screen(b, 5.2, 1.6, -4.3, 2, 1.1, 0, '#17456a', 2); P.screen(b, 3.0, 1.6, -4.3, 1.8, 1.1, 0, '#14493c', 4); b.use('room'); P.desk(b, 4.2, 0, -3.8, 3.4, 0, 0.8, PALE); P.crate(b, -5, 0, -3.6, 0.9, '#9fc4d4'); P.crate(b, -6.2, 0, -3.5, 0.7); P.pot(b, 7.2, 0, 3.4, 0.9, 13); return [[-7.7, 0.5, 0, 3.2], [0.5, 3, 1, 2.2], [2.9, 6.2, 0.7, 2.5], [2.4, 6, -4.4, -3.3], [-6.7, -4.4, -4.2, -3]]; },
};
// 濕地：階梯瀑布、水池、蘆葦、木棧道
function marsh(b, s, rain) {
  const bed = (x0, x1, z0, z1, h) => { b.line(0.5).box(x1 - x0, h, 0.22, '#a89878', (x0 + x1) / 2, 0, z0).box(x1 - x0, h, 0.22, '#a89878', (x0 + x1) / 2, 0, z1); for (const x of [x0, x1]) b.box(0.22, h, z1 - z0, '#a89878', x, 0, (z0 + z1) / 2); b.line(0).box(x1 - x0, 0.1, z1 - z0, '#5a4430', (x0 + x1) / 2, h - 0.35, (z0 + z1) / 2); b.use('aqua').box(x1 - x0 - 0.2, 0.06, z1 - z0 - 0.2, '#49b8dc', (x0 + x1) / 2, h - 0.14, (z0 + z1) / 2).use('room'); };
  bed(-9, 9, 0.7, 4.0, 0.62); bed(-9, -2.6, -4.2, -1.9, 0.62); bed(2.6, 8, -4.2, -1.9, 0.62); P.reeds(b, -8.7, 8.7, 0.5, 1.0, 3.8, 230, 1.7); P.reeds(b, -8.7, -2.9, 0.5, -4.0, -2.1, 90, 1.7); P.reeds(b, 2.9, 7.8, 0.5, -4.0, -2.1, 80, 1.7);
  // 階梯瀑布
  const steps = (x, z, dx) => { for (let i = 0; i < 4; i++) { const h = 2.9 - i * 0.62, q = x + dx * i * 0.95; b.line(0.6).box(1.5, h, 2.4, i % 2 ? '#8a8478' : '#978f80', q, 0, z, { r: 0.18 }).use('aqua').line(0).box(1.3, 0.08, 1.7, '#5cc8ea', q + dx * 0.1, h, z, { r: 0.03 }).box(0.09, 0.62, 1.6, '#7fdcf4', q + dx * 0.79, h - 0.56, z, { r: 0.03 }).use('room'); for (let k = 0; k < 3; k++) P.plant(b, q + rnd(-0.4, 0.4), h, z + (k % 2 ? 1 : -1) * 1.05, 0.55, 8); } }; steps(s * 8.0, rain ? 1.9 : 2.3, -s); if (!rain) steps(-s * 7.6, -3.0, s);
  for (let i = 0; i < 26; i++) b.line(0.3).add(new THREE.IcosahedronGeometry(rnd(0.16, 0.34), 1), pick(['#a8a294', '#8f897c', '#bdb6a6']), rnd(-8.4, 8.4), 0.58, i % 2 ? rnd(0.95, 1.4) : rnd(-2.4, -2.1), { scale: [1, 0.7, 1] }); b.line(0.5).box(18, 0.1, 2.2, WOOD, 0, 0.0, -0.6); for (let i = -14; i <= 14; i++) b.line(0).box(0.04, 0.012, 2.2, OAK, i * 0.62, 0.1, -0.6); P.rail(b, Array.from({ length: 9 }, (_, i) => [-8.8 + i * 2.2, 0.1, 0.45]), 0.95, WOOD); P.lamp(b, 0, FH - 0.35, -0.6, 0.4); return [[-9.2, 9.2, 0.35, 4.4], [-9.2, -2.4, -4.4, -1.8], [2.4, 8.3, -4.4, -1.8]];
}

export function makeRooms(scene) {
  DOOR.core = [-5, -1.6]; const lamps = (b) => { for (const g of b.parts) if (g.userData.mt === 'glow') g.userData.mt = 'glowR'; return b; }, F = {}, at = (i, y) => place(sin(i * BAY) * ROOM.r, y, cos(i * BAY) * ROOM.r, i * BAY), A = [...Array(16).keys()], O = { near: 26 };
  for (const core of [true, false]) { const L = A.filter((i) => (BAYS[i][0] === 'core') === core); F[core ? 'frameC' : 'frameR'] = { L, f: new Field(scene, lamps(frame(core)), L.map((i) => at(i, Y4)), O) }; }
  Object.entries(KIND).forEach(([k, make], n) => { const L = []; for (const i of A) for (let f = 0; f < 5; f++) if (BAYS[i][f] === k) L.push([i, f]); if (!L.length) return; seed(600 + n); const b = B().use('room'); SOLID[k] = make(b); F[k] = { L: L.map(([i]) => i), f: new Field(scene, lamps(b), L.map(([i, f]) => at(i, FLOOR[f])), O), fl: L.map(([, f]) => f) }; });
  return { F, show(cam, want) { for (const k in F) F[k].f.update(cam, (j) => want(F[k].L[j], F[k].fl?.[j])); } };
}
