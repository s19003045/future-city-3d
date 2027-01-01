// 城市的材質（外殼、玻璃、太陽能板、屋內、水），以及「同一個模組重複很多份」的工具
import * as THREE from 'three';
import { MAT, INKS, LENS, CUTY, AIR, V, T, painterly, inkCity, inkShell, ink } from './kit.js';
import { merge, simplify, twin, setLod, shadowLod, fit, VIEW } from './detail.js';
import { SPIRE } from './land.js';
import { YAW, BAY, FLOOR, TBASE, PLINTH, TF, RT, toWorld } from './plan.js';

const f = (v) => v.toFixed(4), C = `vec2(${f(SPIRE.x)}, ${f(SPIRE.z)})`;
// 透視圈的邊緣亮一圈，才看得出這是「看進去」，不是房子缺一塊
const EDGE = `if (uLens.w > 0.01 && 1.0 / gl_FragCoord.w < uLensD) totalEmissiveRadiance += vec3(0.35, 1.1, 1.5) * smoothstep(uLens.z * 0.022, 0.0, length(gl_FragCoord.xy - uLens.xy) - uLens.z * uLens.w);`;
const RING = `vec2 cq = vPw.xz - ${C}; float cr = length(cq), cp = atan(cq.x, cq.y) - ${f(YAW)};`;
const INNER = `if (!gl_FrontFacing) totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(0.7, 0.62, 0.5), vec3(0.62, 0.5, 0.36), uNight);`; // 外牆朝屋內的那一面，用屋內的光
const TILE = `{ ${LENS} ${RING} vec3 w = normalize(vWn); vec2 g = vec2(cp / ${f(BAY / 6)}, abs(w.y) > 0.72 ? cr / 2.6 : vPw.y / 2.2), q = abs(fract(g) - 0.5); float px = max(length(fwidth(vPw)) / 2.4, 1e-4); diffuseColor.rgb *= 1.0 - 0.24 * smoothstep(0.482 - px, 0.496, max(q.x, q.y)) * exp(-px * 7.0); ${INNER} ${EDGE} }`;
const SOLAR = `{ ${LENS} ${RING} vec2 g = vec2(cp / ${f(BAY / 16)}, cr / 0.62), q = abs(fract(g) - 0.5); float px = max(length(fwidth(vPw)), 1e-4); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.86, 0.62), 0.42 * smoothstep(0.44 - px * 0.5, 0.49, max(q.x, q.y)) * exp(-px * 4.0)); diffuseColor.rgb *= 0.86 + 0.3 * vn(vPw * 0.4); ${EDGE} }`;
// 窗戶裡假的房間：視線往裡走，先碰到天花板、地板、側牆還是後牆，就畫哪一面。遠遠看就有深度，靠近時換成真的房間
const INSIDE = (W, H, D) => `
  vec3 rv = normalize(vPw - cameraPosition); float dt = dot(rv, tang), di = max(-dot(rv, w), 0.03), px0 = fract(ux / ${f(W)}) * ${f(W)}, id = h31(vec3(floor(ux / ${f(W)}), floor(uy / ${f(H)}), 3.0));
  float tx = (dt > 0.0 ? ${f(W)} - px0 : px0) / max(abs(dt), 1e-3), ty = (rv.y > 0.0 ? ${f(H)} - py : py) / max(abs(rv.y), 1e-3), tz = ${f(D)} / di, t = min(tx, min(ty, tz)); vec3 hit = vec3(px0 + dt * t, py + rv.y * t, di * t);
  vec3 warm = mix(vec3(0.92, 0.74, 0.5), vec3(0.75, 0.8, 0.8), step(0.7, id)), room = warm * 0.5; if (t == ty) room = rv.y > 0.0 ? warm * 0.42 + vec3(1.5, 1.25, 0.8) * step(abs(fract(hit.x / ${f(W)} * 2.0) - 0.5), 0.3) * step(abs(fract(hit.z / 2.6) - 0.5), 0.1) : vec3(0.42, 0.3, 0.19); else if (t == tz) room = warm * (0.55 + 0.25 * step(0.5, vn(vec3(hit.xy * 1.3, id * 9.0)))) - 0.18 * step(hit.y, ${f(H * 0.42)}) * step(0.45, vn(vec3(hit.x * 0.9, id * 20.0, 1.0)));
  room *= mix(1.0, 0.35, smoothstep(0.0, ${f(D)}, hit.z) * 0.6); float on = mix(0.9, step(0.22, id) * 1.35 + 0.12, uNight), fr = pow(1.0 - di, 3.0);`;
// 靠近時換成真的房間：一整格窗戶一起打開（看那一格的中心有多遠），不會切在窗戶中間
const GONE = (cen, near) => `float far = length(cameraPosition - ${cen}) - ${f(near)}; if (uReveal > 0.5 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > smoothstep(0.0, 1.2, far) + (far > 1.2 ? 1.0 : 0.0) - 0.001) discard;`;
const PANE = `{ ${LENS} ${RING} vec3 w = normalize(vWn), tang = normalize(vec3(cq.y, 0.0, -cq.x)); float ux = (cp / ${f(BAY)} + 0.5) * 21.0 + 700.0, uy = vPw.y - ${f(SPIRE.y + FLOOR[4])} + 440.0, py = mod(uy, 4.4); float mx = abs(fract(ux / 2.3333) - 0.5), pxl = length(fwidth(vPw)) / 2.4; float bar = smoothstep(0.462 - pxl, 0.478, mx) * exp(-pxl * 4.0);
  if (bar < 0.5) { float bk = (floor(cp / ${f(BAY)} + 0.5)) * ${f(BAY)} + ${f(YAW)}; ${GONE('vec3(' + C + '.x + sin(bk) * 56.0, vPw.y - py + 2.2, ' + C + '.y + cos(bk) * 56.0)', 33)} } ${INSIDE(7, 4.4, 8)}
  diffuseColor.rgb = mix(vec3(0.05, 0.16, 0.24) * (1.0 - uNight * 0.6), vec3(0.09, 0.1, 0.12), bar); totalEmissiveRadiance += (1.0 - bar) * (room * on * mix(vec3(0.384, 0.533, 0.62), mix(vec3(1.16, 0.8, 0.46), vec3(0.6, 0.98, 1.0), step(0.86, id)), uNight) + vec3(0.2, 0.45, 0.7) * (0.12 + fr * 0.6) * (1.0 - uNight * 0.8)); ${EDGE} }`;
const TPANE = `{ ${LENS} ${RING} vec3 w = normalize(vWn), tang = normalize(vec3(w.z, 0.0, -w.x) + 1e-5); float tk = (floor(cp / 0.5235988) + 0.5) * 0.5235988 + ${f(YAW)}; vec2 tc = ${C} + vec2(sin(tk), cos(tk)) * ${f(RT)}; /* 以塔心為準，窗簾才不會碎 */ float ux = atan(w.x, w.z) * 5.6 + dot(vPw.xz - tc, tang.xz) + 700.0, uy = vPw.y - ${f(SPIRE.y + TBASE + PLINTH)} + 340.0, py = mod(uy, ${f(TF)}); ${GONE('vec3(tc.x, vPw.y - py + 1.7, tc.y)', 23)} ${INSIDE(3.2, 3.4, 5)}
  float cur = step(0.55, id) * step(0.3, abs(fract(ux / 3.2) - 0.5)) * (0.8 + 0.2 * sin(ux * 22.0)); room = mix(room, vec3(0.62, 0.72, 0.8), cur * 0.8); diffuseColor.rgb *= 0.4 - uNight * 0.2; totalEmissiveRadiance += room * on * mix(vec3(0.36, 0.44, 0.5), mix(vec3(1.2, 0.84, 0.5), vec3(0.66, 0.98, 1.0), step(0.86, id)), uNight) + vec3(0.12, 0.42, 0.72) * (0.2 + fr * 0.5) * (1.0 - uNight * 0.8); ${EDGE} }`;
// 屋內：燈光是自己的，白天晚上都看得清楚；朝上的面亮、朝下的面暗，家具才有立體感
const ROOM = `{ ${CUTY} vec3 w = normalize(vWn), e = normalize(cameraPosition - vPw); float q = 0.62 + 0.2 * w.y + 0.16 * abs(dot(w, e)) + 0.08 * w.x; totalEmissiveRadiance += diffuseColor.rgb * q * mix(vec3(0.72, 0.64, 0.52), vec3(0.98, 0.82, 0.6), uNight); }`;
const AQUA = `{ ${CUTY} float a = vn(vec3(vPw.xz * 1.6, vPw.y * 1.2 - uT * 0.5)), b = vn(vec3(vPw.xz * 3.7 + uT * 0.4, vPw.y * 3.0 - uT * 0.9)); vec3 w = normalize(vWn); totalEmissiveRadiance += mix(diffuseColor.rgb * (0.62 + 0.34 * a + 0.25 * max(w.y, 0.0)), diffuseColor.rgb * 0.7 + vec3(0.3, 0.42, 0.42), (1.0 - smoothstep(0.01, 0.07, abs(a - b))) * 0.5); }`;
Object.assign(MAT, {
  city: painterly(T(), { grain: 0.5 }),
  shell: painterly(T({ side: THREE.DoubleSide }), { grain: 0.28, extra: TILE }),
  tshell: painterly(T({ side: THREE.DoubleSide }), { grain: 0.3, extra: `{ ${LENS} ${INNER} ${EDGE} }` }), // 塔樓的淺色外牆
  dark: painterly(T(), { grain: 0.35, extra: `{ ${LENS} ${EDGE} }` }), // 外殼的深灰骨架
  solar: painterly(T(), { grain: 0.1, extra: SOLAR }),
  pane: painterly(T(), { grain: 0.1, extra: PANE }),
  tpane: painterly(T(), { grain: 0.1, extra: TPANE }),
  tleaf: painterly(T({ side: THREE.DoubleSide }), { grain: 0.9, extra: `{ ${LENS} }` }), // 塔樓陽台上的植物
  room: painterly(T(), { grain: 0.45, extra: ROOM }),
  green: painterly(T({ side: THREE.DoubleSide }), { grain: 0.8, extra: ROOM }),
  aqua: painterly(T(), { grain: 0.2, extra: AQUA }),
  dome: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }),
  glowS: Object.assign(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.5, 1.5, 1.5) }), { onBeforeCompile: (sh) => { Object.assign(sh.uniforms, { uLens: AIR.lens, uLensD: AIR.lensD }); sh.fragmentShader = sh.fragmentShader.replace('void main() {', `uniform vec4 uLens; uniform float uLensD; void main() { ${LENS}`); }, customProgramCacheKey: () => 'glowS' }),
  glowR: Object.assign(new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.4, 1.4, 1.4) }), { onBeforeCompile: (sh) => { Object.assign(sh.uniforms, { uLens: AIR.lens, uCutY: AIR.cutY }); sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vPw; void main() {').replace('#include <project_vertex>', '#include <project_vertex>\n { vec4 q = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n q = instanceMatrix * q;\n#endif\n vPw = (modelMatrix * q).xyz; }'); sh.fragmentShader = sh.fragmentShader.replace('void main() {', `uniform vec4 uLens; uniform float uCutY; varying vec3 vPw; void main() { ${CUTY}`); }, customProgramCacheKey: () => 'glowR' }),
  flow: new THREE.ShaderMaterial({ fog: false, uniforms: { t: AIR.time, uLens: AIR.lens, uCutY: AIR.cutY }, vertexShader: 'attribute vec3 color; varying vec2 q; varying vec3 n, c, vPw; void main(){ q = uv; c = color; vec4 p = vec4(position, 1.0); vec3 m = normal;\n#ifdef USE_INSTANCING\n p = instanceMatrix * p; m = mat3(instanceMatrix) * m;\n#endif\n n = normalMatrix * m; p = modelMatrix * p; vPw = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform float t, uCutY; uniform vec4 uLens; varying vec2 q; varying vec3 n, c, vPw; void main(){ ${CUTY} float s = fract(q.x * 9.0 - t * 0.8), k = smoothstep(0.0, 0.3, s) * smoothstep(0.75, 0.4, s); gl_FragColor = vec4(mix(c, vec3(0.8, 1.0, 1.1), k * 0.75) * (0.7 + 0.45 * abs(normalize(n).z)), 1.0); }` }),
});
for (const k of ['shell', 'tshell', 'dark', 'solar', 'pane', 'tpane']) INKS[k] = inkShell; for (const k of ['city', 'room', 'aqua', 'panel', 'windows']) INKS[k] = inkCity;
export const NOINK = new Set(['glow', 'glowS', 'glowR', 'flow', 'green', 'tleaf', 'dome', 'leaf', 'blade']);

export const CITY = new THREE.Matrix4().makeRotationY(YAW).setPosition(SPIRE.x, SPIRE.y, SPIRE.z);
// 城市座標裡的一個位置和方向 → 放模組用的矩陣
export const place = (x, y, z, ry = 0, s = 1) => CITY.clone().multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(s, s, s)));

// 交給顯示卡以後，記憶體裡的那一份就不用留（顯示卡斷線時整頁會重新載入，見 main.js）
const drop = function () { this.array = null; }, spare = (g) => { for (const a of [g.index, ...Object.values(g.attributes)]) if (!a.isInterleavedBufferAttribute) a.onUpload(drop); };
// 同一個模組放很多份：靠近的那幾份畫得完整，遠的用簡化過的，看不到的不畫
export class Field {
  constructor(scene, b, list, { near = 34, cast = false, most = 4 } = {}) {
    const bins = new Map(); for (const g of b.parts) { const k = `${g.userData.mt}|${g.userData.ol > 0 && !NOINK.has(g.userData.mt) ? 1 : 0}`; (bins.get(k) ?? bins.set(k, []).get(k)).push(g); } b.parts = [];
    this.list = list; this.near = near; this.most = most; this.key = ''; this.tris = 0; this.sets = [[], [], [], []]; // 貼近、近、中、遠：各自選精細度，旁邊那幾座才不會跟著眼前這座一起畫到最細
    const box = new THREE.Box3();
    for (const [k, L] of bins) { const [mt, ol] = k.split('|'), g = merge(L); L.forEach((x) => x.dispose()); simplify(g); g.computeBoundingBox(); g.computeBoundingSphere(); box.union(g.boundingBox); spare(g); this.tris += g.userData.lods[0][1] / 3;
      for (const S of this.sets) { const x = twin(g), m = new THREE.InstancedMesh(x, MAT[mt], list.length); m.userData.skip = true; m.userData.inner = mt === 'room'; m.userData.soft = /leaf|green/.test(mt) ? 6 : mt === 'tshell' ? 5 : this.most; m.count = 0; m.visible = false; m.raycast = () => {}; m.castShadow = m.userData.cast = cast && !NOINK.has(mt); m.receiveShadow = !NOINK.has(mt); if (m.castShadow) { shadowLod(m, 3); const a = m.onBeforeShadow, z = m.onAfterShadow; /* 畫面外的那幾份不畫，但影子可能落進畫面，所以影子照樣算全部 */ m.onBeforeShadow = (...x) => { a(...x); m.count = m.userData.all; }; m.onAfterShadow = (...x) => { z(...x); m.count = m.userData.seen; }; } if (mt === 'dome') m.renderOrder = 4; scene.add(m); S.push(m); if (ol === '1') { const o = new THREE.InstancedMesh(twin(g), INKS[mt] ?? ink, list.length); o.userData = { skip: true, line: true, soft: m.userData.soft }; o.renderOrder = 1.5; o.count = 0; o.visible = false; o.raycast = () => {}; o.instanceMatrix = m.instanceMatrix; scene.add(o); S.push(o); o.userData.of = m; } } }
    const sp = box.getBoundingSphere(new THREE.Sphere()); this.ball = new THREE.Sphere(); this.rad = this.ball.radius = sp.radius; this.at = list.map((m) => sp.center.clone().applyMatrix4(m));
  }
  // show：回傳這一份要不要畫
  update(cam, show = null, far = 1) { // far = 0：遠的那幾份不投影子（站在屋裡或近看時，用不到）
    if (this.farCast !== far) { this.farCast = far; for (const m of [...this.sets[2], ...this.sets[3]]) if (!m.userData.line) m.castShadow = !!far && m.userData.cast; }
    const G = [[], [], [], []], near = [1e9, 1e9, 1e9, 1e9], seen = [0, 0, 0, 0]; this.at.forEach((p, i) => { if (show && !show(i, p)) return; const d = Math.max(0, cam.distanceTo(p) - this.rad), g = d < this.near * 0.2 ? 0 : d < this.near ? 1 : d < 100 ? 2 : 3; this.ball.center.copy(p); const v = VIEW.f.intersectsSphere(this.ball); G[g].push([i, v ? Math.round(d / 8) : 1e4 + i]); seen[g] += +v; near[g] = Math.min(near[g], d); });
    // 看得到的排前面，其中近的又排前面；畫的時候只畫前面那幾份
    for (const L of G) L.sort((a, b) => a[1] - b[1] || a[0] - b[0]); const key = `${G.map((L) => L.map((x) => x[0]))}|${G.map((L) => L.length)}|${seen}`, move = key !== this.key; this.key = key;
    this.sets.forEach((S, g) => { const L = G[g], v = seen[g], top = fit(Math.max(near[g], 0.5)); for (const m of S) { const ln = m.userData.line, l = Math.min(m.userData.soft, top); /* 長條的板子、肋骨併太粗會斷，只有葉子能併到最粗 */ m.visible = (v > 0 || (L.length > 0 && m.castShadow)) && !(ln && g > 1); if (!m.visible) { m.userData.stale ||= move; continue; } m.userData.d = near[g] === 0 && m.userData.inner ? -2 : near[g]; /* 人在屋裡：先畫房間，外牆大半就被擋住了 */ if (move || m.userData.stale) { m.userData.stale = false; m.count = m.userData.all = L.length; if (!ln) { L.forEach(([i], j) => m.setMatrixAt(j, this.list[i])); m.instanceMatrix.needsUpdate = true; } if (L.length) m.computeBoundingSphere(); m.count = m.userData.seen = v; } if (m.userData.l !== l) { m.userData.l = l; setLod(m.geometry, ln ? Math.max(l, 1) : l); } } });
  }
}
export const worldOf = (x, y, z) => V(...toWorld(x, y, z));
