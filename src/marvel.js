// 每座城有一個固定的時刻：冰藏城的天空開出一朵冰花，潮城的海自己跳起來，砂光城的風把沙吹成一棵樹
import * as THREE from 'three';
import { AIR, PI, TAU, V, clamp, ease, lerp, rnd, seed } from './kit.js';
import { HOME, SISTERS } from './sister.js';
import { duneY } from './afar.js';

const { sin, cos } = Math, CYCLE = 150, SEC = { ice: 27, tide: 17, sand: 29 }, AT = { ice: 7, tide: 50, sand: 86 }; // 一輪幾秒、每一場多長、在一輪裡的第幾秒開始
export const SAY = { ice: '冰藏城的冰花開了。他們在告訴大家：種子都睡得很好', tide: '滿潮了。潮城的海自己跳起來，跟大家打招呼', sand: '砂光城的風把沙吹成一棵樹。風記得那裡以前的樣子' };

// 一大群光點：從地上轉著升起來，排成一個形狀，停一下，再慢慢落下。a 起點、b 形狀裡的位置、e（晚一點點、大小、深淺、亂數）
const cloud = (n, one, c, { rise, hold, fall, spin = 0, drop, drift, rest = 1 }) => {
  const A = new Float32Array(n * 3), P = new Float32Array(n * 3), E = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const o = one(i); A.set(o.a, i * 3); P.set(o.b, i * 3); E.set([o.d ?? rnd(), o.s ?? 1, o.c ?? rnd(), rnd()], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('a', new THREE.BufferAttribute(A, 3)); g.setAttribute('e', new THREE.BufferAttribute(E, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { s: { value: 0 }, t: AIR.time, night: AIR.night, px: { value: 800 }, c0: { value: new THREE.Color(c[0]) }, c1: { value: new THREE.Color(c[1]) }, c2: { value: new THREE.Color(c[2]) } }, vertexShader: `attribute vec3 a; attribute vec4 e; uniform float s, t, px, night; uniform vec3 c0, c1, c2; varying vec4 c; varying float k;
    void main(){ float up = smoothstep(0.0, 1.0, (s - e.x * ${(rise * 0.5).toFixed(2)}) / ${(rise * 0.5).toFixed(2)}), gone = clamp((s - ${hold.toFixed(1)} - e.w * ${(fall * 0.35).toFixed(2)}) / ${(fall * 0.65).toFixed(2)}, 0.0, 1.0);
      float w = (1.0 - up) * (3.6 + e.w), q = cos(w), z = sin(w); vec3 p = a + (position - a) * vec3(up * up, up, up * up); p.xz = mat2(q, z, -z, q) * p.xz; float r = s * ${spin.toFixed(3)}; q = cos(r); z = sin(r);
      ${spin ? 'vec3 o = position; o.xy = mat2(q, z, -z, q) * o.xy; p = mix(p, o + vec3(0.0, OY, 0.0), up * up);' : 'p.x += sin(t * 0.8 + position.y * 0.02) * position.y * 0.02 * up;'}
      p += (vec3(${drift.join(', ')}) * (0.5 + e.w) + vec3(sin(t + e.w * 40.0) * 7.0, -${drop.toFixed(1)}, cos(t * 0.8 + e.x * 30.0) * 7.0)) * gone * gone; vec4 m = modelViewMatrix * vec4(p, 1.0); k = smoothstep(0.0, 0.12, up) * (1.0 - gone * gone * gone); float tw = 0.8 + 0.2 * sin(t * 3.0 + e.w * 50.0);
      c = vec4(mix(mix(c0, c1, e.z), c2 * 1.25, night * 0.85) , k * mix(0.95, tw, night)); gl_PointSize = clamp(px * e.y * mix(1.5, mix(${rest.toFixed(2)}, 1.0, gone), up) / -m.z, 1.4, 34.0); gl_Position = projectionMatrix * m; }`.replace('OY', '0.0'), fragmentShader: 'varying vec4 c; varying float k; uniform float night; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0 || k < 0.01) discard; gl_FragColor = vec4(mix(c.rgb, vec3(1.0), smoothstep(0.55, 0.0, d) * 0.55), c.a * smoothstep(1.0, mix(0.55, 0.15, night), d)); }' });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.visible = false; p.renderOrder = 9; p.raycast = () => {}; p.userData.skip = true; return p;
};

// 六個角的冰花：每一支都有對稱的小枝
function snowflake(R) {
  const L = []; for (let arm = 0; arm < 6; arm++) { const t = (arm / 6) * TAU, put = (u, v, d, s) => L.push([(u * sin(t) + v * cos(t)) * R, (u * cos(t) - v * sin(t)) * R, d, s]); for (let i = 0; i < 90; i++) { const u = i / 90; put(u, rnd(-0.008, 0.008), u * 0.5, 3.1 - u); } for (const [at, len] of [[0.28, 0.17], [0.46, 0.3], [0.64, 0.24], [0.8, 0.15]]) for (const s of [-1, 1]) for (let i = 1; i <= 26; i++) { const k = (i / 26) * len; put(at + k * 0.5, s * k * 0.866, at * 0.5 + k, 2.4 - k * 2); } for (let i = 0; i < 20; i++) { const a = (i / 20 - 0.5) * (TAU / 6); put(0.17 * cos(a) / cos(PI / 6 - Math.abs(a)) * 0.95, 0.17 * sin(a) * 1.1, 0.2, 2); } put(1.03, 0, 0.5, 7); put(0.9, 0, 0.5, 4.2); } return L;
}
// 冰片：每一支都是中間有稜線的長冰晶，從中心往外長。光點落在上面，就變成邊上的閃光
function icePlates(R) {
  const P = [], W = [];
  const tri = (...L) => { for (const [x, y, z, w] of L) { P.push(x * R, y * R, z * R); W.push(w); } };
  for (let arm = 0; arm < 6; arm++) {
    const t = (arm / 6) * TAU, at = (u, v) => [u * sin(t) + v * cos(t), u * cos(t) - v * sin(t)];
    // 一片冰晶：從 [u, v] 出發，朝 a 的方向，長 len、半寬 w、稜線高 h
    const blade = (u, v, a, len, w, h) => {
      const q = (k, side, z, e) => [...at(u + cos(a) * k * len - sin(a) * side * w, v + sin(a) * k * len + cos(a) * side * w), z, e], top = [q(0, 0, 0.004, 1), q(0.14, 0, h, 0), q(0.78, 0, h * 0.8, 0), q(1, 0, 0.004, 1)];
      for (const s of [-1, 1]) { const e = [q(0.14, s, 0.004, 1), q(0.78, s * 0.72, 0.004, 1)]; tri(top[0], top[1], e[0]); tri(top[1], top[2], e[0]); tri(e[0], top[2], e[1]); tri(top[2], top[3], e[1]); }
    };
    blade(0.12, 0, 0, 0.92, 0.042, 0.036);
    for (const [u, len] of [[0.28, 0.17], [0.46, 0.3], [0.64, 0.24], [0.8, 0.15]]) for (const s of [-1, 1]) blade(u, s * 0.012, s * PI / 3, len, 0.03, 0.026);
    for (const s of [-1, 1]) blade(0.6, s * 0.26 - s * 0.012, s * 0.5, 0.1, 0.02, 0.016);
    const c = [0, 0, 0.05, 0], [x0, y0] = at(0.15, 0.0866), [x1, y1] = at(0.15, -0.0866); tri(c, [x0, y0, 0.01, 1], [x1, y1, 0.01, 1]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('w', new THREE.Float32BufferAttribute(W, 1));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { s: { value: 0 }, t: AIR.time, night: AIR.night, warm: AIR.rim },
    vertexShader: 'attribute float w; uniform float s; varying float e, r; varying vec3 v; varying vec2 q; void main(){ float a = s * 0.045, c = cos(a), d = sin(a); vec3 p = position; r = length(p.xy); q = p.xy; p.xy = mat2(c, d, -d, c) * p.xy; e = w; vec4 m = modelViewMatrix * vec4(p, 1.0); v = m.xyz; gl_Position = projectionMatrix * m; }',
    fragmentShader: `uniform float s, t, night; uniform vec3 warm; varying float e, r; varying vec3 v; varying vec2 q;
      void main(){ float edge = smoothstep(2.0, 9.5, s) * ${(R * 1.12).toFixed(1)}, grow = edge - r; if (grow < 0.0) discard; float gone = smoothstep(17.5, 25.0, s), k = (1.0 - gone) * smoothstep(0.0, 3.0, grow); if (fract(sin(dot(floor(q * 0.9), vec2(12.9898, 78.233))) * 43758.5453) < gone * 1.1) discard;
        vec3 n = normalize(cross(dFdx(v), dFdy(v))); float f = clamp(dot(n, normalize(vec3(0.45, 0.6, 0.66))) * 0.5 + 0.5, 0.0, 1.0), rim = smoothstep(0.72, 1.0, e) + smoothstep(0.16, 0.0, e) * 0.5, tip = smoothstep(7.0, 0.0, grow) * (1.0 - smoothstep(9.0, 10.5, s)), wave = smoothstep(0.93, 1.0, sin(r * 0.09 - t * 1.6));
        vec3 day = mix(vec3(0.03, 0.2, 0.68), vec3(0.3, 0.68, 1.0), f * f); day = mix(day, vec3(1.0), clamp(rim * 0.75 + tip + wave * 0.35, 0.0, 1.0)); vec3 dark = mix(vec3(0.16, 0.42, 0.8), vec3(0.6, 0.95, 1.15), f) + rim * 0.5 + tip + wave * 0.3; gl_FragColor = vec4(mix(mix(day, warm, 0.08), dark, night), k * mix(0.94, 0.82, night)); }` }));
  m.visible = m.frustumCulled = false; m.renderOrder = 8; m.raycast = () => {}; m.userData.skip = true; return m;
}
// 一棵樹：樹幹、分枝、一團一團的樹冠
function treeDots(H) {
  const L = [], put = (x, y, z, s = 2.3, c) => L.push([x, y, z, s, c]); for (let i = 0; i < 620; i++) { const u = rnd(), a = rnd(TAU), r = (0.05 * (1 - u) ** 1.6 + 0.024) * H; put(sin(a) * r, u * 0.52 * H, cos(a) * r, 2.6, rnd(0.5)); }
  for (let b = 0; b < 9; b++) { const a = b * 2.4, R = (0.16 + (b % 3) * 0.07) * H, y1 = (0.6 + (b % 4) * 0.075) * H; for (let i = 0; i < 46; i++) { const u = i / 46; put(sin(a) * R * u + rnd(-1, 1), lerp(0.42 * H, y1, u ** 0.8), cos(a) * R * u + rnd(-1, 1), 2, 0.2); } for (let i = 0; i < 250; i++) { const h = rnd(-1, 1), q = rnd(TAU), k = Math.sqrt(1 - h * h), r = 0.135 * H * Math.cbrt(rnd(0.5, 1)); put(sin(a) * R + sin(q) * k * r, y1 + h * r * 0.66, cos(a) * R + cos(q) * k * r, rnd(1.9, 3.3), rnd(0.35, 1)); } } return L;
}
// 海翼：水做的大鰭，一大兩小，從海裡跳出來再鑽回去
function ray() {
  const P = [], U = [], I = [], NX = 36, NZ = 14, side = (y) => { const o = P.length / 3; for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x = (i / NX) * 2 - 1, a = Math.abs(x), v = j / NZ, lead = 0.36 - a ** 1.5 * 0.52 + (a < 0.14 ? 0.08 : 0), back = -0.34 - a ** 3.2 * 0.02 + a ** 1.2 * 0.22 - Math.max(0, 0.12 - a) * 0.9, z = lerp(back, lead, v); P.push(x, y * 0.085 * (1 - a) ** 1.3 * sin(PI * clamp(v * 0.94 + 0.03)) ** 0.7, a > 0.995 ? (lead + back) / 2 : z); U.push(x, v); } for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = o + j * (NX + 1) + i, d = a + NX + 1; I.push(...(y > 0 ? [a, d, a + 1, a + 1, d, d + 1] : [a, a + 1, d, a + 1, d + 1, d])); } }; side(1); side(-1);
  { const o = P.length / 3; for (let i = 0; i <= 12; i++) { const u = i / 12, r = 0.022 * (1 - u) ** 0.8; for (const s of [-1, 1]) { P.push(s * r, 0, -0.42 - u * 0.75); U.push(0, 0.5 - u * 0.5); } if (i) { const a = o + (i - 1) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a, a + 2, a + 1, a + 1, a + 2, a + 3); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const waterSkin = () => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { t: AIR.time, night: AIR.night, warm: AIR.rim, ph: { value: 0 } }, vertexShader: `uniform float t, ph; varying vec3 n, e; varying vec2 q; varying float lift; void main(){ q = uv; float a = abs(position.x), f = sin(t * 2.3 + ph - a * 2.1); vec3 p = position; p.y += f * a * a * 0.34 + a * a * 0.06; p.x *= 1.0 - 0.1 * abs(f) * a; lift = f * a; p.x += sin(t * 2.0 + p.z * 5.0) * 0.05 * smoothstep(-0.4, -1.1, p.z); vec3 m = normalize(normal + vec3(-sign(position.x) * f * a * 0.9, 0.0, 0.0)); vec4 w = modelViewMatrix * vec4(p, 1.0); n = normalMatrix * m; e = -w.xyz; gl_Position = projectionMatrix * w; }`, fragmentShader: `uniform float t, night; uniform vec3 warm; varying vec3 n, e; varying vec2 q; varying float lift;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float v(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
  void main(){ vec3 N = normalize(n); float f = pow(1.0 - abs(dot(N, normalize(e))), 2.0), a = abs(q.x), s = v(vec2(a * 9.0, q.y * 5.0 + t * 1.5)) * 0.6 + v(vec2(a * 21.0, q.y * 12.0 + t * 2.6)) * 0.4, edge = smoothstep(0.72, 1.0, a) + smoothstep(0.86, 1.0, q.y) + smoothstep(0.12, 0.0, q.y) * step(0.02, a), foam = smoothstep(0.62, 0.78, s + edge * 0.32); float dots = step(0.5, sin(a * 40.0)) * step(0.75, v(vec2(a * 26.0, q.y * 16.0)));
    vec3 c = mix(vec3(0.03, 0.42, 0.56), vec3(0.16, 0.78, 0.8), smoothstep(0.3, 0.75, s)); c = mix(c, vec3(0.93, 1.0, 1.0), clamp(foam + f * 0.4, 0.0, 1.0)); c = mix(c, warm, f * 0.25) * (1.0 - night * 0.45) + night * (vec3(0.1, 0.75, 0.7) * (foam * 0.6 + f * 0.7) + vec3(0.5, 1.2, 1.0) * dots * 0.7); gl_FragColor = vec4(c, mix(0.86, 1.0, foam)); }` });

export function makeMarvel(scene, sisters) {
  const t0 = AIR.time, shows = {}, mid = V(), dir = V(); seed(1501);
  // ---- 冰藏城 ----
  const face = (s) => Math.atan2(HOME.x - s.at[0], HOME.z - s.at[2]), place = (o, s, x, y, z) => { const a = face(s); o.position.set(s.at[0] + x * cos(a) + z * sin(a), s.at[1] + y, s.at[2] - x * sin(a) + z * cos(a)); o.rotation.y = a; scene.add(o); return o; };
  { const s = SISTERS[0], F = snowflake(80), p = place(cloud(F.length, (i) => { const [x, y, d, z] = F[i], a = rnd(TAU), r = rnd(26, 60); return { a: [sin(a) * r, -s.tip * 0.5 + rnd(6), cos(a) * r], b: [x, y, rnd(-1, 1)], d, s: z, c: rnd() ** 3 }; }, ['#0f62dc', '#f4fbff', '#dff4ff'], { rise: 9, hold: 17, fall: 10, spin: 0.045, drop: 90, drift: [14, 0, 10].map((v) => v.toFixed(1)), rest: 0.4 }), s, 0, s.tip * 0.53, 54), ice = place(icePlates(80), s, 0, s.tip * 0.53, 53.4); shows.ice = { s, L: [p, ice], at: V(p.position.x, p.position.y, p.position.z), run: (q) => { ice.visible = q > 2; p.material.uniforms.s.value = ice.material.uniforms.s.value = q; } }; }
  // ---- 砂光城 ----
  { const s = SISTERS[2], H = 142, [tx, tz] = [300, -575], ty = duneY(s.at, tx, tz), F = treeDots(H), p = cloud(F.length, (i) => { const [x, y, z, k, c] = F[i], a = rnd(TAU), r = rnd(20, 120); return { a: [sin(a) * r, Math.max(duneY(s.at, tx + sin(a) * r, tz + cos(a) * r) - ty, -60) + rnd(3), cos(a) * r], b: [x, y, z], d: clamp(y / H) * 0.8 + rnd(0.2), s: k, c: c ?? rnd() }; }, ['#d9781e', '#ffc44a', '#ffd98a'], { rise: 10, hold: 18, fall: 11, drop: 60, drift: [60, 30, -95].map((v) => v.toFixed(1)) }); p.position.set(tx, ty - 2, tz); scene.add(p); shows.sand = { s, L: [p], at: V(p.position.x, p.position.y + 90, p.position.z), run: (q) => { p.material.uniforms.s.value = q; } }; }
  // ---- 潮城 ----
  { const s = SISTERS[1], a = face(s), g = ray(), D = 210, TOPY = 158, fins = [[0, 104, 0, 0], [0.9, 46, -62, 1.2], [1.7, 34, 54, 2.3]].map(([late, size, off, ph]) => { const m = new THREE.Mesh(g, waterSkin()); m.material.uniforms.ph.value = ph; m.scale.setScalar(size); m.visible = m.frustumCulled = false; m.raycast = () => {}; m.userData.skip = true; m.renderOrder = 8; scene.add(m); return { m, late, off, H: TOPY - (104 - size) * 1.1 }; });
    const at = (w, off, H, out) => { const x = lerp(-D, D, w), y = -36 + (H + 36) * 4 * w * (1 - w), z = 96 + off; return out.set(s.at[0] + x * cos(a) + z * sin(a), s.at[1] + y, s.at[2] - x * sin(a) + z * cos(a)); }, p = V(), q = V(), B = new THREE.Matrix4(), X = V(), Y = V(), Z = V();
    // 水花：沿著跳的路線灑下來，進水的地方再濺一次
    const N = 1500, E = new Float32Array(N * 4), S = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const splash = i < 620, out = i % 2; E.set([splash ? (out ? 0.93 : 0.07) : rnd(0.07, 0.93), rnd(), splash ? 1 : 0, rnd(1, 3.2)], i * 4); const r = rnd(TAU), k = splash ? rnd(8, 52) : rnd(2, 10); S.set([sin(r) * k + (splash ? 0 : rnd(-60, 60) * 0.2), splash ? rnd(26, 88) * (1 - k / 80) : rnd(-4, 6), cos(r) * k + (splash ? 0 : rnd(-76, 76))], i * 3); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(S, 3)); pg.setAttribute('e', new THREE.BufferAttribute(E, 4)); const drops = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { s: { value: 0 }, night: AIR.night, px: { value: 800 } }, vertexShader: `attribute vec4 e; uniform float s, px; varying float k; void main(){ float w = e.x, u = s - w * 11.0 - e.y * mix(1.2, 0.5, e.z); vec3 p = vec3(mix(-${D}.0, ${D}.0, w), -36.0 + ${TOPY + 36}.0 * 4.0 * w * (1.0 - w), 96.0) ; p.y = mix(p.y, 0.0, e.z); float v = max(u, 0.0); p.xz += position.xz * (e.z > 0.5 ? min(v * 0.55, 1.6) : 1.0 + v * 0.1); p.y += position.y * v * mix(0.5, 1.0, e.z) - 11.0 * v * v; k = step(0.0, u) * step(-3.0, p.y) * smoothstep(7.0, 3.5, v); vec4 m = modelViewMatrix * vec4(p, 1.0); gl_PointSize = clamp(px * e.w / -m.z, 1.4, 26.0); gl_Position = projectionMatrix * m; }`, fragmentShader: 'uniform float night; varying float k; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0 || k < 0.01) discard; gl_FragColor = vec4(mix(vec3(0.9, 1.0, 1.0), vec3(0.5, 1.1, 1.0), night), k * smoothstep(1.0, 0.4, d) * 0.9); }' })); drops.position.set(...s.at); drops.rotation.y = a; drops.frustumCulled = drops.visible = false; drops.raycast = () => {}; drops.userData.skip = true; drops.renderOrder = 9; scene.add(drops);
    shows.tide = { s, L: [drops, ...fins.map((f) => f.m)], at: at(0.5, 0, TOPY, V()), run: (k) => { drops.material.uniforms.s.value = k; for (const f of fins) { const w = clamp((k - f.late) / 11); at(w, f.off, f.H, p); at(w + 0.01, f.off, f.H, q); Z.subVectors(q, p).normalize(); X.crossVectors(Y.set(0, 1, 0), Z).normalize(); X.applyAxisAngle(Z, -0.34 + 0.2 * sin(k * 0.9 + f.off)); Y.crossVectors(Z, X); f.m.quaternion.setFromRotationMatrix(B.makeBasis(X, Y, Z)); f.m.position.copy(p); f.m.visible = w > 0 && w < 1; } } }; }
  const ids = ['ice', 'tide', 'sand'], first = Object.fromEntries(ids.map((k) => [k, AT[k]])); let on = null;
  const api = { shows, get on() { return on; }, next: first, onstart: null, size(px) { for (const k of ids) for (const o of shows[k].L) if (o.material.uniforms.px) o.material.uniforms.px.value = px; },
    start(id) { if (on && on !== id) api.stop(); on = id; shows[id].t = t0.value; shows[id].L[0].visible = true; first[id] = t0.value + CYCLE; api.onstart?.(id, shows[id]); }, stop() { if (!on) return; for (const o of shows[on].L) o.visible = false; sisters.joy = null; on = null; },
    // 客人到了：那座城的時刻早一點來，不會錯過
    soon(id, sec = 9) { if (!shows[id].seen) first[id] = Math.min(first[id], t0.value + sec); },
    update() { const t = t0.value; if (on) { const o = shows[on], q = t - o.t; if (q > SEC[on] || q < 0) return api.stop(); o.run(q); sisters.joy = q > 2 && q < SEC[on] - 3 ? on : null; return; } for (const k of ids) if (t > first[k]) { if (t - first[k] > 12) { first[k] = t + 6 + ids.indexOf(k) * 40; continue; } if (api.busy?.(k)) { first[k] = t + 9; continue; } /* 走路的山剛好經過，等它過去 */ return api.start(k); } } };
  void mid; void dir; void ease; return api;
}
