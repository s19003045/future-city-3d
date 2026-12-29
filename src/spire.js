// 城市：把主塔、三圈城環、塔樓、列車、無人機、兩個還在蓋的工地組起來
import * as THREE from 'three';
import { B, V, PI, TAU, AIR, MAT, lerp, rnd, pick, seed, dark } from './kit.js';
import { SPIRE, RIBS, PIT, height, parts } from './land.js';
import { tinyPerson } from './crew.js';
import { CITY } from './skin.js';
import { TOP, GAP } from './plan.js';
import { makeRings } from './ring.js';
import { makeCore, legs } from './core.js';
import { makeTowers } from './tower.js';
import { makeRooms } from './rooms.js';

const WHITE = '#eef0ee', SHADE = '#cfd5d8', ORANGE = '#f0902c', STEEL = '#d98a34', DARK = '#3a4656', BLUE = '#58d2ff';
const people = (scene, list, group) => { const [a, w] = [parts(tinyPerson(false)), parts(tinyPerson(true))]; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); for (const [g, L] of [[a, list.filter((p) => !p[4])], [w, list.filter((p) => p[4])]]) { if (!L.length) continue; const M = new THREE.InstancedMesh(g[0].geo, MAT.toon, L.length); L.forEach(([x, y, z, r, , s = 1], i) => M.setMatrixAt(i, m.compose(V(x, y, z), q.setFromEuler(e.set(0, r, 0)), V(s, s, s)))); M.computeBoundingBox(); M.computeBoundingSphere(); (group ?? scene).add(M); } };

// ---- 工地機具 ----
const tracks = (b, w = 1) => { for (const s of [-1, 1]) b.box(1.1, 1.3, 6, DARK, s * 1.9 * w, 0, 0, { r: 0.5 }); b.box(4.2 * w, 0.8, 4.4, ORANGE, 0, 1.2, 0, { r: 0.2 }); };
const digger = (b, tip = 1) => { b.line(1.4); tracks(b); b.box(3.8, 1.9, 4.6, WHITE, 0, 2, -0.4, { r: 0.45 }).box(1.7, 2.1, 2, '#8fd0ee', -1, 2.4, 1.3, { r: 0.35 }).box(3.9, 0.5, 4.7, ORANGE, 0, 2, -0.4, { r: 0.2 }); b.tube([[0.9, 3, 1], [0.9, 8.5, 2.6], [0.9, 12 * tip, 6]], 0.62, ORANGE, { seg: 8, tube: 7 }).tube([[0.9, 12 * tip, 6], [0.9, 11.4 * tip, 9.4], [0.9, 7.6 * tip, 11.4]], 0.46, ORANGE, { seg: 8, tube: 7 }).ball(0.95, WHITE, 0.9, 12 * tip, 6, { seg: 9 }).cyl(1.1, 0.7, 1.6, DARK, 0.9, 6 * tip, 11.6, { seg: 9 }); };
const drill = (b) => { b.line(1.4); tracks(b, 1.1); b.box(4, 2.2, 3.6, WHITE, 0, 2, -1.2, { r: 0.45 }).box(1.8, 1.8, 1.6, '#8fd0ee', -1.1, 2.4, 1, { r: 0.35 }).box(1.7, 17, 1.7, ORANGE, 0.9, 1.6, 3, { r: 0.2 }).cyl(0.55, 0.55, 15, DARK, 0.9, 1, 4.4, { seg: 9 }).box(2.3, 1.7, 2.6, WHITE, 0.9, 10, 3.6, { r: 0.4 }).box(2.1, 0.6, 2.1, DARK, 0.9, 18.4, 3.1, { r: 0.2 }); };
const yard = (b, R) => { b.line(1.2).lathe([[R + 0.4, -3], [R + 0.4, 0.2], [R, 0.5], [0, 0.5]], '#b9a68c', 0, 0, 0, { seg: 46 }).line(0).ring(R * 0.93, 0.16, '#e8b23c', 0, 0.55, 0, { rx: PI / 2, seg: 60, tube: 4 }); };
const portal = (b, r) => { b.line(1.2).lathe([[r * 1.08, 0.5], [r, 1.1], [r * 0.8, 1.1], [r * 0.8, -0.5]], SHADE, 0, 0, 0, { seg: 40 }).line(0).cyl(r * 0.8, r * 0.8, 0.1, '#16242f', 0, 0.55, 0, { seg: 30 }).use('glow').ring(r * 0.88, 0.3, BLUE, 0, 1.15, 0, { rx: PI / 2, seg: 44, tube: 5 }).ring(r * 0.5, 0.14, '#3aa8e8', 0, 0.75, 0, { rx: PI / 2, seg: 36, tube: 4 }).use('toon'); };
const HALO = (c, k) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: AIR.time, night: AIR.night, c: { value: new THREE.Color(c) }, k: { value: k } }, vertexShader: 'varying vec2 q; varying vec3 n, e; void main(){ q = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalMatrix * normal; e = -p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform vec3 c; uniform float k, t, night; varying vec2 q; varying vec3 n, e; void main(){ float f = abs(dot(normalize(n), normalize(e))); gl_FragColor = vec4(c * pow(f, 2.4) * k * (0.9 + 0.1 * sin(t * 3.0)) * (0.75 + night * 0.4) * smoothstep(1.0, 0.55, q.y), 1.0); }' });

export function makeSpire(scene) {
  const G = new THREE.Group(); CITY.decompose(G.position, G.quaternion, G.scale); scene.add(G); G.updateMatrixWorld(true);
  const rings = makeRings(scene, G), core = makeCore(scene, G, HALO), towers = makeTowers(scene), rooms = makeRooms(scene), T0 = GAP.a + GAP.half, TL = TAU - GAP.half * 2;
  { const b = B(); b.at(4, 0.5, 31, 1.45, (b) => { b.use('city').line(1.2).box(3, 1.1, 5.6, ORANGE, 0, 0.7, 0, { r: 0.3 }).box(2.8, 1.6, 2.2, WHITE, 0, 1.8, 1.3, { r: 0.4 }).box(2.86, 0.8, 1.7, '#7cc4e8', 0, 2.2, 1.5, { r: 0.2 }); for (const s of [-1, 1]) for (const z of [-1.8, 1.8]) b.cyl(0.8, 0.8, 0.7, DARK, s * 1.35 + 0.35, 0.8, z, { rz: PI / 2, seg: 12 }); }); G.add(b.build()); }

  // 無人機
  const n = 30, drone = B().line(0); drone.box(1.7, 0.8, 1.7, WHITE, 0, 0, 0, { r: 0.3 }); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) drone.box(1.6, 0.16, 0.24, DARK, x * 1.1, 0.5, z * 1.1, { ry: -x * z * PI / 4 }).cyl(0.95, 0.95, 0.14, '#b9c6cf', x * 1.8, 0.62, z * 1.8, { seg: 9 }); drone.use('glow').ball(0.55, BLUE, 0, -0.25, 0, { seg: 7 }); const DM = parts(drone).map(({ geo, mat }) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; G.add(m); return m; }), dm = new THREE.Matrix4(), dq = new THREE.Quaternion(), de = new THREE.Euler(), dp = V(), ds = V(1, 1, 1);

  // 高架列車
  const line = new THREE.CatmullRomCurve3([[62 - 11, -196 + 11], [62 - 16, -196 + 16], [62 - 21, -196 + 21], [24, -180], [10, -204], [4, -244], [16, -300], [52, -370], [110, -450], [180, -520]].map(([x, z], i) => V(x, SPIRE.y + [5.6, 5.6, 6, 9.4, 12.6, 14.4, 15.3, 16.2, 17.1, 18, 19][i], z))), v = B(); v.line(0.8).use('panel'); { const n = 120, P = []; for (let i = 0; i <= n; i++) { const p = line.getPointAt(i / n), t = line.getTangentAt(i / n); P.push([p, V(t.z, 0, -t.x).normalize()]); } for (const [w0, w1, y0, y1, c] of [[-2.6, 2.6, 0, 0, WHITE], [2.6, 2.6, 0, -1.6, SHADE], [-2.6, -2.6, -1.6, 0, SHADE], [2.6, -2.6, -1.6, -1.6, dark(SHADE, 0.7)]]) for (let i = 0; i < n; i++) { const f = ([p, s], w, y) => [p.x + s.x * w, p.y + y, p.z + s.z * w]; v.quad(f(P[i], w0, y0), f(P[i], w1, y1), f(P[i + 1], w1, y1), f(P[i + 1], w0, y0), c); } v.use('glow').line(0).tube(P.filter((_, i) => i % 3 === 0).map(([p]) => [p.x, p.y + 0.15, p.z]), 0.3, BLUE, { seg: 120, tube: 4 }).use('panel').line(1.2); const len = line.getLength(); for (let d = 34; d < len - 10; d += 24) { const p = line.getPointAt(d / len), y = height(p.x, p.z) - 2; v.cyl(1.3, 1.7, p.y - 1.4 - y, WHITE, p.x, y, p.z, { seg: 12 }).box(6, 1.4, 3, WHITE, p.x, p.y - 2.8, p.z, { r: 0.4 }); } } scene.add(v.build({ cast: false }));
  const car = B(); car.line(1.2).add(new THREE.CapsuleGeometry(1.7, 8, 6, 14), WHITE, 0, 2, 0, { rx: PI / 2, scale: [1.1, 1, 1] }).line(0).box(3.86, 0.9, 7.6, '#2d6da8', 0, 2, 0, { r: 0.3 }).use('glow').box(3.9, 0.16, 8.4, BLUE, 0, 1.3, 0); const trains = [0, 1, 2, 3, 4, 5].map(() => { const g = car.parts.length ? car.build({ cast: false }) : cars.clone(); scene.add(g); return (cars = g); }); 

  // ---- 兩個還在蓋的工地 ----
  const site = (o, ry, f) => { const g = new THREE.Group(), b = B(); g.position.set(o.x, o.y, o.z); g.rotation.y = ry; f(b); g.add(b.build()); scene.add(g); g.updateMatrixWorld(true); return g; };
  const rs = site(RIBS, 0.15, (b) => { yard(b, 22); portal(b, 9); legs(b, 0.56, 0.68); for (const [y, r] of [[20, 13.5], [36, 9.5]]) for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2; b.at(Math.cos(a) * r, y, Math.sin(a) * r, -a, (b) => { b.line(1.2).box(6, 0.6, 6, ORANGE, 0, 0, 0, { r: 0.1 }); b.line(0); for (const s of [-1, 1]) b.box(6, 0.16, 0.16, STEEL, 0, 1.6, s * 2.9).box(0.16, 0.16, 6, STEEL, s * 2.9, 1.6, 0); }); } b.at(-15, 0.5, 11, 2.2, (b) => digger(b, 1.5)); b.at(15, 0.5, 12, -2.4, (b) => digger(b, 1)); b.at(4, 40, 0, 1.2, (b) => digger(b, 0.8)); });
  const ps = site(PIT, 0.3, (b) => { yard(b, 12.6); portal(b, 5.2); b.at(-6.6, 0.5, -1.6, 1.35, (b) => drill(b), 0.78); b.at(7.6, 0.5, -5, -2.2, (b) => digger(b, 0.8), 0.62); });
  seed(23); for (const [g, R, n, r0] of [[rs, 21, 26, 10], [ps, 12, 13, 6.4]]) people(g, Array.from({ length: n }, () => { const a = rnd(TAU), r = rnd(r0, R - 1); return [Math.sin(a) * r, 0.5, Math.cos(a) * r, rnd(TAU), false, g === ps ? 0.85 : 1]; }));

  const cp = V(), ct = V(), L = line.getLength(); return { group: G, rings, core, towers, rooms, update(t, dt, cam) {
    rings.update(t, dt); core.update(t, dt); towers.update(t, dt);
    for (let i = 0; i < n; i++) { const k = i / n, a = T0 + k * TL + Math.sin(t * 0.09 + i) * 0.05 + t * 0.012, r = TOP.R + 19 + (i % 3) * 5 + Math.sin(i * 7 + t * 0.4) * 1.5; dp.set(Math.sin(a) * r, TOP.y + 5 + ((i * 5) % 7) * 2.2 + Math.sin(t * 1.3 + i * 2) * 0.8 - (i % 4 === 0 ? 14 : 0), Math.cos(a) * r); dm.compose(dp, dq.setFromEuler(de.set(0.14, a + PI / 2, Math.sin(t + i) * 0.1)), ds); for (const m of DM) m.setMatrixAt(i, dm); } for (const m of DM) m.instanceMatrix.needsUpdate = true;
    trains.forEach((g, i) => { const back = i >= 3, u = (((back ? 0.55 : 0) + t * 0.012 + ((i % 3) * 10.8) / L) % 1); line.getPointAt(u, cp); line.getTangentAt(u, ct); g.position.copy(cp); g.rotation.y = Math.atan2(ct.x, ct.z); g.updateMatrixWorld(true); });
  } };
}
let cars = null;
