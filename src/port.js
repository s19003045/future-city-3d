// 碼頭：鯨風船靠岸，有人下船、有人等著抱他、有人上船。四座碼頭用同一套走法，全部照班表算，不記錄狀態
import * as THREE from 'three';
import { B, V, PI, AIR, MAT, clamp, ease, lerp } from './kit.js';
import { HOMEPIER, STAY, homeDock } from './voyage.js';
import { SISTERS } from './sister.js';
import { pier, deckAt } from './afar.js';
import { limb } from './grown.js';
import { makeCrowd } from './mini.js';

const SEATS = [[-1.6, 2.4], [1.2, -2], [3.4, 1.2], [-0.4, -5.4], [1.2, 7.8]], DOOR = -7, SPEED = 2.7, { sin, cos, hypot, atan2 } = Math, N = SEATS.length;
const walkIt = (P, k, out) => { for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]); if (k <= l || i === P.length - 2) { const u = clamp(k / l); out[0] = lerp(a[0], b[0], u); out[1] = lerp(a[1], b[1], u); out[2] = atan2(b[0] - a[0], b[1] - a[1]); return k >= l; } k -= l; } return true; }, long = (P) => { let l = 0; for (let i = 1; i < P.length; i++) l += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return l; };

// ---- 船上載的東西：每座城送自己多的，換自己少的 ----
const CARGO = [
  null,
  (b) => { for (const [x, z, r] of [[-0.9, 0, 1], [0.95, 0.5, 0.8]]) { b.use('toon').line(0.6).cyl(r * 0.9, r, 0.6, '#dfeaf2', x, 0, z, { seg: 12 }).line(0).ball(r * 0.5, '#6cb23c', x, 1.1 * r + 0.3, z, { seg: 7 }).ball(r * 0.35, '#f39ab8', x + 0.2, 1.4 * r + 0.3, z, { seg: 7 }).use('bubble').lathe([[r * 0.92, 0.6], [r, 1.1 * r], [r * 0.7, 1.8 * r], [0, 2.1 * r]], '#bfe8ff', x, 0, z, { seg: 14 }); } }, // 冰裡醒來的種子
  (b) => { for (const [x, z, c] of [[-0.9, 0, '#ffffff'], [0.8, 0.5, '#ffc9b8'], [0.1, -1.1, '#7fe0c8']]) { b.use('toon').line(0.6).lathe([[0.5, 0], [0.78, 0.5], [0.72, 0.9]], '#d8a868', x, 0, z, { seg: 12 }).line(0); for (let i = 0; i < 7; i++) b.ball(0.3, c, x + sin(i * 0.9) * 0.4 * (i > 0), 0.92 + (i ? 0 : 0.2), z + cos(i * 0.9) * 0.4 * (i > 0), { seg: 6 }); } }, // 海鹽、貝殼、海藻
  (b) => { b.use('toon').line(0.6).box(2.6, 0.5, 1.4, '#c98f55', 0, 0, 0, { r: 0.08 }).line(0); [[-0.8, '#ffb870'], [0, '#ffe0a0'], [0.8, '#9fe0d0']].forEach(([x, c], i) => b.use('bubble').lathe([[0.2, 0], [0.42, 0.4], [0.4, 0.8], [0.16, 1.1], [0.2, 1.3 + i * 0.1]], c, x, 0.5, 0, { seg: 12 })); }, // 沙子燒的玻璃
];

export function makePort(scene, voyage) {
  const quiet = (G) => { G.traverse((o) => { o.raycast = () => {}; o.userData.skip = true; o.castShadow = false; }); return G; };
  // ---- 本城的棧橋：一片從屋頂街區伸出去的花瓣 ----
  { const h = HOMEPIER, b = B(), G = new THREE.Group(); pier(b, h.y0, h.z0, h.y1, h.z1, '#f7dcd2', h.w); b.use('toon').line(0);
    for (const s of [-1, 1]) { limb(b, [[s * 4.4, h.y0 - 1.4, h.z0 + 1], [s * 3.6, h.y0 - 3.6, h.z0 + 6], [s * 1.2, h.y0 - 1.3, h.z0 + 17]], 0.62, 0.22, '#b98a5a', { seg: 10, tube: 7 }); limb(b, [[s * 6.2, h.y0 - 0.2, h.z0 + 1.6], [s * 6.6, h.y0 + 3.4, h.z0 + 2.2], [s * 4, h.y0 + 6.6, h.z0 + 3], [0, h.y0 + 7.6, h.z0 + 3.4]], 0.5, 0.2, '#a9784a', { seg: 14, tube: 7 }); }
    // 門上的花和一串暖燈
    for (let i = 0; i < 17; i++) { const u = i / 16, a = u * PI, x = -cos(a) * 5.9, y = h.y0 + 2.6 + sin(a) * 5, z = h.z0 + 2.4 + sin(a); b.use('toon').ball(0.55, ['#f39ab8', '#6cb23c', '#ffd1dd', '#86c548'][i % 4], x, y, z, { seg: 7, scale: [1, 0.8, 1] }); if (i % 3 === 1) b.use('glow').ball(0.26, '#ffdf9a', x * 0.9, y - 0.9, z, { seg: 6 }); }
    [1, 2, 3].forEach((k, i) => b.at(-5.4 + i * 0.4, h.y0 + 0.1, h.z0 + 6 + i * 2.9 - 4.6, PI / 2, (b) => CARGO[k](b), 1)); G.add(b.build({ cell: 40 })); G.position.copy(homeDock.to(0, 0, 0, V())); G.rotation.y = homeDock.ry; quiet(G); scene.add(G); }
  const load = CARGO.map((f) => { if (!f) return null; const b = B(); f(b); const G = quiet(b.build({ cast: false, receive: false })); G.matrixAutoUpdate = false; scene.add(G); return G; });

  // ---- 人：每艘船三組（環城船兩組），一組在船上、一組剛下船、一組等著搭 ----
  const docks = voyage.docks.map((d, i) => { const [y0, z0, y1, z1] = i ? SISTERS[i - 1].pier : [HOMEPIER.y0, HOMEPIER.z0, HOMEPIER.y1, HOMEPIER.z1]; return { ...d, z0, z1, Y: deckAt(y0, z0, y1, z1, i ? undefined : HOMEPIER.w), deck: d.at[1] + voyage.deck, w: V() }; });
  const people = [], G = voyage.lines.map((l) => (l.stops.length > 1 ? 3 : 2)); G.forEach((n, ship) => { for (let g = 0; g < n; g++) for (let k = 0; k < N; k++) people.push({ ship, g, k, v: ship * 7 + g * 5 + k * 4 + (g * k) % 3, small: k === 3 }); });
  const hosts = []; docks.forEach((d, dock) => { for (let k = 0; k < N; k++) hosts.push({ dock, k, v: dock * 5 + k * 5 + 1, small: k === 1 }); });
  const crowd = makeCrowd(scene, [...people, ...hosts], 330), p = V(), o = [0, 0, 0], at = V(), mm = new THREE.Matrix4();
  const seat = (d, k) => [-SEATS[k][1], d.at[2] + SEATS[k][0]], door = (d) => [0, d.at[2] + DOOR], meet = (d, k) => [(k % 2 ? 1 : -1) * (2.3 + 0.4 * (k % 3)), d.z0 + 3 + k * 2.3], queue = (d, k) => [(k % 2 ? 2.3 : -2.3), d.z1 - 3 - k * 1.5];
  const off = (d, k) => [seat(d, k), [0, d.at[2] - 4], door(d), [0, d.z1 - 2], [0, d.z0 + 12], meet(d, k)], on = (d, k) => [queue(d, k), [0, d.z1 - 1.4], door(d), [0, d.at[2] - 4], seat(d, k)];
  const OFFT = (k) => 1.8 + k * 1.15, ONT = (k) => 9.5 + k * 1.2;
  const put = (f, d, x, z, yaw, deck) => { d.to(x, deck ? d.deck : z > d.at[2] + DOOR - 0.6 ? d.deck : d.Y(x, z) + 0.02, z, p); f.x = p.x; f.y = p.y; f.z = p.z; f.yaw = yaw + d.ry; };
  const aboard = (f, ship, k, t) => { voyage.on(ship, SEATS[k][0], voyage.deck, SEATS[k][1], t, p); f.x = p.x; f.y = p.y; f.z = p.z; f.yaw = voyage.yaws[ship] - PI / 2 + sin(t * 0.13 + k * 2) * 0.7; };
  const near = (q, cam) => q.distanceToSquared(cam) < 300 * 300;

  const api = { docks, people, hosts, crowd, update(cam, t, dt) {
    let best = 1e18; docks.forEach((d) => { d.to(0, d.at[1], d.at[2] - 14, d.w); const q = d.w.distanceToSquared(cam); d.near = near(d.w, cam); if (q < best) { best = q; at.copy(d.w); } }); const M = voyage.mats.map((m, i) => { const e = m.elements; p.set(e[12], e[13], e[14]); const q = p.distanceToSquared(cam); if (q < best) { best = q; at.copy(p); } return !voyage.gone[i] && near(p, cam); });
    load.forEach((g, i) => { if (!g) return; g.visible = M[i]; if (g.visible) { mm.makeTranslation(-1.2, voyage.deck + (voyage.on(i, 0, 0, 11.4, t, p), 0), 11.6); g.matrix.multiplyMatrices(voyage.mats[i], mm); p.setFromMatrixPosition(g.matrix); voyage.on(i, -1.2, voyage.deck, 11.6, t, p); g.matrix.setPosition(p); g.matrixWorldNeedsUpdate = true; } });
    const dark = AIR.night.value > 0.5;
    for (const f of people) { const q = voyage.now[f.ship], m = q.n, n = G[f.ship], b = ((m % n) + n) % n, role = f.g === b ? 'on' : f.g === (b + n - 1) % n ? 'off' : 'rest', here = docks[voyage.dockOf(f.ship, q.k)], there = docks[voyage.dockOf(f.ship, (q.k + 1) % voyage.lines[f.ship].stops.length)], u = q.u;
      f.walk = f.wave = 0; f.lamp = dark && f.k % 2 ? 1 : 0; f.s = (f.small ? 0.7 : 1) * 1.12; f.show = 1; let d = here;
      if (role === 'on') { const T = u - ONT(f.k); if (T < 0) { if (!(f.show = here.near ? 1 : 0)) continue; const [x, z] = queue(here, f.k); put(f, here, x, z, 0); f.wave = u < 6 && f.k % 2 ? 1 : 0; continue; } const P = on(here, f.k); if (u < STAY && T * SPEED < long(P)) { if (!(f.show = here.near ? 1 : 0)) continue; walkIt(P, T * SPEED, o); put(f, here, o[0], o[1], o[2]); f.walk = 0.9; continue; } if (!(f.show = M[f.ship] ? 1 : 0)) continue; aboard(f, f.ship, f.k, t); if (u > STAY - 5 && u < STAY + 9) { f.yaw = voyage.yaws[f.ship] - PI / 2; f.wave = 1; } continue; }
      if (role === 'off') { const T = u - OFFT(f.k); if (T < 0) { if (!(f.show = M[f.ship] ? 1 : 0)) continue; aboard(f, f.ship, f.k, t); f.wave = f.k % 2; continue; } if (!(f.show = here.near ? 1 : 0)) continue; const P = off(here, f.k), D = long(P), a = T * SPEED; if (a < D) { walkIt(P, a, o); put(f, here, o[0], o[1], o[2]); f.walk = 0.9; if (a > D - 7) f.wave = -0.8; continue; } const h = (a - D) / SPEED, [x, z] = meet(here, f.k); put(f, here, x, z, PI + (h < 4.5 ? 0 : 0.5 * sin(t * 0.3 + f.k))); f.wave = h < 4.5 ? -1 : 0;
        // 下一班之前走回去排隊（環城船的人）
        if (n === 2) { const left = 34 - (u - 180); if (left < 24 && u > 60) { const Q = [[x, z], queue(here, f.k)], w = clamp((24 - left) * 1.4 - f.k, 0, 99); if (w < long(Q)) { walkIt(Q, w, o); put(f, here, o[0], o[1], o[2]); f.walk = 0.8; } else { const [a2, b2] = queue(here, f.k); put(f, here, a2, b2, 0); } } } continue; }
      d = there; if (!(f.show = d.near ? 1 : 0)) continue; { const [x, z] = meet(d, f.k), Q = [[x, z], queue(d, f.k)], w = u > STAY + 20 ? (u - STAY - 20 - f.k) * 1.4 : -1; if (w <= 0) put(f, d, x, z, PI + 0.5 * sin(t * 0.3 + f.k)); else if (w < long(Q)) { walkIt(Q, w, o); put(f, d, o[0], o[1], o[2]); f.walk = 0.8; } else { const [a2, b2] = queue(d, f.k); put(f, d, a2, b2, 0); } } }
    // 留在岸上的人：船來了跑過去抱，船走了揮手
    for (const f of hosts) { const d = docks[f.dock]; if (!(f.show = d.near ? 1 : 0)) continue; let u = 1e9; for (let i = 0; i < voyage.now.length; i++) { const q = voyage.now[i]; if (voyage.dockOf(i, q.k) === f.dock && q.u < u) u = q.u; } const [x, z] = meet(d, f.k), hug = u > OFFT(f.k) + (long(off(d, f.k)) - 5) / SPEED && u < OFFT(f.k) + long(off(d, f.k)) / SPEED + 4.5; f.s = (f.small ? 0.7 : 1) * 1.12; f.walk = 0; f.lamp = dark && f.k % 2 === 0 ? 1 : 0; put(f, d, x + 0.1, z - 1.05, hug || u < STAY + 10 ? 0 : 0.7 * sin(t * 0.2 + f.k * 2)); f.wave = hug ? -1 : u < 5 || (u > STAY - 3 && u < STAY + 9) ? 1 : 0; }
    crowd.update(cam, at, dt); } };
  return api;
}
void MAT;
