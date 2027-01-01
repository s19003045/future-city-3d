// 天空和光：0 是日出，1 是夜晚，中間經過一段藍紫色的黃昏
import * as THREE from 'three';
import { AIR, GRAIN, V, clamp, ease, lerp } from './kit.js';

// [進度, 天頂, 靠太陽的天邊, 另一邊的天邊, 霧, 主光, 主光強度, 天光, 地面反光, 天光強度, 夜, 邊光, 半空]
const LOOK = [
  [0, '#1f5fb8', '#ffd48c', '#a8d4f2', '#c6d8e4', '#ffdcae', 3.0, '#c0d8f8', '#94987c', 1.5, 0, '#ffdca4', '#6fb2ea'],
  [0.45, '#3f549e', '#ffb070', '#9a92cc', '#b39cb4', '#ffb27c', 2.05, '#b0a8d8', '#746458', 1.45, 0.42, '#ffc08c', '#c48ea6'],
  [0.75, '#141f4e', '#6a4f8a', '#2a3a78', '#2c3666', '#93a4e4', 0.9, '#5a6cb8', '#34384a', 1.2, 0.92, '#9ab4f4', '#33478e'],
  [1, '#0a1638', '#27437c', '#1a2f62', '#1c2d58', '#94b0ee', 1.05, '#5674bc', '#2c3a4a', 1.2, 1, '#9cc4ff', '#1a3474'],
].map((r) => r.map((v) => (typeof v === 'string' ? new THREE.Color(v) : v)));
const at = (h, out) => { let i = 1; while (i < LOOK.length - 1 && LOOK[i][0] < h) i++; const a = LOOK[i - 1], b = LOOK[i], k = clamp((h - a[0]) / (b[0] - a[0])); a.forEach((v, j) => { if (v.isColor) (out[j] ??= new THREE.Color()).lerpColors(v, b[j], k); else out[j] = lerp(v, b[j], k); }); return out; };

const SKY = `varying vec3 d; uniform vec3 top, low, off, mid, sunC, sunD, moonD; uniform float t, night, up;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
  uniform highp sampler3D grain; float w(vec2 p){ vec2 i = floor(p), f = p - i; return textureLod(grain, vec3((i + 0.5 + f * f * (3.0 - 2.0 * f)) / 32.0, 0.0156), 0.0).r; } // 雲：查同一張顆粒，比自己算快很多
  float fbm(vec2 p){ return w(p) * 0.52 + w(p * 2.1 + 7.0) * 0.27 + w(p * 4.3 + 3.0) * 0.14 + w(p * 8.7) * 0.07; }
  void main(){ vec3 v = normalize(d); vec2 a = normalize(v.xz + 1e-5), s2 = normalize(sunD.xz); float side = smoothstep(-0.35, 0.98, dot(a, s2)), y = max(v.y, 0.0), s = max(dot(v, sunD), 0.0);
    vec3 hor = mix(off, low, side); float e = mix(0.13, 0.3, side); vec3 c = v.y < e ? mix(hor, mix(mid, hor, side * 0.35), smoothstep(-0.02, e, v.y)) : mix(mix(mid, hor, side * 0.35), top, smoothstep(e, e + 0.5, v.y)); c += sunC * (pow(s, 5.0) * 0.2 + pow(s, 40.0) * 0.45) * up; c = mix(c, vec3(1.0, 0.95, 0.8) * 2.2, smoothstep(0.9982, 0.9992, s) * up);
    vec2 q = v.xz / (v.y + 0.2); float f = fbm(q * 1.25 + vec2(t * 0.006, 4.0)), g = fbm(q * 2.6 + 3.0 + vec2(t * 0.009, 0.0)), m = smoothstep(0.5, 0.68, f * 0.72 + g * 0.3) * smoothstep(0.02, 0.14, v.y) * smoothstep(0.75, 0.3, v.y); vec3 lit = mix(mix(vec3(1.0, 0.98, 0.95), sunC, 0.3 + 0.35 * side), vec3(0.2, 0.28, 0.5), night), sh = mix(mix(vec3(0.62, 0.6, 0.78), low, 0.35), vec3(0.07, 0.11, 0.24), night); c = mix(c, mix(sh, lit, smoothstep(0.25, 0.72, g)), m * (0.82 - night * 0.4));
    if (night > 0.01) { vec2 u = vec2(atan(v.z, v.x) * 44.0, v.y * 66.0), i = floor(u); float r = h(i); vec2 o = fract(u) - 0.5 - (vec2(h(i + 3.0), h(i + 8.0)) - 0.5) * 0.6; c += vec3(0.86, 0.94, 1.0) * step(0.87, r) * smoothstep(0.13, 0.0, length(o)) * (0.55 + 0.45 * sin(t * (1.0 + r * 3.0) + r * 60.0)) * night * (1.0 - m) * smoothstep(0.03, 0.25, v.y) * 1.3; }
    // 月亮：白天是淡淡的一彎，晚上亮起來。畫得比真的大
    float md = dot(v, moonD); if (md > 0.985) { vec3 rx = normalize(cross(vec3(0, 1, 0), moonD)), ry = cross(moonD, rx); vec2 p = vec2(dot(v, rx), dot(v, ry)) / 0.105; float R = length(p), disc = smoothstep(1.012, 0.985, R), z = sqrt(max(0.0, 1.0 - R * R)), L = smoothstep(-0.1, 0.5, dot(vec3(p, z), normalize(vec3(0.72, 0.42, 0.42)))), cr = 0.8 + 0.2 * smoothstep(0.35, 0.65, n(p * 3.1 + 5.0)); vec3 mc = mix(vec3(0.93, 0.97, 1.0), vec3(1.0, 0.97, 0.88) * 1.15, night) * cr; c = mix(c, mc, disc * L * mix(0.62, 1.0, night)); c = mix(c, c * 1.12 + 0.02, disc * (1.0 - L) * 0.5); } c += vec3(0.4, 0.52, 0.8) * pow(max(md, 0.0), 40.0) * 0.16 * night;
    /* 加一點看不出來的雜點，漸層才不會一圈一圈 */ c *= 1.0 + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) * vec3(0.011, 0.011, 0.022); gl_FragColor = vec4(c, 1.0); }`;

const CLEAR = ['#d3ecff', '#bfe0fb', '#8cc4f2'].map((c) => new THREE.Color(c));
export function makeLight(scene) {
  const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#a87', 1.4);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { grain: GRAIN, top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, off: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunD: { value: V(-0.62, 0.17, -0.77).normalize() }, moonD: { value: V(0.496, 0.267, -0.826).normalize() }, t: AIR.time, night: AIR.night, up: { value: 1 } }, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position * 100.0, 1.0); gl_Position = p.xyww; }', fragmentShader: SKY }));
  sky.frustumCulled = false; sky.renderOrder = 5; sky.raycast = () => {}; scene.add(sky, sun, sun.target, hemi); scene.fog = new THREE.Fog('#fff', 90, 1500);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3; const cam = sun.shadow.camera; cam.near = 1; cam.far = 620;
  // 夜裡靠近看得到的三盞燈：觀測站、平板、工具箱旁的營燈
  const lamps = [[-5.6, 2.1, -8.6, '#ffb562', 9, 9], [-1.1, 0.95, -0.35, '#7fdcff', 1.6, 2.6], [0.75, 0.85, 1.25, '#ffc070', 4.2, 5]].map(([x, y, z, c, k, d]) => { const l = new THREE.PointLight(c, 0, d, 1.6); l.position.set(x, y, z); l.userData.k = k; l.userData.p = [x, y, z]; scene.add(l); return l; });
  const st = { k: 0, from: 0, goal: 0, u: 1, focus: V(), eye: V(), size: 12 }, now = [], dir = V(), r = V(), u = V(), day = V(-0.78, 0.62, 0.3).normalize(), moon = V(0.42, 0.72, 0.36).normalize();
  return {
    st, sun, sky, go(k, fast, sec = 4.2) { st.sec = sec; if (fast) { st.k = st.goal = k; st.u = 1; return; } st.from = st.k; st.goal = k; st.u = 0; }, get moving() { return st.u < 1; },
    update(dt, t) {
      if (st.u < 1) { st.u = Math.min(1, st.u + dt / st.sec); st.k = lerp(st.from, st.goal, ease(st.u)); } const N = at(st.k, now), night = N[10]; AIR.time.value = t; AIR.night.value = night;
      // 日月交接的那一刻，主光先暗到底再換方向，影子才不會跳
      const swap = clamp(Math.abs(st.k - 0.62) / 0.1); dir.copy(st.k < 0.62 ? day : moon); if (st.k < 0.62) dir.y = lerp(0.62, 0.2, st.k / 0.62), dir.normalize(); sun.color.copy(N[5]); sun.intensity = N[6] * swap; hemi.color.copy(N[7]); hemi.groundColor.copy(N[8]); hemi.intensity = N[9]; scene.fog.color.copy(N[4]); AIR.rim.value.copy(N[11]); AIR.rimK.value = 0.34; AIR.fill.value.setRGB(0.62, 0.72, 1).multiplyScalar(0.3 * night);
      const S = sky.material.uniforms; S.top.value.copy(N[1]); S.low.value.copy(N[2]); S.off.value.copy(N[3]); S.mid.value.copy(N[12]); S.sunC.value.copy(N[5]); S.up.value = clamp(1 - st.k * 1.8); /* 在冰藏城：天邊是清清的藍，雪才白得出來 */ const c = (st.cold ?? 0) * clamp(1 - st.k * 2.6); if (c > 0) { S.low.value.lerp(CLEAR[0], c * 0.85); S.off.value.lerp(CLEAR[1], c * 0.85); S.mid.value.lerp(CLEAR[2], c * 0.6); scene.fog.color.lerp(CLEAR[1], c * 0.8); }
      // 影子只算鏡頭看著的那一塊，並對齊格點，移動時不會抖
      const z = st.size, tx = (2 * z) / 2048; r.set(0, 1, 0).cross(dir).normalize(); u.copy(dir).cross(r); const f = st.focus, a = Math.round(f.dot(r) / tx) * tx, b = Math.round(f.dot(u) / tx) * tx; sun.target.position.set(0, 0, 0).addScaledVector(r, a).addScaledVector(u, b).addScaledVector(dir, f.dot(dir)); sun.position.copy(sun.target.position).addScaledVector(dir, 300); if (cam.right !== z) { cam.left = cam.bottom = -z; cam.right = cam.top = z; cam.updateProjectionMatrix(); sun.shadow.normalBias = z > 80 ? 0.2 : z > 25 ? 0.06 : 0.02; sun.shadow.bias = z > 80 ? -0.0004 : -0.0001; }
      // 在長桌旁邊時，把其中一盞搬過去照大家的臉（岩台那時候看不到）
      const near = clamp(1 - (Math.hypot(st.eye.x - 62, (st.eye.y + 20) * 1.4, st.eye.z + 196) - 14) / 14); lamps.forEach((l, i) => { l.intensity = l.userData.k * night * (0.95 + 0.05 * Math.sin(t * 7 + i * 2)); if (i) return; const T = near > 0; if (T !== l.userData.T) { l.userData.T = T; l.position.set(...(T ? [62, -18.4, -196] : l.userData.p)); l.distance = T ? 13 : 9; l.color.set(T ? '#ffc98a' : '#ffb562'); } if (T) l.intensity = near * lerp(13, 17, night); });
    },
  };
}
