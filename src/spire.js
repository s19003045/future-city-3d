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
import { makeBloom } from './bloom.js';
import { makeVine } from './vine.js';
import { makeGather } from './gather.js';

const WHITE = '#eef0ee', SHADE = '#cfd5d8', ORANGE = '#f0902c', STEEL = '#d98a34', DARK = '#3a4656', BLUE = '#58d2ff';
const people = (scene, list, group) => { const [a, w] = [parts(tinyPerson(false)), parts(tinyPerson(true))]; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); for (const [g, L] of [[a, list.filter((p) => !p[4])], [w, list.filter((p) => p[4])]]) { if (!L.length) continue; const M = new THREE.InstancedMesh(g[0].geo, MAT.toon, L.length); L.forEach(([x, y, z, r, , s = 1], i) => M.setMatrixAt(i, m.compose(V(x, y, z), q.setFromEuler(e.set(0, r, 0)), V(s, s, s)))); M.computeBoundingBox(); M.computeBoundingSphere(); (group ?? scene).add(M); } };

// ---- 工地的幫手：向動物學的機器。大象用鼻子疊牆，長頸鹿把線送到高處，烏龜載東西。腳軟軟的，不會壓壞土 ----
const EAR = '#ffb978', SKINC = '#f3ede2', TOE = '#d8cbb8';
const elephant = (b, up = 1) => { b.line(1.4); for (const x of [-1.5, 1.5]) for (const z of [-2, 1.7]) b.cyl(0.95, 1.05, 3.2, SKINC, x, 0, z, { seg: 14 }).cyl(1.1, 1.15, 0.4, TOE, x, 0, z, { seg: 14 }); b.ball(2.9, SKINC, 0, 4.4, -0.3, { seg: 20, scale: [1, 0.86, 1.28] }).ball(2.0, SKINC, 0, 5.8, 3.6, { seg: 18 }); for (const s of [-1, 1]) b.ball(1.9, EAR, s * 2.1, 5.9, 2.9, { seg: 16, scale: [0.95, 1.1, 0.22], ry: s * 0.5 }).ball(0.26, '#22303c', s * 0.95, 6.3, 5.25, { seg: 8 }); b.tube(up > 1.2 ? [[0, 5.4, 5.2], [0, 5.2, 7.2], [0.2, 8, 8.6], [0.3, 11.5 * up * 0.8, 8.8], [0.2, 12.6 * up * 0.8, 10.4]] : [[0, 5.4, 5.2], [0, 4.6, 6.9], [0, 2.2, 7.7], [0.1, 1.5, 9.4]], 0.6, SKINC, { seg: 16, tube: 9 }); const e = up > 1.2 ? [0.2, 12.6 * up * 0.8, 10.9] : [0.1, 1.6, 10]; b.line(0).use('glow').ball(0.75, '#8fffd8', ...e, { seg: 10 }).use('toon').line(1).box(3.3, 0.5, 3.4, '#f0a94a', 0, 6.7, -0.8, { r: 0.2 }); for (const [x, z] of [[-0.9, -1.6], [0.9, -1.4], [0, 0.1], [-0.8, 0.3], [1, 0.4]]) b.line(0).leaves(2, 0.4, 0.7, ['#5aa838', '#86c548'], x, 7.6, z); b.line(0).tube([[0, 5, -3.8], [0.3, 3.8, -4.7], [0.1, 2.8, -4.6]], 0.16, TOE, { seg: 6, tube: 5 }); };
const giraffe = (b) => { const SP = '#f0a94a'; b.line(1.4); for (const x of [-0.95, 0.95]) for (const z of [-1.7, 1.3]) b.cyl(0.4, 0.5, 6.4, SKINC, x, 0, z, { seg: 10 }).cyl(0.62, 0.66, 0.5, TOE, x, 0, z, { seg: 10 }); b.ball(1.9, SKINC, 0, 7.2, -0.2, { seg: 16, scale: [1, 0.86, 1.36] }).tube([[0, 7.6, 1.6], [0, 11, 2.9], [0, 15.5, 3.5], [0, 19, 3.9]], 0.72, SKINC, { seg: 12, tube: 11 }).ball(1.15, SKINC, 0, 19.7, 4.6, { seg: 14, scale: [0.85, 0.85, 1.5] }); b.line(0); for (let i = 0; i < 9; i++) b.ball(0.5, SP, (i % 2 ? 1 : -1) * 0.42, 9.2 + i * 1.12, 2.3 + i * 0.2 + 0.2, { seg: 8, scale: [0.6, 0.8, 0.6] }); for (let i = 0; i < 7; i++) b.ball(0.62, SP, (i % 2 ? 1 : -1) * 1.45, 7 + (i % 3) * 0.5, -1.9 + i * 0.55, { seg: 8, scale: [0.35, 0.8, 0.8] }); for (const s of [-1, 1]) b.line(0.8).cyl(0.13, 0.13, 1, SP, s * 0.42, 20.4, 4.1, { seg: 7 }).ball(0.26, '#8a5c3a', s * 0.42, 21.5, 4.1, { seg: 7 }).ball(0.55, SKINC, s * 1.05, 20.2, 3.9, { seg: 9, scale: [1, 0.45, 0.6], rz: s * 0.4 }).line(0).ball(0.2, '#22303c', s * 0.82, 20, 5.3, { seg: 7 }); b.use('glow').tube([[0, 19.3, 6.2], [0, 9, 6.4], [0, 0.6, 6.4]], 0.14, '#8fffd8', { seg: 4, tube: 5 }).ball(0.6, '#8fffd8', 0, 0.9, 6.4, { seg: 9 }).use('toon'); };
const turtle = (b) => { b.line(1.1); for (const s of [-1, 1]) for (const z of [-1.5, 1.4]) b.ball(0.7, SKINC, s * 1.7, 0.5, z, { seg: 10, scale: [1, 0.7, 1.2] }); b.ball(2.3, '#8fb87a', 0, 0.9, 0, { seg: 18, scale: [1, 0.72, 1.2] }).ball(0.85, SKINC, 0, 1.3, 3.2, { seg: 12 }).line(0); for (const s of [-1, 1]) b.ball(0.14, '#22303c', s * 0.42, 1.6, 3.85, { seg: 6 }); b.line(0.9).box(1.9, 1, 1.6, '#c98f55', 0, 2.3, -0.2, { r: 0.12 }).line(0).leaves(4, 0.6, 0.55, ['#5aa838', '#86c548', '#f39ab8'], 0, 3.7, -0.2); };
const yard = (b, R) => { b.line(1.2).lathe([[R + 0.4, -3], [R + 0.4, 0.2], [R, 0.5], [0, 0.5]], '#b9a68c', 0, 0, 0, { seg: 46 }).line(0).ring(R * 0.93, 0.16, '#e8b23c', 0, 0.55, 0, { rx: PI / 2, seg: 60, tube: 4 }); };
const portal = (b, r) => { b.line(1.2).lathe([[r * 1.08, 0.5], [r, 1.1], [r * 0.8, 1.1], [r * 0.8, -0.5]], SHADE, 0, 0, 0, { seg: 40 }).line(0).cyl(r * 0.8, r * 0.8, 0.1, '#16242f', 0, 0.55, 0, { seg: 30 }).use('glow').ring(r * 0.88, 0.3, BLUE, 0, 1.15, 0, { rx: PI / 2, seg: 44, tube: 5 }).ring(r * 0.5, 0.14, '#3aa8e8', 0, 0.75, 0, { rx: PI / 2, seg: 36, tube: 4 }).use('toon'); };
const HALO = (c, k) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: AIR.time, night: AIR.night, greet: AIR.greet, c: { value: new THREE.Color(c) }, k: { value: k } }, vertexShader: 'varying vec2 q; varying vec3 n, e; void main(){ q = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalMatrix * normal; e = -p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform vec3 c; uniform float k, t, night, greet; varying vec2 q; varying vec3 n, e; void main(){ float f = abs(dot(normalize(n), normalize(e))); gl_FragColor = vec4(c * pow(f, 2.4) * k * (0.9 + 0.1 * sin(t * 3.0)) * (0.75 - night * 0.42 + greet * (1.1 + night * 0.4)) * smoothstep(1.0, 0.55, q.y) * mix(0.3, 1.0, smoothstep(8.0, 60.0, length(e))), 1.0); }' });

export function makeSpire(scene) {
  const G = new THREE.Group(); CITY.decompose(G.position, G.quaternion, G.scale); scene.add(G); G.updateMatrixWorld(true);
  const rings = makeRings(scene, G), core = makeCore(scene, G, HALO), towers = makeTowers(scene), rooms = makeRooms(scene), bloom = makeBloom(scene, G), vine = makeVine(scene), gather = makeGather(scene, G);
  { const b = B(); b.at(4, 0.5, 31, 1.45, (b) => turtle(b)); b.at(-7, 0.5, 30, 1.2, (b) => turtle(b), 0.7); G.add(b.build()); }

  // ---- 兩個還在蓋的工地 ----
  const site = (o, ry, f) => { const g = new THREE.Group(), b = B(); g.position.set(o.x, o.y, o.z); g.rotation.y = ry; f(b); g.add(b.build()); scene.add(g); g.updateMatrixWorld(true); return g; };
  const rs = site(RIBS, 0.15, (b) => { yard(b, 22); portal(b, 9); legs(b, 0.56, 0.68); for (const [y, r] of [[20, 13.5], [36, 9.5]]) for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2; b.at(Math.cos(a) * r, y, Math.sin(a) * r, -a, (b) => { b.line(1.2).box(6, 0.6, 6, ORANGE, 0, 0, 0, { r: 0.1 }); b.line(0); for (const s of [-1, 1]) b.box(6, 0.16, 0.16, STEEL, 0, 1.6, s * 2.9).box(0.16, 0.16, 6, STEEL, s * 2.9, 1.6, 0); }); } b.at(-15, 0.5, 11, 2.2, (b) => elephant(b, 1.5)); b.at(15, 0.5, 12, -2.4, (b) => elephant(b, 1)); b.at(4, 40, 0, 1.2, (b) => elephant(b, 1), 0.6); });
  const ps = site(PIT, 0.3, (b) => { yard(b, 12.6); portal(b, 5.2); b.at(-6.6, 0.5, -1.6, 1.35, (b) => giraffe(b), 0.9); b.at(7.6, 0.5, -5, -2.2, (b) => elephant(b, 1), 0.66); });
  seed(23); for (const [g, R, n, r0] of [[rs, 21, 26, 10], [ps, 12, 13, 6.4]]) people(g, Array.from({ length: n }, () => { const a = rnd(TAU), r = rnd(r0, R - 1); return [Math.sin(a) * r, 0.5, Math.cos(a) * r, rnd(TAU), false, g === ps ? 0.85 : 1]; }));

  return { group: G, rings, core, towers, rooms, bloom, vine, gather, update(t, dt) {
    rings.update(t, dt); core.update(t, dt); towers.update(t, dt); bloom.update(dt); vine.update(t); gather.update(t, dt);
  } };
}
