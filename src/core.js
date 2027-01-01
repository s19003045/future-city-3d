// 主塔：四支弧形支柱和抓住岩盤的根、城市的心（一顆活的種子）、花園平台
import * as THREE from 'three';
import { B, V, PI, TAU, AIR, clamp, lerp, ease, seed, dark, mixc, sheet, inkCity } from './kit.js';
import { DECK } from './plan.js';
import { CREAM, PALE, GREY, IRON, ORANGE, WOOD, OAK, CYAN, LEAF, plant, palm, tree, rail, pipe, leafy } from './props.js';
import { grid } from './ring.js';
import { limb } from './grown.js';
import { parts } from './land.js';
import * as N from './nest.js';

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
// 塔柱的根：往四面抓住岩盤，再往下鑽
function roots(b) {
  const BARK = (x, y, z) => mixc('#dccbb0', '#86a85a', clamp(0.55 - y * 0.16 + 0.4 * sin(x * 1.3 + z * 1.9)) * 0.8);
  b.use('city').line(1); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2, L = 5.4 + 1.5 * sin(i * 2.3), k = 0.9 + 0.3 * (i % 2); limb(b, [[-0.6 + sin(a) * 1.5, 5.4 + (i % 3) * 0.9, cos(a) * 1.9], [sin(a) * 2.7, 2.6, cos(a) * 3.0], [sin(a) * L * 0.72, 0.9, cos(a) * L * 0.72], [sin(a + 0.12) * L, 0.1, cos(a + 0.12) * L], [sin(a + 0.2) * (L + 1.1), -1.4, cos(a + 0.2) * (L + 1.1)]], k, 0.24, BARK, { seg: 15, tube: 8 }); }
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.5, r = 4.4 + 1.6 * (i % 2); plant(b, sin(a) * r, 0.1, cos(a) * r, 0.9, 9); } b.use('glow').line(0); for (let i = 0; i < 6; i++) { const a = i * 1.05; b.ball(0.13, i % 2 ? '#8fffe0' : '#ffe0a0', sin(a) * 3.4, 1.6, cos(a) * 3.4, { seg: 6 }); } b.use('city');
}
// 城市的心：一顆活的種子。光從根裡吸上來，慢慢地一呼一吸
const SEED = [[0, -4.9], [0.9, -4.75], [2.2, -4.0], [3.4, -2.5], [3.95, -0.6], [3.8, 1.1], [3.1, 2.7], [2.0, 4.1], [1.0, 5.1], [0.5, 5.8]];
const seedSkin = () => new THREE.ShaderMaterial({ uniforms: { t: AIR.time, night: AIR.night, greet: AIR.greet, open: { value: 0 } }, vertexShader: 'uniform float t; varying vec3 n, e, p; void main(){ p = position; float k = 1.0 + 0.022 * sin(t * 0.52); vec4 q = modelViewMatrix * vec4(position * vec3(k, 1.0, k), 1.0); n = normalMatrix * normal; e = -q.xyz; gl_Position = projectionMatrix * q; }',
  fragmentShader: `uniform float t, night, greet, open; varying vec3 n, e, p; void main(){ float f = 1.0 - abs(dot(normalize(n), normalize(e))), a = atan(p.x, p.z) * 1.2732395, h = (p.y + 5.0) / 11.0, in1 = 0.5 + 0.5 * sin(t * 0.52);
    float u = abs(fract(a + 0.1 * sin(p.y * 1.3)) - 0.5), w = fwidth(a) * 1.5 + 0.015, main1 = smoothstep(0.05 + w, 0.015, u), b = abs(fract(p.y * 0.62 - u * 1.9 + 0.2) - 0.5), side = smoothstep(0.07 + fwidth(p.y * 0.62), 0.01, b) * 0.55, vein = max(main1, side);
    float run = smoothstep(0.55, 1.0, sin(p.y * 0.9 - t * 1.05 + 0.6 * sin(a * 3.0)) * 0.5 + 0.5); vec3 body = mix(vec3(1.0, 0.62, 0.36), vec3(1.0, 0.86, 0.56), smoothstep(0.05, 0.6, h)); body = mix(body, vec3(0.72, 0.96, 0.84), smoothstep(0.62, 1.0, h));
    vec3 c = body * (0.66 + 0.16 * in1 + 0.16 * open) + vec3(1.0, 0.82, 0.5) * pow(1.0 - f, 2.0) * (0.2 + 0.16 * in1); c = mix(c, vec3(1.0, 0.97, 0.82) * 1.15, vein * (0.3 + 0.6 * run)); c += vec3(0.35, 0.75, 0.7) * f * f * 0.5; gl_FragColor = vec4(c * vec3(0.8, 0.66, 0.5) * (1.0 + greet * 0.5 - night * 0.1), 1.0); }` });
// 托住種子的根和從四支塔柱伸過來的枝
function cradle(b, y1) {
  const at = (r, a, y) => [sin(a) * r, y, cos(a) * r + 2], C = ['#b98a55', '#a9905c', '#c49a62']; b.use('room').line(1); // room：底下照不到太陽，用種子自己的光
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.25, tw = 0.75; limb(b, [at(6.6 + 0.5 * (i % 2), a - 0.3, y1 - 0.25), at(5.0, a - 0.05, y1 + 0.7), at(3.3, a + 0.2, y1 + 2.3), at(3.5, a + tw * 0.75, y1 + 4.4), at(4.25, a + tw, y1 + 6.4 + (i % 3) * 0.7)], 0.62, 0.12, C[i % 3], { seg: 18, tube: 8 }); }
  for (let j = 0; j < 4; j++) { b.use('room'); const a = PI / 4 + j * H, A0 = (r, d, y) => [sin(a + d) * r, y, cos(a + d) * r]; limb(b.line(0.8), [A0(18.4, 0, 21.4), A0(13.5, 0.06, 19.4), A0(9, -0.05, 20.6), [sin(a) * 4.3, 21.2, cos(a) * 4.3 + 2]], 0.66, 0.24, C[j % 3], { seg: 16, tube: 8 }); pipe(b, [A0(18.4, 0.02, 20.5), A0(13.5, 0.1, 18.8), A0(9, 0, 19.9), [sin(a + 0.1) * 4.2, 20.2, cos(a + 0.1) * 4.2 + 2]], 0.16, '#ffd27a', 'flow', 20); for (let k = 0; k < 7; k++) { const u = 0.15 + k * 0.11, r = lerp(18, 5.4, u); leafy(b.use('tleaf').line(0), sin(a) * r, lerp(21.2, 20.6, u) - 0.9 * sin(u * PI), cos(a) * r, a + (k % 2 ? 1.2 : -1.2), -0.3, 1.5, 0.34, LEAF[k % 4], 0.5); } b.use('city'); }
  // 底下一圈苔、蕨和會發光的小菇
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 2.6 + (i % 4) * 0.95, [x, , z] = at(r, a, 0); if (i % 3) { b.use('room'); b.out = false; plant(b, x, y1, z, 0.9 + (i % 2) * 0.35, 10); b.out = true; } else { b.use('room').line(0.4); N.cap(b, x, y1, z, ['#e8a878', '#e8a0b0', '#8fc0b0'][(i / 3) % 3 | 0], 0.8); b.use('glow').line(0).ball(0.09, '#ffe7a0', x, y1 + 0.34, z + 0.2, { seg: 5 }); } b.use('city'); }
}

export function makeCore(scene, G, HALO) {
  seed(909); const b = B(); b.out = true; legs(b); for (let j = 0; j < 4; j++) b.at(sin(PI / 4 + j * H) * 28.4, 0.4, cos(PI / 4 + j * H) * 28.4, PI / 4 + j * H - H, (b) => roots(b));
  // 地面和底座
  b.use('city').line(1).lathe([[36.4, -3], [36.4, 0.15], [36, 0.5], [0, 0.5]], '#cdbb9c', 0, 0, 0, { seg: 64 }).line(0); for (const [r, w, c] of [[33.4, 0.3, ORANGE], [23.6, 0.22, PALE]]) b.ring(r, w, c, 0, 0.42, 0, { rx: H, seg: 72, tube: 4 });
  b.line(1.1).use('panel').lathe([[20.4, 0.5], [20.4, 1.5], [19.8, 1.9], [19.8, 2.3]], GREY, 0, 0, 0, { seg: 56 }).lathe([[19.8, 5.7], [19.8, 7], [18.6, 7.9], [17.6, 9.4], [17.9, 9.8], [17.9, 10.4]], CREAM, 0, 0, 0, { seg: 56 }).use('pane').line(0).lathe([[19.55, 2.3], [19.55, 5.7]], '#8fc8e8', 0, 0, 0, { seg: 56 }).use('city');
  for (let i = 0; i < 28; i++) { const a = ((i + 0.5) / 28) * TAU; b.line(0.6).box(0.55, 3.8, 0.7, IRON, sin(a) * 19.6, 2.1, cos(a) * 19.6, { r: 0.1, ry: a }); } b.line(0).use('glow').ring(18.35, 0.12, CYAN, 0, 8.1, 0, { rx: H, seg: 72, tube: 5 }).use('city');
  // 一圈菇燈、三扇門
  for (let i = 0; i < 9; i++) { const a = 1.9 + i * 0.3, x = sin(a) * 21.8, z = cos(a) * 21.8, k = 0.8 + 0.3 * (i % 3); b.line(0.7).lathe([[0.3 * k, 0], [0.16 * k, 0.8 * k], [0.2 * k, 1.7 * k]], '#f3ead6', x, 0.5, z, { seg: 9 }).lathe([[0.2 * k, 1.62 * k], [0.95 * k, 1.6 * k], [0.8 * k, 2.05 * k], [0.36 * k, 2.32 * k], [0, 2.38 * k]], ['#e8a878', '#e8a0b0', '#9cc4a0'][i % 3], x, 0.5, z, { seg: 14 }).line(0).use('glow').ring(0.62 * k, 0.05, '#ffe7a0', x, 0.5 + 1.58 * k, z, { rx: H, seg: 16, tube: 4 }).use('city'); plant(b, x + 1, 0.5, z, 0.7, 8); }
  for (const a of [0.22, -0.02 + PI, -H]) b.at(sin(a) * 20.3, 0.5, cos(a) * 20.3, a, (b) => { b.line(1).box(4.4, 4.9, 1.6, CREAM, 0, 0, 0, { r: 0.4 }).box(3, 3.7, 1.9, '#7f8894', 0, 0, 0, { r: 0.25 }).line(0.4).box(0.1, 3.4, 2, IRON, 0, 0.1, 0).line(0).use('glow').box(3.4, 0.18, 0.1, CYAN, 0, 4.1, 0.85).use('city'); });
  // 隧道口：列車從這裡進塔
  b.at(sin(-0.494) * 20, 0, cos(-0.494) * 20, -0.494, (b) => b.line(1).box(8.4, 8.4, 3, CREAM, 0, 1.2, 0, { r: 1.2, seg: 3 }).line(0).box(6.4, 6, 3.1, '#18222c', 0, 3.3, 0.06, { r: 0.8, seg: 3 }));
  // 核心平台：木地板、黃欄杆、控制台
  const y1 = DECK[1].y, y2 = DECK[2].y; b.line(0).cyl(17.4, 17.4, 0.1, WOOD, 0, y1 - 0.1, 0, { seg: 56 }); for (let i = -14; i <= 14; i++) { const x = i * 1.18, w = Math.sqrt(17.2 ** 2 - x * x); b.box(0.05, 0.012, w * 2, dark(OAK, 0.8), x, y1, 0); } b.line(0.8).ring(17.4, 0.28, PALE, 0, y1 - 0.12, 0, { rx: H, seg: 60, tube: 6 }); rail(b, Array.from({ length: 41 }, (_, i) => { const a = (i / 40) * TAU; return [sin(a) * 17, y1 + 0.05, cos(a) * 17]; }), 1.1, ORANGE);
  for (const a of [0.62, -0.62]) b.at(sin(a) * 12.6, y1, cos(a) * 12.6 + 0.6, a + PI, (b) => { N.ledge(b, 0, 0, 0, 2.9, 0.8); N.routeLeaf(b, 0, 1.0, -0.3, 2.3, 1.15); b.use('city'); }); for (const a of [2.2, 2.7, 3.6, 4.1]) { const x = sin(a) * 14.6, z = cos(a) * 14.6; b.line(0.6).lathe([[1.15, 0], [1.0, 0.32], [0.6, 0.5], [0, 0.55]], '#7fa058', x, y1, z, { seg: 16 }); tree(b, x, y1 + 0.3, z, 1.15, undefined, true); b.use('city'); }
  cradle(b, y1);
  // 花園平台：中間讓光束穿過去
  b.line(1).lathe([[2.6, y2 - 1.6], [6, y2 - 2.1], [10.6, y2 - 1.1], [11.4, y2 - 0.5], [11.4, y2], [2.6, y2]], CREAM, 0, 0, 0, { seg: 48 }).line(0).lathe([[11, y2 + 0.02], [2.7, y2 + 0.02]], WOOD, 0, 0, 0, { seg: 48 }); rail(b, Array.from({ length: 31 }, (_, i) => { const a = (i / 30) * TAU; return [sin(a) * 11, y2, cos(a) * 11]; }), 1.1, ORANGE); b.line(0.8).ring(2.6, 0.24, PALE, 0, y2 + 0.1, 0, { rx: H, seg: 32, tube: 7 }).use('dome').line(0).cyl(2.4, 2.4, 3.4, '#a8ecff', 0, y2, 0, { seg: 28, open: true }).use('city').line(0.6).ring(2.4, 0.1, PALE, 0, y2 + 3.4, 0, { rx: H, seg: 32, tube: 6 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.5, x = sin(a) * 8.9, z = cos(a) * 8.9; b.use('city').line(0.7).box(2.3, 0.6, 1.4, PALE, x, y2, z, { r: 0.15, ry: a }).line(0).box(2, 0.05, 1.1, '#5c3b22', x, y2 + 0.57, z, { ry: a }); for (let k = -1; k <= 1; k++) plant(b, x + cos(a) * k * 0.7, y2 + 0.55, z - sin(a) * k * 0.7, 0.75, 12); if (i % 2) palm(b, x, y2 + 0.5, z, 1.3); else tree(b, x, y2 + 0.5, z, 1.1, undefined, true); } b.use('city');
  // 側面陽台
  b.at(sin(1.2) * 9.2, 38, cos(1.2) * 9.2, 1.2, (b) => { b.line(1).box(5, 0.5, 3.4, CREAM, 0, -0.5, 1.2, { r: 0.15 }).line(0).box(4.7, 0.04, 3.1, WOOD, 0, 0, 1.2); rail(b, [[-2.4, 0, 0], [-2.4, 0, 2.8], [0, 0, 2.8], [2.4, 0, 2.8], [2.4, 0, 0]], 1.05); });
  // 光束
  b.line(0).use('glow').cyl(0.2, 0.2, 9, '#d8f8ff', 0, 23.4, 0, { seg: 10 }).cyl(1.05, 0.2, 14, '#c8f4ff', 0, 32.4, 0, { seg: 14 }).cyl(1.05, 1.05, 78, '#c8f4ff', 0, 46.4, 0, { seg: 14 }).cyl(0.45, 0.45, 300, '#a8ecff', 0, 122, 0, { seg: 8 }).use('city'); for (const [y, r] of [[74, 9.6], [101, 6.6]]) b.line(0.9).ring(r, 0.42, GREY, 0, y, 0, { rx: H, seg: 60, tube: 8 }).line(0).use('glow').ring(r + 0.3, 0.15, CYAN, 0, y - 0.35, 0, { rx: H, seg: 60, tube: 5 }).use('city');
  // 地面上的圓頂小屋
  for (const [x, z, r] of [[24, 20, 3.8], [29.5, 11.5, 2.9]]) b.line(1.1).use('pane').cyl(r, r, 2.6, '#8fc8e8', x, 0.5, z, { seg: 26 }).use('panel').lathe([[r + 0.45, 3.0], [r + 0.45, 3.7], [r * 0.72, 4.8], [0, 5.1]], CREAM, x, 0, z, { seg: 26 }).use('city').line(0).cyl(r * 0.5, r * 0.5, 0.3, '#2456a6', x, 4.8, z, { seg: 20 });
  G.add(b.build({ cell: 26 }));

  // 種子和六片萼：平常抱著，想看的時候張開
  const at = V(0, 18.8, 2), heart = new THREE.Mesh(new THREE.LatheGeometry(SEED.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.01), y)), 36), seedSkin()); heart.position.copy(at); heart.userData.skip = true; heart.raycast = () => {}; G.add(heart);
  const c = B(); c.use('room').line(0.9); sheet(c, (u, v) => { const q = u * 2 - 1, w = 0.62 * sin(PI * (0.16 + 0.84 * v) ** 0.9) ** 0.7 * (v > 0.99 ? 0.1 : 1), y = lerp(0, 7.4, v), r = 0.75 + 3.75 * sin(PI * clamp(0.06 + v * 0.6)) ** 0.8 + 0.5 * v * v, a = q * w; return [sin(a) * r, y - q * q * 0.5 * v, cos(a) * r - 0.75]; }, 8, 10, (x, y) => mixc(mixc('#6fa648', '#c8e08e', clamp(y / 6)), '#ffb4bc', clamp((y - 5) / 2.6) * 0.8), 0.12); limb(c, [[0, 0.1, 0.35], [0, 2.2, 3.0], [0, 4.6, 3.95], [0, 6.9, 3.9]], 0.2, 0.05, '#a8c470', { seg: 10, tube: 5 });
  const leaf = parts(c)[0], K = 6, S = new THREE.InstancedMesh(leaf.geo, leaf.mat, K), ink = new THREE.InstancedMesh(leaf.geo, inkCity, K); ink.instanceMatrix = S.instanceMatrix; ink.renderOrder = 1.5; for (const m of [S, ink]) { m.userData.skip = true; m.raycast = () => {}; m.frustumCulled = false; G.add(m); } S.castShadow = S.receiveShadow = true;
  const mm = new THREE.Matrix4(), tilt = new THREE.Matrix4(), fold = (k) => { for (let i = 0; i < K; i++) { const a = ((i + 0.5) / K) * TAU; mm.makeTranslation(at.x + sin(a) * 0.75, at.y - 4.9, at.z + cos(a) * 0.75).multiply(tilt.makeRotationY(a)).multiply(tilt.makeRotationX((i % 2 ? 0.1 : 0.17) + k * (i % 2 ? 0.78 : 0.92))); S.setMatrixAt(i, mm); } S.instanceMatrix.needsUpdate = true; }; fold(0);
  const beam = new THREE.Mesh(new THREE.LatheGeometry([[1.2, 0], [1.3, 8], [2, 13], [3.2, 24], [3.2, 400]].map(([r, y]) => new THREE.Vector2(r, y)), 20), HALO('#38b8ff', 0.5)); beam.position.y = 24; const orb = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 16), HALO('#4fc0ff', 0.5)); orb.position.set(0, 18.8, 2); for (const m of [beam, orb]) { m.renderOrder = 8; m.raycast = () => {}; G.add(m); }
  const st = { k: 0, goal: 0 }; let was = -1; return { st, update(t, dt) {
    st.k += clamp(st.goal - st.k, -dt * 0.35, dt * 0.35); const k = ease(st.k) + 0.035 * sin(t * 0.52); /* 萼片跟著呼吸 */ if (Math.abs(k - was) > 0.0015) { was = k; fold(k); } heart.material.uniforms.open.value = st.k; orb.scale.setScalar(1 + sin(t * 0.52) * 0.05 + st.k * 0.12); } };
}
