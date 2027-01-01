// 山谷的地形：河、岩台、草地、森林、雪山、瀑布、晨霧。height(x, z) 是唯一的高度來源，擺東西和鏡頭都問它
import * as THREE from 'three';
import { B, V, PI, TAU, AIR, MAT, clamp, lerp, ease, rnd, pick, seed, soft } from './kit.js';
import { merge } from './detail.js';
import { offTrail } from './trail.js';

const h2 = (x, z) => { const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return v - Math.floor(v); };
export const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = ease(x - i), v = ease(z - j); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
const fbm = (x, z) => noise(x, z) * 0.55 + noise(x * 2.1 + 5, z * 2.1 + 9) * 0.29 + noise(x * 4.3 + 2, z * 4.3 + 7) * 0.16;

// ---- 位置：塔、兩個工地、岩台 ----
export const SPIRE = { x: 62, y: -50, z: -196 }, RIBS = { x: -34, y: -38, z: -214 }, PIT = { x: -10, y: -17, z: -96 }, HUT = { x: -4.6, y: 0.5, z: -11.5 };
// 河的盡頭是海：東邊的山開一個口，地面沉到水底
export const SEA = { y: -62.6, k: (x, z) => (x < 560 ? 0 : ease((x - 560) / 230) * ease((1 - Math.abs(z - 130) / 640) * 2.4)) };
export const GLADE = { at: [47, -35.6, -336], r: 9.5 }; // 林間小站的空地
const FLAT = [ // [x, z, 平的半徑, 邊緣多寬, 高度]
  [0, 0, 3.9, 4, 0], [-3, 6, 7, 7, 0.02], [HUT.x, HUT.z, 3.4, 5, -0.1], [SPIRE.x, SPIRE.z, 39, 9, SPIRE.y], [RIBS.x, RIBS.z, 24, 8, RIBS.y], [PIT.x, PIT.z, 13, 7, PIT.y], [-58, -403, 13, 12, -53.4], /* 瀑布底下的水潭 */ [GLADE.at[0], GLADE.at[2], GLADE.r, 9, GLADE.at[1]],
];
const RIVER = new THREE.CatmullRomCurve3([[-130, -780], [-60, -600], [-100, -440], [-52, -330], [8, -262], [14, -170], [2, -128], [32, -78], [74, -46], [140, -26], [250, 14], [430, 60], [640, 80]].map(([x, z]) => V(x, 0, z))), RP = RIVER.getSpacedPoints(260);
const wide = (s) => 5.5 + 3 * Math.sin(s * 23) + s * 5;
const bed = (z) => -62 - Math.min(0, z) * 0.028;
export function river(x, z) { let m = 1e9, k = 0; for (let i = 0; i < RP.length; i++) { const dx = x - RP[i].x, dz = z - RP[i].z, d = dx * dx + dz * dz; if (d < m) { m = d; k = i; } } return [Math.sqrt(m), k / (RP.length - 1)]; }
export function height(x, z) {
  const [d, s] = river(x, z), w = wide(s), y0 = bed(z);
  let h = y0 + 1.4 + 74 * ease((d - w - 6) / 250) + (fbm(x * 0.0065, z * 0.0065) - 0.45) * 74 * ease((d - w - 14) / 150) + (fbm(x * 0.03 + 7, z * 0.03) - 0.5) * 11 * ease((d - w - 6) / 60);
  h += 64 * Math.exp(-((x + 46) ** 2 + (z - 42) ** 2) / 9800); const R = Math.hypot(x, z + 120); h += 60 * ease((R - 330) / 260); if (x > 560) h = lerp(h, -96, SEA.k(x, z));
  h -= 3.4 * (1 - ease((d - w * 0.7) / (w * 0.7)));
  for (const [a, b, r, e, y] of FLAT) { const q = Math.hypot(x - a, z - b); if (q < r + e) h = lerp(y, h, ease((q - r) / e)); }
  return h;
}

// 藤脈的路線：從塔底出去，過河，進山。end 是碰到山坡的地方，後面就在山裡了
export const VINE = (() => { const P = [[62 - 11, -196 + 11], [62 - 16, -196 + 16], [62 - 21, -196 + 21], [24, -180], [10, -204], [4, -244], [16, -300], [52, -370], [110, -450], [180, -520]], Y = [5.6, 5.6, 6, 9.4, 12.6, 14.4, 15.3, 16.2, 17.1, 18, 19], curve = new THREE.CatmullRomCurve3(P.map(([x, z], i) => V(x, SPIRE.y + Y[i], z))), p = V(); let end = 0.3; while (end < 0.9 && curve.getPointAt(end, p).y - 1 > height(p.x, p.z)) end += 0.004; return { curve, end, pts: curve.getSpacedPoints(80).slice(0, Math.ceil(80 * end) + 3) }; })();
// 遠方的氣候：砂光城在沙漠裡，冰藏城在雪地裡。1 是整片沙（雪），0 是原本的草地，中間用雜點打散
export const dry = (x, z) => 1 - ease((Math.hypot(x - 800, z + 800) - 400 + (fbm(x * 0.013 + 3, z * 0.013) - 0.5) * 210) / 130), cold = (x, z) => 1 - ease((Math.hypot(x + 108, z + 990) - 330 + (fbm(x * 0.013 + 8, z * 0.013) - 0.5) * 210) / 110);
const SANDY = [new THREE.Color('#e9b96e'), new THREE.Color('#f3cf8e'), new THREE.Color('#d99a58')], REDROCK = ['#e8bf84', '#d98a54', '#c06a42', '#e0a068', '#a8553a'].map((c) => new THREE.Color(c)), WHITE = new THREE.Color('#eef4fa');
const GRASS = ['#5f9a34', '#74ab3c', '#4f8a34', '#86b548'].map((c) => new THREE.Color(c)), c1 = new THREE.Color(), c2 = new THREE.Color();
function ground(x0, z0, x1, z1, nx, nz, drop, cut = 1) { // cut：切成幾乘幾塊。點共用，只有索引分開，接縫才不會有痕跡
  const P = new Float32Array((nx + 1) * (nz + 1) * 3), C = new Float32Array(P.length), I = []; let k = 0;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz); let y = height(x, z); if (drop) y -= drop(x, z); P[k] = x; P[k + 1] = y; P[k + 2] = z; const a = noise(x * 0.021, z * 0.021) * 3, q = Math.floor(a); c1.lerpColors(GRASS[q], GRASS[Math.min(3, q + 1)], a - q); if (x * x + z * z > 160000) { const s = dry(x, z), w = cold(x, z); if (s > 0) c1.lerp(SANDY[q % 3], s); if (w > 0) c1.lerp(WHITE, w); } C[k] = c1.r; C[k + 1] = c1.g; C[k + 2] = c1.b; k += 3; }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, d = a + nx + 1; I.push(a, d, a + 1, a + 1, d, d + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const G = new THREE.Group(), A = g.attributes; for (let q = 0; q < cut * cut; q++) { const i0 = Math.floor(((q % cut) / cut) * nx), i1 = Math.floor(((q % cut) + 1) / cut * nx), j0 = Math.floor((Math.floor(q / cut) / cut) * nz), j1 = Math.floor(((Math.floor(q / cut) + 1) / cut) * nz), J = [], b = new THREE.Box3(), p = new THREE.Vector3(); for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const a = j * (nx + 1) + i, d = a + nx + 1; J.push(a, d, a + 1, a + 1, d, d + 1); } for (const v of J) b.expandByPoint(p.fromBufferAttribute(A.position, v)); const h = new THREE.BufferGeometry(); for (const k in A) h.setAttribute(k, A[k]); h.setIndex(J); h.boundingBox = b; h.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(h, MAT.land); m.receiveShadow = true; m.renderOrder = 2; /* 地面最後畫，被房子擋住的就不用算 */ G.add(m); } return G;
}

// ---- 樹：四種，越遠越簡單（同一格的樹一起選） ----
const conifer = (tall, c) => { const b = B().line(0).use('bark'); b.cyl(0.16, 0.3, tall * 0.3, '#6a4630', 0, 0, 0, { seg: 6 }); b.use('leaf'); for (let i = 0; i < 4; i++) { const t = i / 4; b.cyl(0.02 + 0.3 * (1 - t) * (i < 3 ? 1 : 0), (1 - t) * tall * 0.24 + 0.28, tall * 0.34, i % 2 ? c : new THREE.Color(c).multiplyScalar(1.16), 0, tall * (0.16 + t * 0.62), 0, { seg: 8 }); } return b; };
const round = (c, c2) => { const b = B().line(0).use('bark'); b.cyl(0.14, 0.24, 2.2, '#75503a', 0, 0, 0, { seg: 6 }); b.leaves(4, 1.4, 1.5, [c, c2, c], 0, 3.2, 0, [1, 0.72, 1]); return b; };
// 遠的樹：一棵二、三十個面
// 遠的樹：葉子少、樹幹只有三個面，但一定有樹幹，才不會像飄著的綠球
const post = (b, r, h, c) => b.add(new THREE.CylinderGeometry(r * 0.8, r, h, 3, 1, true), c, 0, h / 2 - 0.2, 0);
const farFir = (c) => post(B().line(0).use('leaf'), 0.34, 1.7, '#6b4a34').add(new THREE.ConeGeometry(1.9, 4.6, 6, 1, true), c, 0, 3.2, 0).add(new THREE.ConeGeometry(1.25, 3.9, 6, 1, true), new THREE.Color(c).multiplyScalar(1.18), 0, 5.6, 0), puff = (r) => { const g = new THREE.IcosahedronGeometry(r, 0), p = g.attributes.position, n = g.attributes.normal, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g; }, farRound = (c, c2) => post(B().line(0).use('leaf'), 0.42, 2.1, '#7a5840').add(puff(2), c, 0.3, 2.8, 0, { scale: [1.1, 0.95, 1.1] }).add(puff(1.45), c2, -0.8, 3.7, 0.5).add(puff(1.1), c, 0.9, 4, -0.6);
// 巨木：山谷裡最老的樹
const giant = () => { const b = B().line(0).use('bark'); b.cyl(0.7, 1.6, 15, '#8a5638', 0, 0, 0, { seg: 9 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; b.cyl(0.05, 0.5, 2.6, '#7c4c32', Math.cos(a) * 1.3, -0.3, Math.sin(a) * 1.3, { seg: 5 }); } b.use('leaf'); for (let i = 0; i < 9; i++) { const t = i / 9, a = i * 2.4, r = 3.4 * (1 - t * 0.75); b.leaves(3, 1.8 * (1 - t * 0.5), 2.3 * (1 - t * 0.45), ['#4e8a3c', '#3f7a38', '#6aa044'], Math.cos(a) * r * 0.55, 11 + t * 11, Math.sin(a) * r * 0.55, [1.2, 0.5, 1.2]); } return b; };

function plant(scene, geoms, want, cell, place, twin) { // twin：這種樹走近的時候，換成哪一種細的
  const pairs = [];
  const cells = new Map(); for (let i = 0; i < want; i++) { const p = place(i); if (!p) continue; const c = twin && p.k > 4 && Math.hypot(p.x, p.z + 110) > 290 ? cell * 3 : cell, /* 山谷外的樹，一大格一起畫 */ k = `${Math.floor(p.x / c)}|${Math.floor(p.z / c)}|${p.k}|${c}`; (cells.get(k) ?? cells.set(k, []).get(k)).push(p); }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), tint = new THREE.Color();
  for (const [k, list] of cells) { const g = geoms[+k.split('|')[2]], near = list.some((p) => Math.hypot(p.x, p.z) < 46); for (const { geo, mat } of g) { const M = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((p, i) => { M.setMatrixAt(i, m.compose(V(p.x, p.y, p.z), q.setFromEuler(e.set(p.rx ?? 0, p.r, p.rz ?? 0)), V(p.s, p.s * (p.h ?? 1), p.s))); M.setColorAt(i, tint.setScalar(1).lerp(tint.clone().setHSL(p.hue ?? 0.18, 0.5, 0.6), 0.35).multiplyScalar(p.v ?? 1)); }); M.castShadow = near; M.receiveShadow = near; M.computeBoundingSphere(); M.computeBoundingBox(); M.renderOrder = 1; M.userData.kind = +k.split('|')[2]; scene.add(M); (list.made ??= []).push(M); } const t = twin?.(+k.split('|')[2]); if (t !== undefined) { const far = list.made, near = geoms[t].map(({ geo, mat }) => { const M = new THREE.InstancedMesh(geo, mat, 0); M.count = list.length; M.instanceMatrix = far[0].instanceMatrix; M.instanceColor = far[0].instanceColor; M.boundingSphere = far[0].boundingSphere; M.boundingBox = far[0].boundingBox; M.renderOrder = 1; M.receiveShadow = true; M.visible = false; M.raycast = () => {}; scene.add(M); return M; }); pairs.push({ b: far[0].boundingSphere, far, near }); } }
  return pairs;
}
// 一棵樹依材質拆成幾份幾何（樹幹、葉子）
const parts = (b) => { const bins = new Map(); for (const g of b.parts) (bins.get(g.userData.mt) ?? bins.set(g.userData.mt, []).get(g.userData.mt)).push(g); b.parts = []; return [...bins].map(([mt, l]) => ({ geo: merge(l), mat: MAT[mt] })); };
export { plant, parts, puff, fbm };

function forest(scene) {
  seed(77); const G = [conifer(7.5, '#2f6b3c'), conifer(6, '#3f7d3c'), round('#5f9a38', '#8ab441'), round('#7fa83a', '#b4b83e'), giant(), farFir('#2f6b3c'), farFir('#3f7d3c'), farRound('#5f9a38', '#8ab441'), farRound('#7fa83a', '#b4b83e')].map(parts);
  const nearVine = VINE.pts; const free = (x, z, pad) => Math.hypot(x - SPIRE.x, z - SPIRE.z) > 57 && nearVine.every((p) => Math.hypot(x - p.x, z - p.z) > 8) && FLAT.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + pad);
  return plant(scene, G, 15500, 74, (i) => {
    const far = i > 8000, R = far ? rnd(220, 640) : 24 + 300 * Math.sqrt(rnd()), a = rnd(TAU), x = Math.cos(a) * R * (far ? 1 : 0.95), z = -110 + Math.sin(a) * R; if (!free(x, z, 3) || (far && !offTrail(x, z))) return null; const near = Math.hypot(x, z); if (near < 13 || (near < 46 && x > -7 && z < 6 && x < 34)) return null; /* 岩台前面留空，才看得到山谷 */ const [d, s] = river(x, z); if (d < wide(s) + 5) return null; if (far && dry(x, z) > 0.25) return null; const y = height(x, z), sl = Math.hypot(height(x + 1.5, z) - y, height(x, z + 1.5) - y) / 1.5; if (sl > (near < 90 && z > 2 ? 1.7 : 1.05)) return null; const wood = fbm(x * 0.013 + 3, z * 0.013); if (wood < (near < 70 && z > 2 ? 0.2 : d < 60 ? 0.52 : 0.4)) return null;
    const leafy = noise(x * 0.03, z * 0.03) > 0.6 || d < 46, dt = Math.hypot(x - SPIRE.x, z - SPIRE.z), big = !far && near > 40 && dt > 95 && [172, 215, 238, 330].every((q) => Math.abs(dt - q) > 26) && rnd() < 0.02, kind = leafy ? (rnd() < 0.7 ? 2 : 3) : rnd() < 0.62 ? 0 : 1; return { x, y: y - 0.25, z, r: rnd(TAU), k: big ? 4 : near < 95 ? kind : kind + 5, s: big ? rnd(0.8, 1.35) : rnd(0.72, 1.45) * (far ? 1.35 : 1), h: rnd(0.9, 1.25), v: rnd(0.82, 1.12), hue: rnd(0.14, 0.32) };
  }, (k) => (k > 4 ? k - 5 : undefined));
}

// ---- 雪山 ----
// a 是從山谷中心看出去的方向，t 從山腳 0 到最遠 1
export function ridge(a, t) { const R = 640 + t * 620, front = Math.exp(-(Math.min(Math.abs(a - 4.55), TAU - Math.abs(a - 4.55)) ** 2) / 0.34), x = Math.cos(a) * R, z = -110 + Math.sin(a) * R, up = Math.sin(clamp(t * 1.15) * PI * 0.5), rid = 1 - Math.abs(fbm(x * 0.0042 + 9, z * 0.0042) * 2 - 1); return [x, lerp(-30 + up * (120 + 150 * front) * (0.45 + 0.9 * rid * rid) + (fbm(x * 0.016, z * 0.016) - 0.5) * 60 * up, -130, SEA.k(x, z)), z]; }
function mountains(scene) {
  const snow = new THREE.Color('#ffffff'), rock = new THREE.Color('#6d7c98'), wood = new THREE.Color('#4a7a5c'), P = [], C = [], I = []; const ring = 230, rows = 30; seed(5);
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= ring; i++) { const [x, y, z] = ridge((i / ring) * TAU, j / rows); P.push(x, y - 40 * (1 - ease((Math.hypot(x - 640, z + 640) - 270) / 60)), z); const s = dry(x, z), w = cold(x, z), g = noise(x * 0.03, z * 0.03) - 0.5; c1.copy(wood).lerp(rock, clamp((y - 60) / 60)).lerp(snow, ease((y - 122 + 130 * w + g * 70) / 26)); if (s > 0) { const l = clamp((y - 40 + g * 24) / 34, 0, 3.99), i = Math.floor(l); c2.lerpColors(REDROCK[i], REDROCK[i + 1], ease((l - i) * 1.6 - 0.3)); c1.lerp(c2, s); } C.push(c1.r, c1.g, c1.b); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < ring; i++) { const a = j * (ring + 1) + i, d = a + ring + 1; I.push(a, a + 1, d, a + 1, d + 1, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const far = new THREE.Mesh(g, MAT.toon); far.renderOrder = 3; scene.add(far);
}

// ---- 水：河、池塘、瀑布 ----
export const WATER = (fall) => new THREE.ShaderMaterial({ fog: true, transparent: !!fall, side: THREE.DoubleSide, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), t: AIR.time, night: AIR.night, warm: AIR.rim },
  vertexShader: `varying vec2 q; varying vec3 w; varying vec3 e;
    #include <fog_pars_vertex>
    void main(){ q = uv; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; e = cameraPosition - p.xyz; vec4 mvPosition = viewMatrix * p; gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
    }`,
  fragmentShader: `uniform float t, night; uniform vec3 warm; varying vec2 q; varying vec3 w; varying vec3 e;
    #include <common>
    #include <fog_pars_fragment>
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
    void main(){ ${fall ? 'float s = n(vec2(q.x * 16.0, q.y * 5.0 + t * 2.6)) * 0.6 + n(vec2(q.x * 40.0, q.y * 9.0 + t * 4.0)) * 0.4; vec3 c = mix(vec3(0.42, 0.72, 0.9), vec3(1.0), smoothstep(0.35, 0.62, s)); float a = smoothstep(0.0, 0.18, q.x) * smoothstep(1.0, 0.82, q.x);' : `float edge = min(q.x, 1.0 - q.x), s = n(vec2(q.x * 7.0, q.y * 1.0 - t * 0.55)) * 0.55 + n(vec2(q.x * 17.0, q.y * 2.6 - t * 1.1)) * 0.45, fade = exp(-length(e) * 0.004);
      vec3 c = mix(vec3(0.05, 0.3, 0.46), vec3(0.14, 0.52, 0.66), smoothstep(0.35, 0.7, s)); float foam = smoothstep(0.64, 0.7, s + (0.14 - min(edge, 0.14)) * 1.5); c = mix(c, vec3(0.86, 0.96, 1.0), foam * (0.35 + 0.6 * fade)); float f = pow(1.0 - clamp(normalize(e).y, 0.0, 1.0), 3.0); c = mix(c, warm * 0.9, f * 0.42); float a = 1.0;`}
      c *= 1.0 - night * 0.72; gl_FragColor = vec4(c, a);
      #include <fog_fragment>
    }` });
function water(scene) {
  const n = RP.length, P = [], U = [], I = [], t = V(); let L = 0; for (let i = 0; i < n; i++) { const a = RP[Math.max(0, i - 1)], b = RP[Math.min(n - 1, i + 1)]; t.subVectors(b, a).normalize(); if (i) L += RP[i].distanceTo(RP[i - 1]); const w = wide(i / (n - 1)) * 1.12 + 1.6, y = bed(RP[i].z) - 0.2; P.push(RP[i].x + t.z * w, y, RP[i].z - t.x * w, RP[i].x - t.z * w, y, RP[i].z + t.x * w); U.push(0, L / 12, 1, L / 12); if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const m = new THREE.Mesh(g, WATER()); m.raycast = () => {}; scene.add(m);
  // 瀑布：遠處的崖壁
  const x = -58, z = -418, f = new THREE.PlaneGeometry(11, 62, 1, 8), rocks = B().line(0).use('rock'); seed(31); for (let i = 0; i < 74; i++) { const a = rnd(-1, 1), r = rnd(5, 11), h = (68 + rnd(-10, 9)) * (1 - a * a * 0.6) * (Math.abs(a) < 0.1 ? 0.94 : 1); rocks.cyl(r * 0.72, r, h, pick(['#8d8078', '#7a7274', '#9b8b7e', '#857a72']), x + a * 72, -54, z - 12 - rnd(9) - a * a * 26, { seg: 5, ry: rnd(3), rx: rnd(-0.05, 0.05), rz: rnd(-0.06, 0.06) }); } scene.add(rocks.build({ cast: false })); const w = new THREE.Mesh(f, WATER(true)); w.position.set(x, -20, z); w.raycast = () => {}; scene.add(w);
  // 水潭：水花從中間往外散開
  const R = 19, d = new THREE.CircleGeometry(R, 40).rotateX(-Math.PI / 2), U2 = d.attributes.uv, D = d.attributes.position; for (let i = 0; i < U2.count; i++) { const r = Math.hypot(D.getX(i), D.getZ(i)) / R; U2.setXY(i, 0.5 + r * 0.5, -r * 2.2 + Math.atan2(D.getZ(i), D.getX(i)) * 0.3); } const pool = new THREE.Mesh(d, WATER()); pool.position.set(x, bed(-403) - 0.12, -403); pool.raycast = () => {}; scene.add(pool);
  const edge = B().line(0).use('rock'); for (let i = 0; i < 26; i++) { const a = rnd(-1.2, Math.PI + 1.2), r = rnd(17, 22); if (Math.abs(a - Math.PI / 2) < 0.35) continue; edge.ball(rnd(0.8, 2.4), pick(['#8d8078', '#7a7274', '#9b8b7e']), x + Math.cos(a) * r, bed(-403) - 0.5, -403 + Math.sin(a) * r, { seg: 6, scale: [1, 0.6, 1] }); } scene.add(edge.build({ cast: false }));
}

// ---- 晨霧：山谷裡一團一團的軟雲 ----
function mist(scene) {
  seed(12); const P = [], S = [], n = 46; for (let i = 0; i < n; i++) { const p = RP[Math.floor(rnd(40, 205))], x = p.x + rnd(-95, 95), z = p.z + rnd(-60, 60); if (Math.hypot(x, z) < 52) continue; P.push(x, Math.max(height(x, z), bed(z)) + rnd(2, 9), z); S.push(rnd(22, 52)); }
  for (const [x, y, z, s] of [[-58, -50, -410, 26], [-50, -49, -406, 20], [-66, -49, -407, 20], [-58, -46, -412, 30], [-54, -51, -402, 16], [-63, -51, -401, 16]]) { P.push(x, y, z); S.push(s); } /* 瀑布底下的水霧 */ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(S, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { m: { value: soft }, t: AIR.time, night: AIR.night, warm: AIR.rim, px: { value: 800 } }, vertexShader: 'attribute float s; uniform float t, px; varying float a; void main(){ vec3 q = position; q.x += sin(t * 0.05 + s) * 7.0; vec4 p = modelViewMatrix * vec4(q, 1.0); a = smoothstep(26.0, 80.0, -p.z); gl_PointSize = min(px * s / -p.z, 420.0); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform sampler2D m; uniform float night; uniform vec3 warm; varying float a; void main(){ vec2 q = (gl_PointCoord - 0.5) * vec2(1.0, 2.3) + 0.5; if (q.y < 0.0 || q.y > 1.0) discard; float k = texture2D(m, q).a * a * (0.34 - night * 0.18); gl_FragColor = vec4(mix(mix(vec3(0.8, 0.88, 1.0), warm, 0.35), vec3(0.2, 0.3, 0.52), night), k); }' });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 6; p.raycast = () => {}; scene.add(p); return m;
}

export function makeLand(scene) {
  const inner = (x, z) => (Math.abs(x) < 29 && Math.abs(z + 2) < 29 ? 2.6 : 0); const near = ground(-32, -34, 32, 30, 130, 130), rough = ground(-32, -34, 32, 30, 32, 32); scene.add(ground(-460, -580, 460, 340, 190, 190, inner, 6), near, rough);
  const far = ground(-1500, -1500, 1500, 1400, 60, 60, (x, z) => (Math.abs(x) < 440 && z > -560 && z < 320 ? 60 : 2 + 40 * (1 - ease((Math.hypot(x - 640, z + 640) - 270) / 60))), 2); scene.add(far); for (const [o, r] of [[RIBS, 24.5], [PIT, 13.5]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 6, 40, 20), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); c.position.set(o.x, o.y - 20.4, o.z); c.castShadow = true; c.raycast = () => {}; c.userData.skip = true; scene.add(c); } /* 岩柱是地形，不會投影：放一根看不見的柱子替它投 */ mountains(scene); const woods = forest(scene); water(scene); const fog = mist(scene); return { size(px) { fog.uniforms.px.value = px; }, show(p) { near.visible = Math.hypot(p.x, p.z) < 85; rough.visible = !near.visible; for (const { b, far, near: n } of woods) { const on = p.distanceTo(b.center) - b.radius < 34; if (on !== n[0].visible) { for (const m of n) m.visible = on; for (const m of far) m.visible = !on; } } } }; // 岩台的細地面只有靠近時才畫
}
