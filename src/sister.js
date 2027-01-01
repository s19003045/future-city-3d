// 三座姊妹城：雪山上的冰藏城、海上的潮城、山脊上的砂光城。每座城一道光，光之間有一條細細的弧線，信和問候沿著它走
import { makeAurora, aurora } from './aurora.js';
import * as THREE from 'three';
import { B, V, PI, TAU, AIR, clamp, ease, lerp, rnd, seed, pick, dark } from './kit.js';
import { MAT } from './kit.js';
import { SEA, ridge } from './land.js';
import { later, mute } from './later.js';
import { ice, tide, sand, boat, dunes, SNOWY, snowRim } from './afar.js';
import { addAfar, fromAfar } from './plan.js';
import { makeCrowd, along } from './mini.js';

// 冰藏城蓋在雪線上：沿著山坡往上找，找到夠高的地方
const SNOW = (() => { let t = 0.05; while (t < 0.6 && ridge(4.585, t)[1] < 132) t += 0.01; return ridge(4.585, t); })();
export const SISTERS = [
  { id: 'ice', name: '冰藏城', at: [SNOW[0], SNOW[1] + 2, SNOW[2]], tip: 150, dock: [0, 10, 92], pier: [-7.6, 46, 11.4, 83.6, 4.2], shore: [0, 2, 50, 52], beam: '#dff3ff', view: { r: 300, az: 0.12, el: 0.02 }, line: '住在雪山裡，替大家保存冰和古老的種子' },
  { id: 'tide', name: '潮城', at: [1010, SEA.y, 196], tip: 128, dock: [0, 13, 84], pier: [5.4, 44, 14.4, 75.6, 4.2], shore: [0, 9, 48, 54], beam: '#6affd0', view: { r: 330, az: -1.75, el: 0.1 }, line: '浮在重新長回來的珊瑚礁上，照顧整片海' },
  { id: 'sand', name: '砂光城', at: [640, 92, -640], tip: 140, dock: [0, 10, 96], pier: [-3.4, 56, 11.4, 87.6, 4.2], shore: [0, 3, 54, 56], beam: '#ffc45e', view: { r: 300, az: -0.62, el: 0.05 }, line: '把沙子燒成玻璃，教沙漠重新長出草' },
];
export const HOME = V(62, 96, -196); // 本城的塔尖

// 冰藏城的雪地：直接貼著山坡鋪，邊緣埋進山裡，城才像長在山上
function snowfield() {
  const [px, py, pz] = SISTERS[0].at, th = Math.atan2(HOME.x - px, HOME.z - pz), P = [], I = [], C = [], NR = 30, NA = 90, c = new THREE.Color(), lo = new THREE.Color('#8fb8e8'), hi = new THREE.Color('#dfeeff'), rk = new THREE.Color('#6d7c98'), gr = new THREE.Color('#c4d8ea'); for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) { const a = (i / NA) * TAU, edge = 150 + 26 * Math.sin(a * 3 + 1) + 16 * Math.sin(a * 7), q = j / NR, x = Math.sin(a) * q * edge * 1.05, z = Math.cos(a) * q * edge + 30 * q, wx = px + x * Math.cos(th) + z * Math.sin(th), wz = pz - x * Math.sin(th) + z * Math.cos(th), Rr = Math.hypot(wx, wz + 110), y = ridge(Math.atan2(wz + 110, wx), clamp((Rr - 640) / 620, 0, 1))[1] - py, flat = ease(clamp((snowRim(x, z) - 1) / 0.8)); P.push(x, lerp(SNOWY(x, z), y + 15 - 34 * q ** 5, flat), z); { const e = q + 0.07 * Math.sin(a * 9 + q * 14) + 0.05 * Math.sin(a * 23); if (e < 0.6) c.lerpColors(hi, lo, clamp(e * 1.1)); else if (e < 0.82) c.lerpColors(lo, rk, ease((e - 0.6) / 0.22)); else c.lerpColors(rk, gr, ease((e - 0.82) / 0.16)); } C.push(c.r, c.g, c.b); if (j < NR && i < NA) { const k = j * (NA + 1) + i, d = k + NA + 1; I.push(k, d, d + 1, k, d + 1, k + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return new THREE.Mesh(g, MAT.toon);
}

const FADE = `varying vec3 vN, vE; varying vec2 q;`;
const beamMat = (c, k) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(c) }, k, night: AIR.night, t: AIR.time }, vertexShader: `${FADE} void main(){ q = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vE = -p.xyz; gl_Position = projectionMatrix * p; }`, fragmentShader: `${FADE} uniform vec3 c; uniform float k, night, t; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vE))), 2.0); gl_FragColor = vec4(c * f * smoothstep(1.0, 0.25, q.y) * (0.3 - 0.2 * night + k * (0.9 + 0.5 * night)), 1.0); }` });
// 弧線：u 是從本城到那座城走了多少；光點在上面慢慢走，信是最亮的那一顆
const arcMat = (c, o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(c) }, night: AIR.night, t: AIR.time, go: o }, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec2 q; uniform vec3 c; uniform float night, t; uniform vec2 go;
  float dotAt(float u, float p, float w){ float d = abs(fract(u - p + 0.5) - 0.5) / w; return exp(-d * d); }
  void main(){ float s = 0.0; for (int i = 0; i < 4; i++) { float f = float(i) * 0.25; s += dotAt(q.x, f + t * 0.021, 0.006) + dotAt(q.x, f + 0.12 - t * 0.017, 0.005); } float m = go.y * exp(-pow((q.x - go.x) / 0.018, 2.0)), tail = go.y * 0.4 * smoothstep(0.22, 0.0, abs(q.x - go.x)); float a = (0.11 + 0.15 * night) + s * (0.5 + 0.4 * night) + (m + tail) * 1.5; a *= smoothstep(0.0, 0.012, q.x) * smoothstep(1.0, 0.985, q.x); gl_FragColor = vec4(mix(c, vec3(1.0), 0.35 + 0.5 * min(1.0, s + m)) * (0.95 + 0.5 * night + m), min(a, 1.0)); }` });
const SEAMAT = () => new THREE.ShaderMaterial({ fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), t: AIR.time, night: AIR.night, warm: AIR.rim }, vertexShader: `varying vec3 w; 
  #include <fog_pars_vertex>
  void main(){ vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; vec4 mvPosition = viewMatrix * p; gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
  }`, fragmentShader: `varying vec3 w; uniform float t, night; uniform vec3 warm;
  #include <common>
  #include <fog_pars_fragment>
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
  void main(){ vec2 p = mod(w.xz, 4096.0); float a = n(p * vec2(0.05, 0.11) + t * vec2(0.12, 0.2)), b = n(p * vec2(0.13, 0.05) - t * vec2(0.16, 0.1)); float reef = smoothstep(260.0, 90.0, length(w.xz - vec2(${SISTERS[1].at[0].toFixed(1)}, ${SISTERS[1].at[2].toFixed(1)}))); vec3 c = mix(vec3(0.04, 0.3, 0.46), vec3(0.1, 0.62, 0.66), a * 0.5 + reef * 0.6); float g = smoothstep(0.62, 0.7, a * b * 1.9); c = mix(c, mix(vec3(0.85, 0.97, 1.0), warm, 0.4), g * 0.55); c *= 1.0 - night * 0.72; c += vec3(0.1, 0.9, 0.7) * reef * night * (0.1 + 0.25 * g); gl_FragColor = vec4(c, 1.0);
  #include <fog_fragment>
  }` });

const quiet = (G) => { G.traverse((o) => { o.userData.skip = true; o.userData.scenery = false; o.raycast = () => {}; }); return G; };
// 城裡的人：一半在路上走，一半在碼頭邊；有客人來就揮手
function townsfolk(scene, G, { walks, wait, boats, ground }, id) {
  const list = []; walks.forEach((P, w) => { for (let i = 0; i < 6; i++) list.push({ path: P, k: i * 17 + w * 5, v: list.length, off: ((i % 3) - 1) * 1.1, sp: 1.5 + (i % 3) * 0.25 }); }); wait.forEach((at, i) => list.push({ at, v: i * 5 + 2, turn: ((i * 7) % 5) * 0.5 - 1, small: i % 4 === 3 }));
  for (const f of list) f.town = id; const crowd = makeCrowd(scene, list, 420, id), at = V(), p = V(), o = {}, eye = V(), side = V(); let fleet = null;
  if (boats) { fleet = Array.from({ length: 7 }, (_, i) => { const m = quiet(boat(B()).build({ cast: false, receive: false })); m.userData.i = i; G.add(m); return m; }); }
  const S = { list, crowd, warm: 0, /* 0 平常，1 有客人來 */ update(cam, t, dt) {
    G.getWorldPosition(at); const d = cam.distanceTo(at); if (d < 430) { G.worldToLocal(eye.copy(cam)); S.warm = clamp(S.warm + (d < 300 ? dt : -dt) * 0.6);
      for (const f of list) {
        if (f.path) { if (!(f.hey > 0)) f.k += dt * f.sp; along(f.path, f.k, o); p.set(o.x + Math.cos(o.yaw) * f.off, o.y, o.z - Math.sin(o.yaw) * f.off); p.y = ground.ground(p.x, p.z) ?? p.y; f.walk = f.hey > 0 ? 0 : 0.8; f.yaw = o.yaw; f.wave = 0; } else { p.set(...f.at); f.yaw = lerp(f.turn, Math.atan2(eye.x - p.x, eye.z - p.z), S.warm); f.wave = S.warm * ((t * 0.35 + f.v * 0.37) % 2 < 1.3 ? 1 : 0); f.s = f.small ? 0.66 : 1; }
        f.s = f.small || f.v % 5 === 3 ? 0.72 : 1.05; G.localToWorld(p); f.x = p.x; f.y = p.y; f.z = p.z; f.yaw += G.rotation.y; f.lamp = AIR.night.value > 0.5 && f.v % 2 ? 1 : 0;
      }
      fleet?.forEach((m, i) => { const a = t * 0.02 * (i % 2 ? 1 : -1) + i * 0.9, r = 66 + (i % 3) * 32; m.position.set(Math.sin(a) * r, 0.3 + Math.sin(t * 1.1 + i) * 0.25, Math.cos(a) * r); m.rotation.set(Math.sin(t * 0.9 + i) * 0.05, a + (i % 2 ? PI / 2 : -PI / 2), Math.sin(t * 1.3 + i * 2) * 0.07); }); }
    if ((id === 'ice' && aurora.k > 0.55) || S.joy) for (const f of list) if (!(f.hey > 0) && !f.path) f.wave = -0.75 - 0.2 * Math.sin(t * 2 + f.v); /* 極光亮的時候、那座城的固定時刻，大家把手舉起來 */ crowd.update(cam, at, dt); void side; } }; return S;
}

export function makeSisters(scene) {
  const make = { ice, tide, sand }, tip = [], list = SISTERS.map((s) => {
    const G = new THREE.Group(), b = B(), info = make[s.id](b, mute()), [x, y, z] = s.at; G.position.set(x, y, z); G.rotation.y = Math.atan2(HOME.x - x, HOME.z - z);
    const fine = later(() => { const n = B(); make[s.id](mute(), n); const g = n.build({ cast: false, receive: false }); quiet(g); G.add(g); g.updateMatrixWorld(true); return g; }, false); /* 走近了才有的細節：燈、窗、樹、罐子 */ G.add(b.build({ cast: false, receive: false })); if (s.id === 'ice') G.add(snowfield()); if (s.id === 'sand') scene.add(quiet(dunes(s.at))); quiet(G); scene.add(G); G.updateMatrixWorld(true);
    const k = { value: 0 }, beam = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 520, 14, 1, true), beamMat(s.beam, k)); beam.position.set(0, s.tip - 26 + 260, 0); beam.renderOrder = 8; beam.raycast = () => {}; beam.userData.skip = true; G.add(beam);
    // 光之弧線：靠近本城細、遠的那頭粗，看起來才一樣寬
    const end = V(x, y + s.tip, z), mid = HOME.clone().lerp(end, 0.5); mid.y += HOME.distanceTo(end) * 0.26; const curve = new THREE.QuadraticBezierCurve3(HOME, mid, end), go = { value: new THREE.Vector2(0, 0) }, N = 90, g = new THREE.TubeGeometry(curve, N, 1, 5), P = g.attributes.position; for (let i = 0; i <= N; i++) { const c = curve.getPointAt(i / N), r = lerp(0.42, 2.6, ease(i / N)); for (let j = 0; j <= 5; j++) { const v = i * 6 + j; P.setXYZ(v, c.x + (P.getX(v) - c.x) * r, c.y + (P.getY(v) - c.y) * r, c.z + (P.getZ(v) - c.z) * r); } }
    const arc = new THREE.Mesh(g, arcMat(s.beam, go)); arc.renderOrder = 8; arc.raycast = () => {}; arc.userData.skip = true; scene.add(arc); tip.push(end); return { ...s, G, k, go, end, curve, fine, folk: townsfolk(scene, G, info, s.id), land: addAfar({ id: s.id, name: s.name, at: s.at, ry: G.rotation.y, r: 150, s: 1.7, ...info.ground }) };
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(2600, 3000), SEAMAT()); sea.rotation.x = -PI / 2; sea.position.set(1880, SEA.y, 130); sea.raycast = () => {}; sea.renderOrder = 2; sea.userData.skip = true; scene.add(sea);
  // 問候：一座一座亮過去，最後本城回應。寄信：光點走過去，那邊亮一下，再走回來
  const veil = makeAurora(list[0].G);
  let due = 14, wave = -1, letter = null; const flash = (k, v) => (k.value = Math.max(k.value, v)); const home = AIR.greet;
  return { list, home: HOME, in: (id, x, y, z) => fromAfar(list.find((s) => s.id === id).land, x, y, z), get wave() { return wave; }, get letter() { return letter; }, set letter(v) { letter = v; }, set joy(id) { for (const s of list) s.folk.joy = s.id === id; },
    greet() { if (wave < 0) wave = 0; },
    send(id, on) { const s = list.find((q) => q.id === id); letter = { s, t: 0, on, hit: false }; flash(home, 1.4); return s; },
    update(t, dt, cam) {
      veil.update(t);
      if (cam) for (const s of list) { { const near = cam.distanceTo(s.G.position) < 760; if (near || s.fine.done()) s.fine().visible = near; } s.folk.update(cam, t, dt); }
      if (wave < 0 && !letter && (due -= dt) <= 0) wave = 0;
      if (wave >= 0) { const a = wave; wave += dt; [list[0], list[2], list[1]].forEach((s, i) => { const at = 0.2 + i * 2.1; if (a < at && wave >= at) { flash(s.k, 1.5); this.onlight?.(s, i); } }); if (a < 6.8 && wave >= 6.8) { flash(home, 1.3); this.onlight?.(null, 3); } if (wave > 9) { wave = -1; due = lerp(70, 42, AIR.night.value); } }
      for (const s of list) { s.k.value = Math.max(0, s.k.value - dt * 0.55); if (letter?.s !== s) s.go.value.y = Math.max(0, s.go.value.y - dt * 2); } home.value = Math.max(0, home.value - dt * 0.6);
      if (letter) { const L = letter; L.t += dt; const out = clamp(L.t / 4), back = clamp((L.t - 5.4) / 4); L.s.go.value.set(back > 0 ? 1 - ease(back) : ease(out), L.t > 9.4 ? 0 : L.t > 4 && L.t < 5.4 ? 0.2 : 1); if (out === 1 && !L.hit) { L.hit = true; flash(L.s.k, 2.4); L.on?.('hit', L.s); } if (back === 1) { flash(home, 1.6); L.on?.('back', L.s); letter = null; due = 30; } }
    } };
}
void dark;
