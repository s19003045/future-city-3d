// 城市像一朵花：上層環長出一圈花瓣，白天打開接陽光和風，晚上慢慢合成花苞。中間那圈有空中森林，水從環邊落回山谷
import * as THREE from 'three';
import { B, V, PI, TAU, AIR, clamp, ease, lerp, rnd, seed, pick } from './kit.js';
import { MID, TOP, GAP, BAY, FLOOR, wide, state, toWorld } from './plan.js';
import { Field, place } from './skin.js';
import { CREAM, PALE, CYAN, plant, tree, leafy } from './props.js';
import { height, WATER } from './land.js';
import { grid } from './ring.js';
import { steam } from './gather.js';

const { sin, cos } = Math, bez = (P, v) => { const w = 1 - v, k = [w * w * w, 3 * w * w * v, 3 * w * v * v, v * v * v]; return [0, 1].map((i) => P.reduce((s, p, j) => s + p[i] * k[j], 0)); };
const OPEN = [[58.2, 91.4], [72, 88], [92, 91], [106, 106]], SHUT = [[58.2, 92.6], [71, 118], [45, 146], [5, 167]], N = 15, STEP = (TAU - GAP.half * 2) / 14;

// ---- 花瓣 ----
function petals(G) {
  const NU = 12, NV = 22, A = [], Bp = [], Q = [], I = []; for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const u = (i / NU) * 2 - 1, v = j / NV, f = sin(PI * clamp(0.1 + 0.9 * v) ** 0.82) ** 0.72, tip = v > 0.86 ? 1 - ((v - 0.86) / 0.14) ** 2 * 0.55 : 1;
    { const [r, y] = bez(OPEN, v), x = u * (4.2 + 10.2 * f) * (v > 0.995 ? 0.12 : 1), cup = u * u * f; A.push(x, y + cup * 4.6 * (1 - v * 0.4), r - cup * 3.4 * (0.4 + v)); }
    { const [r, y] = bez(SHUT, v), a = u * lerp(0.17, 0.265, f) * tip; Bp.push(sin(a) * r, y - u * u * 2.2 * v, cos(a) * r); } Q.push(u, v); if (i < NU && j < NV) { const a = j * (NU + 1) + i, d = a + NU + 1; I.push(a, a + 1, d + 1, a, d + 1, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('shut', new THREE.Float32BufferAttribute(Bp, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2)); g.setIndex(I);
  const fold = { value: 0 }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: AIR.time, night: AIR.night, warm: AIR.rim, greet: AIR.greet, fold }, vertexShader: `attribute vec3 shut; uniform float t, fold; varying vec2 q; varying vec3 e; varying float id; void main(){ q = uv; id = float(gl_InstanceID); float k = smoothstep(0.0, 1.0, clamp(fold * 1.35 - 0.35 * (1.0 - uv.y) , 0.0, 1.0)); vec3 p = mix(position, shut, k); p.z += (uv.y * uv.y) * (sin(t * 0.55 + id * 1.3) * 1.7 + mod(id, 2.0) * 1.2 * k); p.y += uv.y * uv.y * sin(t * 0.43 + id * 0.9) * 0.9; vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0); e = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float t, night, greet, fold; uniform vec3 warm; varying vec2 q; varying vec3 e; varying float id; void main(){ vec3 n = normalize(cross(dFdx(e), dFdy(e))), d = normalize(e); float u = abs(q.x), px = fwidth(q.x) * 1.2, side = abs(dot(n, d)), up = abs(n.y);
      vec3 root = vec3(0.56, 0.8, 0.42), body = vec3(1.0, 0.74, 0.76), tip = vec3(0.97, 0.3, 0.5), c = mix(root, body, smoothstep(0.0, 0.34, q.y)); c = mix(c, tip, smoothstep(0.42, 1.0, q.y) * 0.8 + 0.18 * u);
      float rib = abs(fract(q.y * 8.0 - u * 1.7) - 0.5), w = fwidth(q.y * 8.0 - u * 1.7), vein = max(smoothstep(0.045 + w, 0.02, rib) * (1.0 - u) * smoothstep(0.02, 0.1, q.y), smoothstep(0.04 + px, 0.015, u)), edge = smoothstep(0.955 - px, 0.985, u) + smoothstep(0.985, 0.997, q.y);
      float glowBack = pow(max(dot(d, normalize(vec3(-0.62, 0.3, -0.77))), 0.0), 3.0); vec3 day = c * (0.62 + 0.2 * up + 0.08 * side) * mix(vec3(1.0), warm, 0.18) + warm * glowBack * 0.12; vec3 dusk = mix(vec3(0.3, 0.24, 0.62), vec3(1.0, 0.5, 0.66), q.y) * (0.34 + 0.4 * (1.0 - side)) + vec3(0.25, 0.75, 1.0) * vein * (0.55 + 0.45 * sin(q.y * 14.0 - t * 1.6 + id)) ;
      vec3 k = mix(day + vec3(0.5, 0.7, 0.7) * vein * 0.22, dusk * (1.0 + greet * 0.8), night); k = mix(k, mix(vec3(0.95, 0.5, 0.56), vec3(0.75, 0.9, 1.0), night), min(edge, 1.0) * 0.85); float gap = 1.0 - 0.5 * step(12.5, id) - 0.5 * step(id, 0.5), a = mix((0.06 + 0.66 * smoothstep(0.04, 0.8, q.y) - 0.12 * side) * gap, 0.46 + 0.3 * (1.0 - side), night) + vein * 0.12; gl_FragColor = vec4(k, clamp(max(a, min(edge, 1.0) * mix(0.35 + 0.6 * q.y, 0.95, night) * mix(gap, 1.0, night)), 0.0, 1.0) * smoothstep(7.0, 32.0, length(e))); }` });
  const M = new THREE.InstancedMesh(g, m, N), at = Array.from({ length: N }, (_, i) => (i < 14 ? GAP.a + GAP.half + (i + 0.5) * STEP : GAP.a)), mm = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), s = V(), o = V(); M.frustumCulled = false; M.raycast = () => {}; M.renderOrder = 5.5; M.userData.skip = true; G.add(M); let last = 0; const set = (k) => { // 第十五片：最後一段環接上以後才長出來
    mm.makeRotationY(at[14]); const base = V(0, 92.6, 58.2); const S = new THREE.Matrix4().makeTranslation(base.x, base.y, base.z).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-base.x, -base.y, -base.z)); M.setMatrixAt(14, mm.multiply(S)); M.instanceMatrix.needsUpdate = true; }; at.forEach((a, i) => i < 14 && M.setMatrixAt(i, mm.compose(o, q.setFromAxisAngle(up, a), s.set(1, 1, 1)))); set(0.0001);
  let grow = 0; return { fold, get grow() { return grow; }, update(dt) { const goal = ease((AIR.night.value - 0.12) / 0.8); fold.value += clamp(goal - fold.value, -dt * 0.22, dt * 0.22); grow = clamp(grow + (state.joined ? dt * 0.28 : -dt)); if (grow !== last) { last = grow; set(Math.max(0.0001, ease(grow))); } }, now() { fold.value = ease((AIR.night.value - 0.12) / 0.8); } };
}

// ---- 空中森林：一層一層往外伸的露台，樹和藤蔓蓋過窗戶 ----
const GREEN = ['#4f9a34', '#6cb23c', '#86c548', '#5aa838'], BLOOM = ['#f39ab8', '#f7b6cc', '#ffd86a', '#fff0f4'];
function forest(kind) {
  seed(410 + kind); const b = B(), o = MID; b.out = true; const L = BAY * 0.94;
  [[0, 3.0], [1, 3.9], [2, 4.4], [3, 3.4]].forEach(([f, deep], n) => { const y = FLOOR[f] - 0.55, r0 = o.R + wide(o, y) - 0.5, out = (p) => r0 + 0.5 + deep * (0.72 + 0.28 * sin(p * 21 + n * 2 + kind)) * Math.sqrt(Math.max(0.05, 1 - (Math.abs(p) / (L / 2)) ** 6)), at = (p, r, h) => [sin(p) * r, h, cos(p) * r];
    b.use('tshell').line(0); const S = 14; grid(b, (u, v) => { const p = (u - 0.5) * L; return at(p, lerp(r0, out(p), v), y + 0.5); }, S, 2, '#7a5636'); grid(b, (u, v) => { const p = (u - 0.5) * L; return at(p, out(p) + 0.1 - (1 - v) * 0.9 * (1 - v), y - 0.75 + v * 1.5); }, S, 3, (x, h) => (h > y + 0.55 ? '#ffffff' : CREAM)); grid(b, (u, v) => { const p = (0.5 - u) * L; return at(p, lerp(r0, out(p) - 0.8, v), y - 0.72); }, S, 1, '#cbbba6');
    b.use('glowS'); grid(b, (u, v) => { const p = (u - 0.5) * L; return at(p, out(p) - 0.42 + v * 0.14, y - 0.62 + v * 0.16); }, S, 1, CYAN); b.use('tshell');
    for (let i = 0; i < 9; i++) { const p = ((i + 0.5) / 9 - 0.5) * L * 0.94, r = lerp(r0 + 0.9, out(p) - 0.7, rnd()); plant(b, ...at(p, r, y + 0.45), rnd(1.1, 1.9), 11, i % 4 ? GREEN : BLOOM); } for (let i = 0; i < 3; i++) { const p = ((i + 0.5) / 3 - 0.5) * L * 0.86 + rnd(-0.02, 0.02), q = at(p, lerp(r0 + 1, out(p) - 1, 0.55), y + 0.4); tree(b, ...q, rnd(1.05, 1.5) * (f === 0 ? 1.2 : 1), (i + n + kind) % 4 === 0 ? ['#e8a0b8', '#f0b8c8', '#e58aa8'] : GREEN, true); b.use('tshell'); }
    // 垂下來的藤
    b.use('tleaf').line(0); for (let i = 0; i < 17; i++) { const p = ((i + rnd(0.2, 0.8)) / 17 - 0.5) * L * 0.97, r = out(p) + 0.16, len = rnd(1.2, f === 3 ? 7 : 3.5); for (let j = 0; j < len / 0.42; j++) { const k = j * 0.42, [x, h, z] = at(p, r - k * k * (f === 3 ? 0.035 : 0.012), y + 0.6 - k); leafy(b, x, h, z, p + (j % 2 ? 0.9 : -0.9), -0.5, 0.62, 0.22, pick(j > len / 0.5 && i % 3 === 0 ? BLOOM : GREEN), 0.4); } } }); return b;
}

export function makeBloom(scene, G) {
  const flower = petals(G), F = [0, 1].map((k) => new Field(scene, forest(k), (k ? [2, 7, 11] : [1, 6, 10, 14]).map((i) => place(0, 0, 0, i * BAY)), { near: 40, cast: true })); { const b = B(); b.use('city').line(0.8); for (let i = 0; i < 14; i++) b.at(0, 0, 0, GAP.a + GAP.half + (i + 0.5) * STEP, (b) => b.lathe([[1.6, 0], [2.4, 0.8], [2.1, 2.2], [0.8, 3]], PALE, 0, 91.2, 57.4, { seg: 14, scale: [2, 1, 1] }).line(0).use('glow').ring(2.2, 0.16, '#ffb8c8', 0, 93, 57.6, { rx: PI / 2, seg: 24, tube: 5, scale: [2, 1, 1] }).use('city').line(0.8)); G.add(b.build({ cell: 60 })); }
  // 水從環邊落下，先離開環身再往下掉
  const P = [], U = [], I = [], spray = []; seed(9); for (const phi of [1.5 * BAY, 13.42 * BAY, 6.5 * BAY, 10.5 * BAY]) { const y0 = FLOOR[3] - 0.4, r0 = MID.R + wide(MID, y0) + 3.6, [wx, , wz] = toWorld(sin(phi) * (r0 + 5), 0, cos(phi) * (r0 + 5)), low = height(wx, wz) - toWorld(0, 0, 0)[1], n = 14, base = P.length / 3; for (let j = 0; j <= n; j++) { const v = j / n, h = lerp(y0, low, v ** 1.55), r = r0 + 5 * Math.sqrt(Math.max(0, (y0 - h) / (y0 - low))), w = lerp(2.0, 3.3, v); for (const s of [-1, 1]) { P.push(sin(phi) * r + cos(phi) * s * w, h, cos(phi) * r - sin(phi) * s * w); U.push(s > 0 ? 1 : 0, (1 - v ** 0.8) * 1.1); } if (j < n) { const a = base + j * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } } for (let i = 0; i < 6; i++) spray.push(sin(phi) * (r0 + 5 + rnd(-2, 3)) + rnd(-3, 3), low + rnd(0.5, 3), cos(phi) * (r0 + 5 + rnd(-2, 3)) + rnd(-3, 3)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const falls = new THREE.Mesh(g, WATER(true)); falls.raycast = () => {}; falls.userData.skip = true; falls.renderOrder = 5; G.add(falls);
  const mist = steam(spray, 5, 5, 0.42); G.add(mist);
  return { flower, size(px) { mist.material.uniforms.px.value = px; }, update(dt) { flower.update(dt); }, show(cam, far) { for (const f of F) f.update(cam, null, far); } };
}
