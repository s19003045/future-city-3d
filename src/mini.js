// 遠一點的居民：一次畫很多個，會走路、揮手、擁抱、提燈。屋頂街區、碼頭、三座姊妹城都用這一種人
import * as THREE from 'three';
import { B, V, T, AIR, TAU, ink, painterly, clamp } from './kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { limb } from './grown.js';
import { parts } from './land.js';
import { VIEW } from './detail.js';

export const TALL = 1.95; // 一個人多高
// 衣服、頭髮（或頭巾、毛邊）、膚色、頭上戴什麼。冰藏城穿連帽毛衣，潮城頂著蓮葉，砂光城包頭巾、穿長袍
const LOOKS = { home: [
  ['#e8955a', '#3a261c', '#e8b48c', 'bun'], ['#5aa890', '#6a4228', '#c98a5e', ''], ['#f0c25a', '#f1ede6', '#f2c39c', 'bun'],
  ['#c98ac0', '#2a2220', '#a86f48', 'hat'], ['#6f9fd0', '#8a5a34', '#f2c39c', ''], ['#e8788a', '#4a3424', '#d8a078', 'hat'],
], ice: [['#5f9ad0', '#ffffff', '#f2c39c', 'hood'], ['#d8606a', '#fff4e4', '#e8b48c', 'hood'], ['#8a78c0', '#ffffff', '#d99e72', 'hood'], ['#e0a040', '#fffaf0', '#f2c39c', 'hood']],
tide: [['#2f9aa8', '#2a1a14', '#a86f48', 'leaf'], ['#ff8f7f', '#3a261c', '#c98a5e', 'leaf'], ['#fff0d8', '#2a2220', '#8a5636', 'shell'], ['#7fd0b8', '#1f1a18', '#a86f48', 'shell']],
sand: [['#e0904a', '#fff0cf', '#a86f48', 'wrap'], ['#c0503a', '#f4d8a0', '#8a5636', 'wrap'], ['#f0cf88', '#2f8a8a', '#c98a5e', 'wrap'], ['#6a4a8a', '#f0b048', '#a86f48', 'wrap']] };
// 每個頂點要知道自己是腿、是手、還是身體：1 是左右腿，2 是手，3 是手上的燈
function body([cloth, hair, skin, top]) {
  const robe = top === 'wrap', far = robe || top === 'hood';
  const out = [], piece = (kind, f) => { const b = B(); f(b); for (const { geo } of parts(b)) { const g = geo.index ? geo.toNonIndexed() : geo; g.setAttribute('kind', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(kind), 1)); g.userData = {}; out.push(g); } };
  piece(1, (b) => { b.line(0); for (const s of [-1, 1]) b.cyl(0.1, 0.12, 0.62, top === 'leaf' || top === 'shell' ? skin : '#5a5a6c', s * 0.13, 0, 0, { seg: 6 }).ball(0.13, '#8a5c3a', s * 0.13, 0.06, 0.05, { seg: 6, scale: [1, 0.6, 1.5] }); });
  piece(0, (b) => {
    b.line(0).lathe([[robe ? 0.4 : 0.35, robe ? 0.16 : 0.44], [0.33, 0.6], [0.25, 0.98], [0.18, 1.18], [0, 1.24]], cloth, 0, 0, 0, { seg: 9 }).lathe(robe ? [[0.41, 0.17], [0.395, 0.26]] : [[0.36, 0.46], [0.35, 0.54]], far ? hair : '#fff4e0', 0, 0, 0, { seg: 9 });
    b.ball(0.31, skin, 0, 1.48, 0.02, { seg: 10 }); if (top === 'hood') b.ball(0.375, cloth, 0, 1.52, -0.09, { seg: 10 }).ring(0.27, 0.075, hair, 0, 1.48, 0.15, { seg: 12, tube: 5 }).ball(0.13, hair, 0, 1.94, -0.2, { seg: 6 }).lathe([[0.3, 1.06], [0.33, 1.14], [0.26, 1.22]], hair, 0, 0, 0, { seg: 10 }); else if (robe) b.ball(0.35, hair, 0, 1.6, -0.05, { seg: 10, scale: [1, 0.85, 1] }).ring(0.28, 0.085, hair, 0, 1.68, -0.02, { rx: 1.35, seg: 12, tube: 5 }).ball(0.07, '#3fc0c8', 0, 1.74, 0.27, { seg: 5 }).lathe([[0.24, 1.1], [0.27, 1.18], [0.2, 1.24]], hair, 0, 0, 0, { seg: 10 }).lathe([[0.38, 0.72], [0.37, 0.8]], hair, 0, 0, 0, { seg: 9 }); else if (top === 'hat') b.ball(0.33, hair, 0, 1.46, -0.055, { seg: 10, scale: [1, 0.78, 0.98] }); else b.ball(0.335, hair, 0, 1.56, -0.055, { seg: 10, scale: [1, 0.96, 0.98] });
    if (top === 'leaf') b.lathe([[0.62, 1.7], [0.58, 1.76], [0.3, 1.88], [0.06, 1.98], [0, 1.98]], '#6cb23c', 0, 0, -0.02, { seg: 12 }).lathe([[0, 1.8], [0.3, 1.8], [0.6, 1.69]], '#4f9a34', 0, 0, -0.02, { seg: 12 }).ball(0.1, '#ffb0c0', 0.2, 1.93, 0.14, { seg: 6 }); if (top === 'shell') b.ball(0.13, '#ffd9c8', -0.24, 1.76, 0.12, { seg: 7, scale: [0.6, 1, 1] }).ball(0.07, '#ff9f8f', -0.3, 1.66, 0.14, { seg: 5 }).lathe([[0.2, 1.16], [0.24, 1.2], [0.2, 1.24]], '#ffe0a0', 0, 0, 0, { seg: 9 }); if (top === 'bun') b.ball(0.15, hair, 0, 1.9, -0.12, { seg: 7 }); if (top === 'hat') b.lathe([[0.52, 1.66], [0.3, 1.74], [0.24, 1.92], [0, 1.98]], '#f2dca8', 0, 0, 0, { seg: 10 });
    for (const s of [-1, 1]) b.ball(0.036, '#2a2420', s * 0.115, 1.48, 0.31, { seg: 5 }).ball(0.05, '#f0a08a', s * 0.19, 1.39, 0.255, { seg: 5, scale: [1, 0.6, 0.5] });
    b.tube([[-0.07, 1.385, 0.3], [0, 1.355, 0.32], [0.07, 1.385, 0.3]], 0.012, '#a04a3c', { seg: 3, tube: 3 });
  });
  piece(2, (b) => { b.line(0); for (const s of [-1, 1]) { limb(b, [[s * 0.2, 1.12, 0], [s * 0.33, 0.9, 0.02], [s * 0.36, 0.66, 0.06]], 0.095, 0.07, cloth, { seg: 4, tube: 5 }); b.ball(0.075, skin, s * 0.365, 0.62, 0.07, { seg: 6 }); } });
  piece(3, (b) => { b.line(0).ball(0.17, '#ffdf9a', 0.36, 0.3, 0.09, { seg: 7, scale: [1, 1.2, 1] }).cyl(0.012, 0.012, 0.24, '#6a4a34', 0.36, 0.42, 0.09, { seg: 3 }); });
  const g = mergeGeometries(out, false); return g;
}
// act：走路擺多大（-1 是坐在地上，腿往前伸）、步伐、揮手（負的是張開手擁抱；提著燈的時候是把燈舉高）、有沒有提燈
const MOVE = `
  { float L = step(0.0, position.x) * 2.0 - 1.0, sw = sin(act.y) * max(act.x, 0.0), sit = step(act.x, -0.5);
    if (kind > 0.5 && kind < 1.5) { transformed.z += sw * L * (0.62 - position.y) * 0.95; vec3 q = vec3(position.x * (1.0 + (0.62 - position.y) * 0.9), 0.64 + position.z, 0.7 - position.y); transformed = mix(transformed, q, sit); }
    if (kind > 1.5) {
      vec3 sh = vec3(0.2 * L, 1.12, 0.0), d = transformed - sh; float up = act.z > 0.0 && L > 0.0 ? act.z * (2.35 + 0.4 * sin(uT * 7.0 + act.y * 3.0)) : act.w * step(0.0, position.x) * (0.42 - 0.95 * max(-act.z, 0.0)), fw = max(-act.z, 0.0) * 1.45 * (1.0 - act.w) + sw * L * -0.55 * (1.0 - step(2.5, kind)) + act.w * step(0.0, position.x) * (0.55 + max(-act.z, 0.0) * 1.75 + 0.1 * sin(uT * 1.6 + act.y));
      float c = cos(fw), s = sin(fw); d.yz = vec2(c * d.y + s * d.z, c * d.z - s * d.y) * vec2(1.0, 1.0); c = cos(up); s = sin(up); d.xy = vec2(c * d.x - s * d.y, s * d.x + c * d.y); transformed = sh + d;
      if (kind > 2.5) transformed = mix(vec3(0.3, 0.7, 0.1), transformed, act.w);
    }
    transformed.y += abs(sin(act.y)) * max(act.x, 0.0) * 0.06; }`;
const inject = (sh) => { sh.uniforms.uT = AIR.time; let s = sh.vertexShader; if (!/uniform float uT/.test(s)) s = `uniform float uT;\n${s}`; sh.vertexShader = `attribute float kind; attribute vec4 act; varying float vLamp;\n${s}`.replace('#include <begin_vertex>', `#include <begin_vertex>\n vLamp = step(2.5, kind) * act.w;\n${MOVE}`); };
const SKIN = painterly(T(), { grain: 0.2, rim: true, melt: false, extra: 'totalEmissiveRadiance += diffuseColor.rgb * (vLamp * 1.5 + uNight * 0.12);' });
{ const f = SKIN.onBeforeCompile; SKIN.onBeforeCompile = (sh, r) => { f.call(SKIN, sh, r); inject(sh); sh.fragmentShader = `varying float vLamp;\n${sh.fragmentShader}`; }; SKIN.customProgramCacheKey = () => 'mini'; }
const LINE = ink.clone(); LINE.uniforms.uT = AIR.time; LINE.vertexShader = `attribute float kind; attribute vec4 act; uniform float uT;\n${ink.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>\n${MOVE}`);

const GEO = {}, geoOf = (set, k) => (GEO[`${set}${k}`] ??= body(LOOKS[set][k]));
// list：[{ v 哪一種樣子, x, y, z, yaw, walk, wave, lamp, s, show }]，每一格改這些值就會動
export function makeCrowd(scene, list, far = 420, set = 'home') {
  const LOOK = LOOKS[set];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), p = V(), s = V(), sets = [], c = V();
  LOOK.forEach((_, k) => {
    const L = list.filter((o, i) => (o.v ?? i) % LOOK.length === k); if (!L.length) return;
    const g = new THREE.BufferGeometry(); const src = geoOf(set, k); for (const n of Object.keys(src.attributes)) g.setAttribute(n, src.attributes[n]);
    const act = new THREE.InstancedBufferAttribute(new Float32Array(L.length * 4), 4); act.setUsage(THREE.DynamicDrawUsage); g.setAttribute('act', act);
    const make = (mat) => { const x = new THREE.InstancedMesh(g, mat, L.length); x.visible = false; /* 還沒排好位置以前不要出現 */ x.frustumCulled = false; x.raycast = () => {}; x.userData.skip = true; x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(x); return x; }, body = make(SKIN), line = make(LINE); line.instanceMatrix = body.instanceMatrix; line.renderOrder = 1.5; body.receiveShadow = true; sets.push({ L, body, line, act });
  });
  const api = { list, on: false, update(cam, at, dt) {
    const d = cam.distanceTo(at); api.on = d < far; for (const { L, body, line, act } of sets) {
      body.visible = api.on; line.visible = d < far * 0.4 && api.on; if (!api.on) continue; let n = 0;
      for (const o of L) { if (o.show === 0) continue; let yaw = o.yaw ?? 0, wave = o.wave ?? 0; if (o.hey > 0) { o.hey -= dt; yaw = Math.atan2(cam.x - o.x, cam.z - o.z); wave = o.hey > 1.4 ? 1 : 0; } /* 有人跟他打招呼：轉過來揮手 */ o.ph = (o.ph ?? (o.x * 7 + o.z * 3) % TAU) + (o.walk ? dt * 7.5 : 0); p.set(o.x, o.y, o.z); if (!o.sit) { /* 走到你面前會往旁邊讓，不會一張臉擋住整個畫面 */ const k = (o.s ?? 1) * 1.2, a = o.x - cam.x, b = o.z - cam.z, e = Math.hypot(a, b), R = VIEW.x; if (e > 4.2 * k || Math.abs(o.y + k - cam.y) > 2 * k) o.dodge = 0; else { const l = a * R.x + b * R.z, w = Math.abs(l); o.dodge ||= l < 0 ? -1 : 1; const t = (o.dodge * l > 0 ? Math.max(0, 1.15 * k - w) : 1.15 * k + w) * clamp((4.2 * k - e) / (1.6 * k)) * o.dodge; p.x += R.x * t; p.z += R.z * t; } }
        m.compose(p, q.setFromAxisAngle(up, yaw), s.setScalar((o.s ?? 1) * (o.show ?? 1))); body.setMatrixAt(n, m); act.setXYZW(n, o.sit ? -1 : clamp(o.walk ?? 0), o.ph, wave, o.lamp ?? 0); n++; }
      body.count = line.count = n; body.instanceMatrix.needsUpdate = act.needsUpdate = true;
    } } };
  void c; return api;
}
// 沿著一串點來回走：k 是走了多遠（公尺），回傳位置和面向
export function along(P, k, out) {
  let L = 0; const seg = P.map((p, i) => { const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[2] - p[2]); L += l; return l; }); k = ((k % L) + L) % L; let i = 0; while (k > seg[i]) { k -= seg[i]; i++; }
  const a = P[i], b = P[(i + 1) % P.length], u = k / Math.max(seg[i], 1e-3); out.x = a[0] + (b[0] - a[0]) * u; out.y = a[1] + (b[1] - a[1]) * u; out.z = a[2] + (b[2] - a[2]) * u; out.yaw = Math.atan2(b[0] - a[0], b[2] - a[2]); return out;
}
