// 山谷裡的動物：吃草的鹿群、站在淺水裡的白鷺。你靠近，牠們會抬頭看你；太近了就走開。沒有人追牠們
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { B, T, AIR, TAU, V, painterly, clamp, ease, rnd, seed } from './kit.js';
import { VINE, SPIRE, height, river, parts } from './land.js';

const { sin, cos, hypot, atan2 } = Math, geo = (b) => { const L = parts(b).map((p) => p.geo); return L.length > 1 ? mergeGeometries(L, false) : L[0]; };
function deer() {
  const c = '#b9753f', b = B().use('toon').line(0); b.ball(0.3, c, 0, 0.95, 0, { scale: [0.82, 0.86, 1.75], seg: 9 }).ball(0.2, '#f0dcc0', 0, 0.84, 0.06, { scale: [0.8, 0.8, 1.9], seg: 7 }).ball(0.08, '#fff4e0', 0, 1.06, -0.52, { seg: 6 });
  for (const [a, d] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) b.cyl(0.05, 0.034, 0.8, c, a * 0.13, 0.02, d * 0.36, { seg: 5 });
  b.tube([[0, 1.05, 0.4], [0, 1.32, 0.56], [0, 1.5, 0.62]], 0.11, c, { seg: 4, tube: 6 }).ball(0.16, c, 0, 1.58, 0.7, { scale: [0.86, 0.86, 1.25], seg: 8 }).ball(0.05, '#3a261c', 0, 1.55, 0.9, { seg: 5 });
  for (const a of [-1, 1]) b.ball(0.07, c, a * 0.17, 1.7, 0.62, { scale: [1.3, 0.55, 0.4], seg: 5, rz: a * 0.4 }).tube([[a * 0.06, 1.7, 0.64], [a * 0.26, 1.92, 0.5], [a * 0.36, 2.16, 0.6]], 0.024, '#e2c79a', { seg: 4, tube: 4 }).tube([[a * 0.2, 1.86, 0.54], [a * 0.18, 2.06, 0.74]], 0.018, '#e2c79a', { seg: 2, tube: 4 }).tube([[a * 0.31, 2.04, 0.54], [a * 0.48, 2.12, 0.46]], 0.016, '#e2c79a', { seg: 2, tube: 4 });
  return geo(b);
}
function egret() {
  const w = '#fbfaf4', b = B().use('toon').line(0); b.ball(0.2, w, 0, 0.78, 0, { scale: [0.8, 0.8, 1.7], seg: 9 }).tube([[0, 0.84, 0.26], [0, 1.06, 0.4], [0, 1.2, 0.28], [0, 1.4, 0.34]], 0.05, w, { seg: 8, tube: 6 }).ball(0.085, w, 0, 1.42, 0.37, { scale: [0.8, 0.8, 1.3], seg: 7 }).cyl(0.004, 0.026, 0.26, '#f0b040', 0, 1.41, 0.45, { rx: Math.PI / 2, seg: 5 });
  for (const s of [-1, 1]) { b.cyl(0.012, 0.012, 0.7, '#3a3a40', s * 0.07, 0, 0, { seg: 4 }); b.quad([s * 0.12, 0.86, 0.24], [s * 0.12, 0.86, -0.3], [s * 0.72, 0.9, -0.26], [s * 0.72, 0.9, 0.16], w).quad([s * 0.72, 0.9, 0.16], [s * 0.72, 0.9, -0.26], [s * 1.25, 0.88, -0.3], [s * 1.25, 0.88, -0.02], '#e8ecf0'); }
  return geo(b);
}
// act：鹿＝(抬頭, 走路, 步伐, 0)；白鷺＝(飛, 拍翅膀的節奏, 低頭, 0)
const MOVE = {
  deer: `{ float n = smoothstep(1.0, 1.2, position.y) * step(0.3, position.z), a = (1.0 - act.x) * 1.75 * n, c = cos(a), s = sin(a); vec3 o = vec3(0.0, 1.05, 0.42), d = transformed - o; d.yz = vec2(c * d.y - s * d.z, s * d.y + c * d.z); transformed = o + d; transformed.z += sin(act.z + step(0.0, position.x * position.z) * 3.14) * (0.8 - min(position.y, 0.8)) * 0.5 * act.y; transformed.y += abs(sin(act.z)) * 0.06 * act.y; }`,
  egret: `{ float w = max(abs(position.x) - 0.12, 0.0) * step(0.8, position.y) * step(position.y, 0.95), f = act.x; if (w > 0.0) { transformed.x = mix(sign(position.x) * (0.13 + w * 0.06), position.x, f); transformed.y += mix(-w * 0.12, w * sin(act.y) * 0.75, f); transformed.z += mix(-w * 0.2, 0.0, f); } float l = step(position.y, 0.69); transformed.z = mix(transformed.z, transformed.z - (0.7 - position.y) * 1.1, l * f); transformed.y = mix(transformed.y, 0.7, l * f); float n = smoothstep(1.0, 1.35, position.y) * act.z * (1.0 - f); transformed.y -= n * 1.0; transformed.z += n * 0.25; }`,
};
const skin = (k) => { const m = painterly(T({ side: THREE.DoubleSide }), { grain: 0.3, extra: 'totalEmissiveRadiance += diffuseColor.rgb * uNight * 0.1;' }), f = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { f.call(m, sh, r); sh.vertexShader = `attribute vec4 act;\n${sh.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>\n${MOVE[k]}`); }; m.customProgramCacheKey = () => `wild-${k}`; return m; };

export function makeWild(scene) {
  seed(909); const herds = [], birds = [];
  // 鹿群：岩台下的坡地、藤的底下、河邊的草地
  for (const [x, z, n] of [[26, -44, 5], [VINE.pts[26].x + 6, VINE.pts[26].z, 6], [-34, -140, 6], [128, -120, 5], [59, -318, 4.5]]) for (let i = 0; i < n; i++) for (let k = 0; k < 20; k++) { const a = rnd(TAU), r = rnd(2, 15), X = x + sin(a) * r, Z = z + cos(a) * r, [d] = river(X, Z), y = height(X, Z); if (d < 15 || Math.abs(height(X + 1, Z) - y) > 0.6 || hypot(X - SPIRE.x, Z - SPIRE.z) < 52 || herds.some((o) => hypot(o.x - X, o.z - Z) < 2.2)) continue; herds.push({ x: X, z: Z, X, Z, y, yaw: rnd(TAU), s: i === 1 ? 0.85 : rnd(1.3, 1.6), up: 0, go: 0, ph: rnd(9), t: rnd(20) }); break; }
  for (const [x, z, n] of [[2, -128, 5], [20, -92, 4], [-62, -396, 5], [54, -56, 4]]) for (let i = 0; i < n; i++) for (let k = 0; k < 160; k++) { const X = x + rnd(-22, 22), Z = z + rnd(-22, 22), [d] = river(X, Z), y = height(X, Z), top = -62 - Math.min(0, Z) * 0.028 - 0.2; if (d > 12 || top - y > 1.1 || top - y < 0.1) continue; birds.push({ x: X, z: Z, y, yaw: rnd(TAU), s: rnd(1.2, 1.5), ph: rnd(9), fly: 0, home: [X, y, Z], t: rnd(30) }); break; }
  const make = (g, k, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('act', a); const M = new THREE.InstancedMesh(g, skin(k), n); M.visible = false; M.frustumCulled = false; M.receiveShadow = true; M.raycast = () => {}; M.userData.skip = true; scene.add(M); return M; };
  const D = make(deer(), 'deer', Math.max(1, herds.length)), E = make(egret(), 'egret', Math.max(1, birds.length)), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = V(), s = V(), near = 330; let old = 0;
  return { herds, birds, update(cam, t, dt) { if (dt <= 0) return; old += dt; let n = 0;
    for (const o of herds) { const a = cam.x - o.x, b = cam.z - o.z, d = hypot(a, b, cam.y - o.y); if (d > near) continue; const see = d < 34, shy = d < 9; o.t -= dt; const idle = Math.sin(old * 0.23 + o.ph) > 0.72;
      o.up += clamp((see || idle ? 1 : 0) - o.up, -dt * 0.7, dt * 1.6); let to = o.yaw, v = 0; if (shy) { to = atan2(-a, -b); v = 2.6; } else if (hypot(o.x - o.X, o.z - o.Z) > 6) { to = atan2(o.X - o.x, o.Z - o.z); v = see ? 0 : 0.7; } else if (see) to = atan2(a, b); else if (o.t < 0) { o.t = 14 + 12 * Math.abs(Math.sin(o.ph += 1.7)); o.turn = (o.yaw + Math.sin(o.ph) * 1.6); } else if (o.turn !== undefined) { to = o.turn; v = o.t > 11 ? 0.35 : 0; }
      o.go += (v - o.go) * Math.min(1, dt * 3); o.yaw += atan2(sin(to - o.yaw), cos(to - o.yaw)) * Math.min(1, dt * (shy ? 4 : 1.2)); const X = o.x + sin(o.yaw) * o.go * dt, Z = o.z + cos(o.yaw) * o.go * dt; if (river(X, Z)[0] > 13 && hypot(X - SPIRE.x, Z - SPIRE.z) > 50) { o.x = X; o.z = Z; o.y = height(X, Z); } o.step = (o.step ?? o.ph) + dt * (2 + o.go * 3.4);
      m.compose(p.set(o.x, o.y, o.z), q.setFromEuler(e.set(0, o.yaw, 0)), s.setScalar(o.s)); D.setMatrixAt(n, m); D.geometry.attributes.act.setXYZW(n++, ease(o.up), clamp(o.go * 1.4), o.step, 0); }
    D.count = n; D.visible = n > 0; if (n) D.instanceMatrix.needsUpdate = D.geometry.attributes.act.needsUpdate = true; n = 0;
    for (const o of birds) { const d = hypot(cam.x - o.x, cam.y - o.y, cam.z - o.z); if (d > near) continue; if (d < 13 && !o.air) o.air = 0.001; if (o.air) { o.air += dt / 11; if (o.air >= 1) { o.air = 0; o.yaw += 2; } } const u = o.air ?? 0, f = clamp(Math.min(u * 9, (1 - u) * 7)) * (u ? 1 : 0), a = u * TAU, r = 15 * sin(u * Math.PI), X = o.home[0] + sin(o.ph + a) * r, Z = o.home[2] + cos(o.ph + a) * r, y = Math.max(o.home[1], height(X, Z)) + 9 * sin(u * Math.PI) ** 0.8; if (u) o.yaw = atan2(X - o.x, Z - o.z); o.x = X; o.z = Z; o.y = y; const peck = u ? 0 : ease(clamp(Math.sin(old * 0.5 + o.ph * 3) * 3 - 1.9));
      m.compose(p.set(X, y, Z), q.setFromEuler(e.set(0, o.yaw, 0)), s.setScalar(o.s)); E.setMatrixAt(n, m); E.geometry.attributes.act.setXYZW(n++, f, old * 8 + o.ph, peck, 0); }
    E.count = n; E.visible = n > 0; if (n) E.instanceMatrix.needsUpdate = E.geometry.attributes.act.needsUpdate = true; void t; void AIR; } };
}
