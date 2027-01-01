// 林間小站：露珠車的終點。沒有售票口，也沒有時刻表，只有一棵很老的樹、一口泉水，和一塊可以躺下來的苔
import * as THREE from 'three';
import { B, V, PI, TAU, clamp, lerp, ease, rnd, seed, sheet, mixc } from './kit.js';
import { GLADE, VINE, height } from './land.js';
import { limb } from './grown.js';
import { plant, leafy, LEAF } from './props.js';
import { addAfar } from './plan.js';
import { bell } from './ring.js';
import { cap } from './nest.js';

const { sin, cos, hypot } = Math;
// 月臺：貼著藤的一片葉子。D 是中心，T 是藤的方向，往空地伸出一條葉柄當坡道
const D = [-9.2, 4.1], T = [0.47, -0.883], DECKY = 1.0, R0 = [-6.7, 3.2], R1 = [-2.2, 1.6], RL = hypot(R1[0] - R0[0], R1[1] - R0[1]);
const inDeck = (x, z) => { const a = x - D[0], b = z - D[1], l = a * T[0] + b * T[1], c = a * T[1] - b * T[0]; return hypot(l / 6, c / 3.4) < 1; };
const ramp = (x, z) => { const ux = (R1[0] - R0[0]) / RL, uz = (R1[1] - R0[1]) / RL, a = x - R0[0], b = z - R0[1], k = (a * ux + b * uz) / RL, s = Math.abs(a * uz - b * ux); return k > -0.15 && k < 1.02 && s < 1.15 ? lerp(DECKY, 0.02, ease(clamp(k))) : null; };
export const MOSS = [0.6, -1.4], TREE = [8.6, -6.6], SPRING = [5.2, 6.0];

export function makeGrove(scene) {
  const [gx, , gz] = GLADE.at, gy = GLADE.at[1], ground = (x, z) => height(gx + x, gz + z) - gy, b = B(); seed(812);
  // ---- 月臺 ----
  b.at(D[0], DECKY, D[1], Math.atan2(T[0], T[1]), (b) => {
    const half = (v) => 3.4 * sin(PI * (0.04 + 0.92 * v)) ** 0.62; b.use('tshell').line(0.8); sheet(b, (u, v) => { const s = u * 2 - 1; return [s * half(v), 0.02 + 0.28 * Math.abs(s) ** 5, (v - 0.5) * 12]; }, 12, 18, (x, y, z) => (Math.abs(x) < 0.16 || Math.abs(((z + Math.abs(x) * 0.9 + 60) % 1.7) - 0.85) < 0.07 ? '#d9e8a0' : mixc('#7fb04e', '#a4c862', clamp(Math.abs(x) / 3))), 0.22);
    for (const [x, z, k] of [[2.2, -3.6, 1], [-2.0, -3.2, 1.1], [1.9, 3.4, 1.2], [-2.1, 3.0, 0.9], [0, 0, 1]]) limb(b, [[x * 0.5, -0.1, z * 0.5], [x, -1.4, z], [x * 1.3, -6.5 * k, z * 1.15]], 0.34, 0.5, '#9a7448', { seg: 8, tube: 6 });
    for (const z of [-4.2, 4.2]) bell(b, 2.0, 0, z, z > 0 ? 3.6 : -0.4, 3.0);
  });
  b.use('tshell').line(0.7); { const ux = (R1[0] - R0[0]) / RL, uz = (R1[1] - R0[1]) / RL; sheet(b, (u, v) => { const s = (0.5 - u) * 2 * lerp(1.35, 1.15, v), k = lerp(-0.12, 1, v); return [R0[0] + ux * RL * k - uz * s, lerp(DECKY, 0.03, ease(clamp(k))) + 0.03, R0[1] + uz * RL * k + ux * s]; }, 3, 12, '#c8a468', 0.14); }

  // ---- 那棵很老的樹：根抱著石頭，枝條伸到空地的正上方 ----
  const [tx, tz] = TREE, BARK = (x, y, z) => mixc(mixc('#7a5238', '#a97a50', clamp(0.5 + 0.5 * sin(Math.atan2(x - tx, z - tz) * 9 + y))), '#6f9a44', clamp(0.9 - y * 0.16) * 0.7), G = ['#4f8f38', '#63a63e', '#7fb84a', '#3f7d34'];
  b.use('tshell').line(1.1); limb(b, [[tx, -0.6, tz], [tx + 0.3, 4, tz + 0.2], [tx - 0.5, 9, tz + 0.5], [tx + 0.1, 15, tz]], 2.2, 0.9, BARK, { seg: 16, tube: 13 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.3 + [0, 0, 0, 0, 0, 0, -0.22, 0.36][i], /* 樹洞兩邊的根往旁邊讓 */ L = 3.6 + 1.6 * sin(i * 2.1); limb(b, [[tx + sin(a) * 1.3, 2.4, tz + cos(a) * 1.3], [tx + sin(a) * 2.3, 0.9, tz + cos(a) * 2.3], [tx + sin(a) * L, 0.1, tz + cos(a) * L], [tx + sin(a + 0.16) * (L + 1.2), -0.5, tz + cos(a + 0.16) * (L + 1.2)]], 0.72, 0.16, BARK, { seg: 11, tube: 7 }); }
  const tips = [[-3.2, 13, 2.4], [-4.6, 14.6, 9.6], [-9.6, 15.4, 11.4], [-13.4, 14.4, 6.4], [-12.2, 13.6, 0.2], [-6.4, 15.6, -2.6], [4.5, 15, 3], [5.5, 17, -4], [0.6, 20, 0.6]]; // 圍成一圈，中間留一塊天空給躺著的人
  for (const [x, y, z] of tips) { b.use('tshell').line(0.9); limb(b, [[tx, y * 0.56, tz], [tx + x * 0.4, y * 0.8, tz + z * 0.35], [tx + x, y, tz + z]], 0.7, 0.16, BARK, { seg: 10, tube: 7 }); b.line(0).leaves(4, 1.9, 1.4, G, tx + x, y + 2.3, tz + z, [1.25, 0.4, 1.25]); for (let i = 0; i < 120; i++) { b.use(i % 3 ? 'room' : 'tleaf'); /* 三分之二的葉子透著光 */ const a = i * 2.4, h = rnd(-0.5, 1.1), r = Math.sqrt(i / 90) * 3.9; leafy(b, tx + x + sin(a) * r, y + 0.9 + h, tz + z + cos(a) * r, a + rnd(-0.7, 0.7), rnd(-0.5, 0.7), rnd(0.9, 1.5), 0.25, ['#8fd04a', '#a8dc5c', '#6fb83c', '#c8e878'][i % 4], 0.3); } }
  for (let i = 0; i < 9; i++) { const a = i * 2.3, y = 1.4 + i * 0.62, k = clamp((y - 4) / 5), cx = tx + lerp(0.3 * clamp(y / 4), -0.5, k), cz = tz + lerp(0.2 * clamp(y / 4), 0.5, k), r = lerp(2.2, 0.9, (y + 0.6) / 15.6) - 0.06; /* 樹幹往上越來越細，也跟著彎 */ b.use('tshell').line(0.4); cap(b, cx + sin(a) * r, y, cz + cos(a) * r, ['#e8a878', '#f0c890', '#e8a0b0'][i % 3], 0.7); b.use('glow').line(0).ball(0.08, '#ffe7a0', cx + sin(a) * (r + 0.1), y + 0.3, cz + cos(a) * (r + 0.1), { seg: 5 }); }
  // 樹洞：裡面一點光，掛著大家寫的葉子
  b.use('glow').ball(0.8, '#ffcf7a', tx - 1.35, 2.2, tz + 1.35, { seg: 12, scale: [0.9, 1.5, 0.35], ry: -PI / 4 }); b.use('tshell').line(0.7).add(new THREE.TorusGeometry(0.95, 0.24, 7, 20).scale(0.95, 1.5, 1), '#8a6242', tx - 1.5, 2.2, tz + 1.5, { ry: -PI / 4 });

  // ---- 可以躺下來的苔 ----
  b.use('tleaf').line(0).lathe([[2.9, -0.1], [2.6, 0.2], [1.6, 0.36], [0, 0.4]], (x, y, z) => mixc('#6f9c40', '#a6c862', clamp(0.5 + 0.5 * sin(x * 3.1) * cos(z * 2.7))), MOSS[0], 0, MOSS[1], { seg: 30, scale: [1, 1, 1.25] });
  for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 2.7 + 0.5 * (i % 3); plant(b, MOSS[0] + sin(a) * r, 0, MOSS[1] + cos(a) * r * 1.25, rnd(0.35, 0.7), 8, i % 3 ? LEAF : ['#fff4e0', '#f7b6cc', '#ffd86a']); }
  // ---- 泉水：從石縫裡出來，往下坡流走 ----
  const [sx, sz] = SPRING; b.use('tshell').line(0.5); for (let i = 0; i < 17; i++) { const a = (i / 17) * TAU, k = i % 4 === 0 ? 1.5 : 1; b.add(new THREE.IcosahedronGeometry(rnd(0.34, 0.5) * k, 0), ['#a89c88', '#8d8478', '#c0b49c'][i % 3], sx + sin(a) * 2.5, 0.1, sz + cos(a) * 2.3, { scale: [1, 0.7, 1], ry: i }); }
  b.add(new THREE.IcosahedronGeometry(1.5, 1), '#8d8478', sx + 2.0, 0.5, sz + 2.0, { scale: [1, 0.9, 1] }).add(new THREE.IcosahedronGeometry(1.0, 1), '#a89c88', sx + 0.7, 0.3, sz + 2.5, { scale: [1, 1.1, 1] }); b.line(0).use('aqua').cyl(2.35, 2.35, 0.04, '#58c4dc', sx, 0.1, sz, { seg: 28 }).tube([[sx + 1.3, 1.3, sz + 1.5], [sx + 0.9, 1.1, sz + 1.1], [sx + 0.75, 0.1, sz + 0.9]], 0.14, '#9fe4f4', { seg: 8, tube: 6 });
  // ---- 坐的木頭、燈、蕨 ----
  for (const [x, z, a] of [[4.2, 1.4, -0.7], [-3.4, -4.6, 0.9], [0.2, 4.9, 2.9]]) b.at(x, 0, z, a, (b) => { b.use('tshell').line(0.7).cyl(0.27, 0.3, 2.2, '#8a6242', 0, 0.2 - 1.1, 0, { rz: PI / 2, seg: 10 }).line(0); for (const s of [-1, 1]) b.cyl(0.24, 0.24, 0.03, '#e6c998', s * 1.12, 0.2, 0, { rz: PI / 2, seg: 10 }); b.use('tleaf').lathe([[0.3, 0], [0.2, 0.05], [0, 0.07]], '#7fa84a', 0.4, 0.46, 0, { seg: 9 }); });
  bell(b, 2.6, 0, 4.4, 2.2, 2.6); bell(b, -4.8, 0, -2.2, 1.0, 2.8);
  for (let i = 0; i < 60; i++) { const a = rnd(TAU), r = rnd(6, 14), x = sin(a) * r, z = cos(a) * r; if (inDeck(x, z) || ramp(x, z) !== null || hypot(x - tx, z - tz) < 3 || hypot(x - sx, z - sz) < 3) continue; const y = ground(x, z); if (i % 5 === 0) for (let k = 0; k < 6; k++) { const c = k * 1.05 + i; b.use('tleaf').line(0); leafy(b, x, y, z, c, 1.0, 1.5, 0.26, G[k % 4], 0.75); } else plant(b, x, y, z, rnd(0.5, 1.0), 9, i % 7 === 3 ? ['#f7b6cc', '#fff4e0', '#86c548'] : LEAF); }
  const M = b.build({ cell: 60 }); M.position.set(gx, gy, gz); M.traverse((o) => { o.raycast = () => {}; }); scene.add(M);

  // ---- 走路：空地、月臺、坡道 ----
  const posts = [[tx, tz, 2.6], [sx, sz, 2.6], [sx + 2, sz + 2, 1.4], [4.2, 1.4, 0.8], [-3.4, -4.6, 0.8], [0.2, 4.9, 0.8]];
  const land = addAfar({ id: 'grove', name: '林間小站', at: GLADE.at, ry: 0, r: 30, s: 1, floors(x, z) { const r = ramp(x, z), L = [ground(x, z)]; if (r !== null) L.push(r + 0.05); if (inDeck(x, z)) L.push(DECKY + 0.05); return L; },
    push(x, z, y, ox, oz) { if (inDeck(ox, oz) && y > DECKY - 0.3) { if (!inDeck(x, z) && ramp(x, z) === null) return [ox, oz]; return [x, z]; } const h = ground(x, z); if (inDeck(x, z) && y < DECKY - 0.5) return [ox, oz]; if (h > y + 1.6 || h < -7) return [ox, oz]; for (const [a, c, r] of posts) { const dx = x - a, dz = z - c, d = hypot(dx, dz); if (d < r + 0.3 && d > 1e-4) { x = a + (dx / d) * (r + 0.3); z = c + (dz / d) * (r + 0.3); } } return [x, z]; } });
  return { land, near: (p) => hypot(p.x - gx, p.z - gz) < 24 && Math.abs(p.y - gy) < 24 };
}
void V; void VINE;
