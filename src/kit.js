// 材質與積木工具：很多小零件併成一個 mesh，套上柔和的卡通明暗、淡淡的色斑與深藍色描邊
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { weld, merge } from './detail.js';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
export const INK = '#23303f', TAU = Math.PI * 2, PI = Math.PI;
export const ease = (k) => ((k = clamp(k)), k * k * (3 - 2 * k));
export const ang = (a) => ((((a + PI) % TAU) + TAU) % TAU) - PI;

let s = 20261229;
export const seed = (n) => { s = n; };
export const rnd = (a = 1, b) => { s = (s * 1664525 + 1013904223) % 4294967296; const r = s / 4294967296; return b === undefined ? r * a : a + r * (b - a); };
export const pick = (arr) => arr[Math.floor(rnd(arr.length))];

// 柔和的三階明暗
export const ramp = (() => {
  const n = 64, d = new Uint8Array(n), S = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  for (let i = 0; i < n; i++) { const x = i / (n - 1); d[i] = 255 * (0.32 * S(0.42, 0.56, x) + 0.4 * S(0.56, 0.7, x) + 0.28 * S(0.74, 0.98, x)); }
  const t = new THREE.DataTexture(d, n, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();

// 全部材質共用的環境參數
export const AIR = { rim: { value: new THREE.Color('#ffcf8a') }, rimK: { value: 0.35 }, /* 夜裡跟著鏡頭的一點暖光，只照人 */ fill: { value: new THREE.Color(0, 0, 0) }, time: { value: 0 }, near: { value: 0 }, wind: { value: 1 }, night: { value: 0 }, /* 問候：本城的光束閃一下 */ greet: { value: 0 }, /* 透視：畫面上的一圈（中心 xy、半徑、開多大），這圈裡比 lensD 近的外殼不畫；cutY 以上的樓板也不畫 */ lens: { value: new THREE.Vector4(0, 0, 1, 0) }, lensD: { value: 0 }, cutY: { value: 1e6 }, /* 環視時，貼在鏡頭前面的樹化開，不擋住要看的東西 */ clear: { value: 0 }, /* 靠近時玻璃變透明 */ reveal: { value: 0 } };
// 走進去的時候，貼到眼前的人會化開，不會整張臉塞滿畫面
const MELT = (d) => `if (uNear > 0.5) { float q = ${d}; if (q < 0.7 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > smoothstep(0.4, 0.68, q)) discard; }`;
export const GRAIN = (() => { const n = 32, d = new Uint8Array(n ** 3); let q = 7; for (let i = 0; i < d.length; i++) { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; d[i] = q >>> 24; } const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return { value: t }; })();
// 影子的邊緣要查 16 次才柔和，但大部分地方整片亮或整片暗：先查四角和中間 5 次，都一樣就不用再查
{ const C = THREE.ShaderChunk, K = 'shadowmap_pars_fragment', S = C[K], a = 'uv -= f * texelSize;', i = S.indexOf(a) + a.length, j = S.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )'), q = ([x, y]) => `texture2DCompare( shadowMap, uv + vec2( ${x}.0, ${y}.0 ) * texelSize, shadowCoord.z )`;
  if (i > a.length && j > i) C[K] = `${S.slice(0, i)}\n float five = ${[[-1, -1], [2, -1], [-1, 2], [2, 2], [0, 0]].map(q).join(' + ')};\n if (five < 0.5) shadow = 0.0; else if (five < 4.5) {\n${S.slice(i, j)}\n }\n${S.slice(j)}`;
  // 燈火：算法和 three.js 的卡通材質一樣，只是沒點亮的、照不到的直接跳過。背對太陽的面本來就是暗的，不用查影子
  const L = 'lights_fragment_begin', T = C[L], p = T.indexOf('#if ( NUM_POINT_LIGHTS > 0 )'), z = T.indexOf('#if ( NUM_SPOT_LIGHTS > 0 )'); C[L] = `${T.slice(0, p)}
  #if defined( TOON ) && defined( USE_GRADIENTMAP ) && NUM_POINT_LIGHTS > 0
  // 三盞燈都在岩台，白天沒點、離得遠的整段跳過
  vec3 l0 = pointLights[0].position - geometryPosition; if (pointLights[0].color.r > 0.0 && dot(l0, l0) < 400.0) { vec3 sum = vec3(0.0); for (int i = 0; i < NUM_POINT_LIGHTS; i++) { vec3 v = pointLights[i].position - geometryPosition, lc = pointLights[i].color; float d2 = dot(v, v) + 1e-5, k = pointLights[i].distance, x = d2 / (k * k); if (x < 1.0 && lc.r > 0.0) { float w = 1.0 - x * x; sum += lc * (min(pow(d2, -0.5 * pointLights[i].decay), 100.0) * w * w * texture2D(gradientMap, vec2(dot(geometryNormal, v) * inversesqrt(d2) * 0.5 + 0.5, 0.0)).r); } }
    reflectedLight.directDiffuse += sum * RECIPROCAL_PI * material.diffuseColor; }
  #else
${T.slice(p, z)}
  #endif
${T.slice(z).replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (getShadow\( directionalShadowMap[^;]*\)) : 1\.0;/, `#ifdef TOON
    if ( receiveShadow && dot( geometryNormal, directLight.direction ) > -0.17 ) directLight.color *= $1;
    #else
    $&
    #endif`)}`; }
const NOISE = `
  float h31(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  // 先算好的 32×32×32 顆粒，查一次就好；每個點自己算八次雜湊太慢
  uniform sampler3D uGrain; float vn(vec3 p){ vec3 i = floor(p), f = p - i; return textureLod(uGrain, (i + 0.5 + f * f * (3.0 - 2.0 * f)) / 32.0, 0.0).r; }`;
export function painterly(mat, { grain = 1, rim = false, bind = false, melt = rim, sway = 0, extra = '' } = {}) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uRim: AIR.rim, uRimK: AIR.rimK, uFill: AIR.fill, uNear: AIR.near, uT: AIR.time, uWind: AIR.wind, uGrain: GRAIN, uNight: AIR.night, uLens: AIR.lens, uLensD: AIR.lensD, uCutY: AIR.cutY, uReveal: AIR.reveal, uClear: AIR.clear });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vPw; ${bind ? 'varying vec3 vPn;' : ''} varying vec3 vWn; uniform float uT, uWind;${rim && melt ? ' attribute float ol; varying float vOl;' : ''}`)
      .replace('#include <project_vertex>', `
        vec4 pw = vec4(transformed, 1.0); vWn = objectNormal; ${rim && melt ? 'vOl = ol;' : ''}
        #ifdef USE_INSTANCING
          pw = instanceMatrix * pw; { mat3 im = mat3(instanceMatrix); vWn = im * (vWn / vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]))); }
        #endif
        vWn = mat3(modelMatrix) * vWn;
        pw = modelMatrix * pw; ${sway ? `{ float k = ${sway.toFixed(3)} * uWind; vec3 q = vec3(sin(uT * 1.7 + pw.x * 0.6 + pw.z * 0.4) + 0.4 * sin(uT * 4.1 + pw.x * 2.3), 0.35 * sin(uT * 2.3 + pw.z), cos(uT * 1.4 + pw.z * 0.7)) * k; pw.xyz += q; }` : ''}
        vPw = pw.xyz; ${bind ? 'vPn = position;' : ''} vec4 mvPosition = viewMatrix * pw; gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vPw; ${bind ? 'varying vec3 vPn;' : '\n#define vPn vPw\n'} varying vec3 vWn; uniform vec3 uRim, uFill; uniform float uRimK, uNear, uT, uNight, uLensD, uCutY, uReveal, uClear; uniform vec4 uLens;${rim && melt ? ' varying float vOl;' : ''}${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float away = length(vViewPosition), a = 0.5, b = 0.5, c = 0.5; // 細的顆粒遠了就看不到，不用查；顆粒很淡的玻璃、白牆，近看也分不出來，查得更少
          ${grain > 0.15 || /\b[abc]\b/.test(extra) ? 'a = vn(vPn * vec3(1.1, 1.7, 1.1));' : ''}
          ${grain > 0.15 ? `if (away < ${grain > 0.5 ? '70.0' : '32.0'}) b = mix(vn(vPn * vec3(7.0, 3.4, 7.0) + 9.0), 0.5, smoothstep(${grain > 0.5 ? '40.0, 70.0' : '18.0, 32.0'}, away));` : ''} ${grain > 0.5 ? 'if (away < 22.0) c = mix(vn(vPn * vec3(26.0, 11.0, 26.0)), 0.5, smoothstep(13.0, 22.0, away));' : ''}
          ${grain > 0.15 ? `float n = a * 0.5 + b * 0.32 + c * 0.18 - 0.5; diffuseColor.rgb *= 1.0 + n * ${(0.34 * grain).toFixed(3)} * vec3(0.95, 1.05, 1.15);` : ''} ${extra} }`)
      .replace('#include <opaque_fragment>', `${melt ? MELT('length(vViewPosition)') : ''}
        ${rim ? `{ float nv = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), rk = pow(1.0 - nv, 2.6)${melt ? ' * smoothstep(0.0, 0.3, vOl)' : ''}; /* 眼睛、腮紅、鼻子這些沒有描邊的小零件，也不加邊光，臉才乾淨 */ outgoingLight += (uRim * rk * uRimK * 1.6 + uFill * (0.45 + 0.55 * nv) * smoothstep(17.0, 4.0, length(vViewPosition))) * diffuseColor.rgb; }` : ''}
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => `p${grain}${rim}${bind}${melt}${sway}${extra}`; return mat;
}
export const T = (o = {}) => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, ...o });
// 岩石：一層一層的紋路，朝上的地方長青苔
const ROCK = `{ float up = normalize(vWn).y, l = vn(vPw * vec3(0.5, 3.2, 0.5)), m0 = vn(vPw * 2.6); diffuseColor.rgb *= 0.78 + 0.44 * l;
  if (away < 120.0) { float k = smoothstep(120.0, 50.0, away), s = vPw.y * 0.62 + vn(vPw * vec3(0.3, 0.12, 0.3)) * 2.6, t = abs(fract(s) - 0.5), px = fwidth(s); diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.86, 0.9, 1.0), vec3(1.16, 1.06, 0.94), h31(vec3(floor(s), 3.0, 1.0))), k * 0.8); /* 一層一個顏色 */ diffuseColor.rgb *= 1.0 - 0.42 * k * smoothstep(0.455 - px, 0.5, t); /* 層和層中間的縫 */
    float p = vn(vPw * vec3(0.42, 0.26, 0.42) + 5.0) + 0.24 * (fract(s) - 0.5) + (m0 - 0.5) * 0.3; diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.15, 0.25, 0.05), vec3(0.34, 0.45, 0.1), b), k * 0.85 * smoothstep(0.56, 0.68, p)); } /* 一塊一塊的苔，從縫裡長出來 */
  float m = smoothstep(0.55, 0.85, up + (m0 - 0.5) * 0.7); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.26, 0.05) * (0.8 + 0.5 * b), m * 0.75); }`;
// 地面：平的地方是草，陡的地方露出岩層
// 雲的影子：慢慢滑過山谷
const CLOUD = `if (uNight < 0.9) { float q = vn(vec3(vPw.x * 0.0105 + uT * 0.016, 3.7, vPw.z * 0.0105 + uT * 0.006)); diffuseColor.rgb *= 1.0 - smoothstep(0.52, 0.68, q) * 0.3 * (1.0 - uNight) * vec3(1.0, 0.9, 0.72); }`;
const LAND = `{ float up = normalize(vWn).y, r = up > 0.93 ? 0.0 : smoothstep(0.84, 0.66, up + (vn(vPw * 0.32) - 0.5) * 0.16); vec3 k = vec3(0.0); if (r > 0.0) { k = mix(vec3(0.115, 0.1, 0.115), vec3(0.3, 0.26, 0.25), vn(vPw * vec3(0.16, 0.8, 0.16))); k *= (0.66 + 0.62 * vn(vPw * vec3(0.9, 0.14, 0.9))) * (0.74 + 0.5 * smoothstep(0.3, 0.6, vn(vPw * vec3(0.35, 1.9, 0.35)))) * mix(1.0, 0.62 + 0.62 * smoothstep(0.44, 0.52, vn(vPw * vec3(0.55, 2.6, 0.55))), exp(-away * 0.01)); } diffuseColor.rgb = mix(diffuseColor.rgb * (0.82 + 0.36 * vn(vPw * 0.11 + 3.0)), k, r); }`;
// 白色外殼：看得出一片一片的板子
const PANEL = `{ vec3 w = normalize(vWn); vec2 g = abs(w.y) > 0.75 ? vPw.xz / 3.2 : vec2(atan(vPw.z, vPw.x) * 0.0 + (vPw.x + vPw.z) / 4.4, vPw.y / 3.0); vec2 f = abs(fract(g) - 0.5); float px = max(fwidth(g.x), fwidth(g.y)); diffuseColor.rgb *= 1.0 - 0.2 * smoothstep(0.485 - px, 0.5, max(f.x, f.y)) * exp(-px * 5.0); }`;
// 高樓：窗戶在這裡畫，不做成幾何。太遠時淡成平均亮度，不會閃爍
const WINDOWS = `{ vec3 w = normalize(vWn); if (abs(w.y) < 0.6) { vec2 t = normalize(vec2(-w.z, w.x) + 1e-5), g = vec2(dot(vPw.xz, t) / 0.85, vPw.y / 1.15), f = fract(g); float px = max(fwidth(g.x), fwidth(g.y)), far = smoothstep(0.3, 0.9, px), id = h31(vec3(floor(g), 7.0)), on = mix(step(0.42, id), 0.58, far), k = mix(step(0.2, f.x) * step(f.x, 0.8) * step(0.22, f.y) * step(f.y, 0.8), 0.35, far); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.06, 0.24, 0.5), k * 0.62); totalEmissiveRadiance += mix(vec3(1.0, 0.62, 0.24), vec3(0.36, 0.8, 1.0), step(0.78, id)) * k * on * uNight * 1.15; } }`;
const CLEAR = `if (uClear > 0.5 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > smoothstep(uClear * 0.55, uClear, away)) discard;`;
export const MAT = {
  toon: painterly(T(), { grain: 0.8 }),
  rock: painterly(T(), { grain: 1.3, extra: ROCK }),
  land: painterly(T(), { grain: 1.2, extra: LAND + CLOUD }),
  panel: painterly(T(), { grain: 0.3, extra: PANEL }),
  windows: painterly(T(), { grain: 0.25, extra: WINDOWS }),
  leaf: painterly(T(), { sway: 0.03, grain: 1.3, extra: CLEAR + CLOUD }),
  bark: painterly(T(), { grain: 0.8, extra: CLEAR }),
  blade: painterly(T({ side: THREE.DoubleSide }), { sway: 0.045, grain: 0.9 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.5, 1.5, 1.5) }),
};
MAT.blade.name = 'blade';
export const skinToon = painterly(T(), { grain: 0.34, rim: true, bind: true }), handToon = painterly(T({ emissive: '#3a1e10', emissiveIntensity: 0.4 }), { grain: 0.3, rim: true, bind: true, melt: false });

export const ink = new THREE.ShaderMaterial({
  side: THREE.BackSide, fog: true,
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { ink: { value: new THREE.Color(INK) }, k: { value: 0.0014 }, maxT: { value: 0.016 } }]),
  vertexShader: `uniform float k, maxT;
    #include <common>
    #include <fog_pars_vertex>
    #include <skinning_pars_vertex>
    void main() {
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      #ifdef USE_INSTANCING
        transformed = (instanceMatrix * vec4(transformed, 1.0)).xyz; objectNormal = mat3(instanceMatrix) * objectNormal;
      #endif
      vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
      mvPosition.xyz += normalize(normalMatrix * objectNormal) * min(-mvPosition.z * k, maxT);
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: `uniform vec3 ink;
    #include <common>
    #include <fog_pars_fragment>
    void main() { gl_FragColor = vec4(ink, 1.0);
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
});
// 城市的墨線粗一點；外殼的墨線跟著透視一起化開
export const LENS = 'if (uLens.w > 0.0 && 1.0 / gl_FragCoord.w < uLensD && length(gl_FragCoord.xy - uLens.xy) < uLens.z * uLens.w) discard;', CUTY = 'if (uLens.w > 0.0 && vPw.y > uCutY && length(gl_FragCoord.xy - uLens.xy) < uLens.z * uLens.w) discard;';
export const inkCity = ink.clone(); inkCity.uniforms.maxT.value = 0.045; inkCity.uniforms.k.value = 0.0012;
export const inkShell = inkCity.clone(); Object.assign(inkShell.uniforms, { uLens: AIR.lens, uLensD: AIR.lensD }); inkShell.fragmentShader = ink.fragmentShader.replace('uniform vec3 ink;', 'uniform vec3 ink; uniform vec4 uLens; uniform float uLensD;').replace('void main() {', `void main() { ${LENS}`);
export const INKS = {}; // 材質名稱 → 用哪一種墨線
// 人物用的墨線：每個零件粗細不同，顏色帶一點布料本身的顏色
export const skinInk = ink.clone(); skinInk.vertexColors = true; skinInk.uniforms.k.value = 0.0013; skinInk.uniforms.maxT.value = 0.008; skinInk.uniforms.uNear = AIR.near;
skinInk.vertexShader = ink.vertexShader.replace('uniform float k, maxT;', 'uniform float k, maxT; attribute float ol; varying vec3 vTone; varying float vNear;').replace('* min(-mvPosition.z * k, maxT);', '* min(-mvPosition.z * k, maxT) * ol;\n vTone = color.rgb; vNear = length(mvPosition.xyz);').replace('#include <fog_vertex>', 'if (ol < 0.02) gl_Position = vec4(3.0, 3.0, 3.0, 1.0);\n #include <fog_vertex>');
skinInk.fragmentShader = ink.fragmentShader.replace('uniform vec3 ink;', 'uniform vec3 ink; varying vec3 vTone; varying float vNear; uniform float uNear;').replace('void main() {', `void main() { ${MELT('vNear')}`).replace('vec4(ink, 1.0)', 'vec4(mix(ink, vTone * vec3(0.46, 0.3, 0.22), 0.7), 1.0)');

const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), V2 = (x, y) => new THREE.Vector2(x, y);
export const dark = (c, k = 0.82) => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`, mixc = (a, b, k) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;
export const Q = { k: 1 }; // 圓滑程度：路人用比較少的面

// 座標慣例：x、z 為中心，y 為底部；物件正面朝 +z
export class Builder {
  constructor() { this.parts = []; this.frames = []; this.ol = 1; this.mt = 'toon'; this.sm = 0; }
  line(k) { this.ol = k; return this; } // 之後加進來的零件，墨線要多粗（0 是不描邊）
  use(m) { this.mt = m; return this; } // 之後的零件用哪種材質
  fine(k = 1) { this.sm = k; return this; } // 小東西：離遠就不畫
  at(x, y, z, ry = 0, f, scale = 1) { this.frames.push(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(scale, scale, scale))); f(this); this.frames.pop(); return this; }
  add(geo, color, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, scale, order = 'XYZ', tint = 0 } = {}) {
    const g = geo; for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal' && !(name === 'uv' && this.mt === 'flow')) g.deleteAttribute(name); if (!g.index) weld(g);
    g.applyMatrix4(m4.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, order)), scale ? V(...scale) : one));
    for (let i = this.frames.length - 1; i >= 0; i--) g.applyMatrix4(this.frames[i]);
    const n = g.attributes.position.count, c = new Float32Array(n * 3);
    if (typeof color === 'function') { const a = g.attributes.position; for (let i = 0; i < n; i++) { col.set(color(a.getX(i), a.getY(i), a.getZ(i))); col.toArray(c, i * 3); } } else { col.set(color); for (let i = 0; i < n; i++) col.toArray(c, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); Object.assign(g.userData, { ol: this.ol, mt: this.mt, sm: this.sm, tint }); this.parts.push(g); return this;
  }
  box(w, h, d, color, x = 0, y = 0, z = 0, o = {}) { const r = Math.min(o.r ?? 0, Math.min(w, h, d) * 0.49); return this.add(r < 0.003 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, o.seg ?? (r > 0.03 ? 2 : 1), r), color, x, y + h / 2, z, o); }
  cyl(rt, rb, h, color, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.CylinderGeometry(rt, rb, h, sg(o.seg ?? 14), 1, o.open ?? false), color, x, y + h / 2, z, o); }
  ball(r, color, x = 0, y = 0, z = 0, o = {}) { const n = sg(o.seg ?? 14); return this.add(new THREE.SphereGeometry(r, n, Math.max(4, Math.ceil(n * 0.7))), color, x, y, z, o); }
  ring(R, r, color, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.TorusGeometry(R, r, o.tube ?? 7, sg(o.seg ?? 22), o.arc ?? TAU), color, x, y, z, o); }
  lathe(prof, color, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.LatheGeometry(prof.map(([a, b]) => V2(Math.max(a, 0.0005), b)), sg(o.seg ?? 18)), color, x, y, z, o); }
  tube(points, r, color, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((a) => V(...a)), o.closed), o.seg ?? 18, r, o.tube ?? 6, o.closed), color, o.x ?? 0, o.y ?? 0, o.z ?? 0, o); }
  extrude(shape, depth, color, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: o.seg ?? 14 }), color, x, y, z, o); }
  quad(a, b, c, d, color) { const g = new THREE.BufferGeometry(), P = [a, b, c, a, c, d].flat(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return this.add(g, color); }
  // 從 y0 到 y1 的實心塊，斜坡用：四個角各自的頂高
  slab4(x0, x1, z0, z1, base, tops, color) { const [a, b, c, d] = tops, A = [x0, a, z0], B = [x1, b, z0], C = [x1, c, z1], D = [x0, d, z1], f = (p) => [p[0], base, p[2]]; this.quad(D, C, B, A, color).quad(f(D), f(C), C, D, color).quad(f(B), f(A), A, B, color).quad(f(C), f(B), B, C, color).quad(f(A), f(D), D, A, color); return this; }
  steps(n, w, h, d, color, x, y, z, ry = 0) { return this.at(x, y, z, ry, (b) => { for (let i = 0; i < n; i++) b.box(w, (h * (i + 1)) / n, d / n + 0.01, color, 0, 0, d / 2 - (d * (i + 0.5)) / n); }); } // 往 -z 走上去
  leaves(n, R, r, colors, x, y, z, sc = [1, 1, 1], o = {}) { const m = this.mt; this.mt = 'leaf'; for (let i = 0; i < n; i++) { const a = rnd(TAU), h = rnd(-1, 1), k = Math.sqrt(1 - h * h) * R * rnd(0.5, 1); this.add(new THREE.IcosahedronGeometry(r * rnd(0.65, 1.15), o.det ?? 1), pick(colors), x + Math.cos(a) * k * sc[0], y + h * R * sc[1], z + Math.sin(a) * k * sc[2], { ry: rnd(3), rx: rnd(3), scale: [1, o.flat ?? 0.8, 1] }); } this.mt = m; return this; }
  // 依材質、描不描邊、是不是小東西分開併起來
  build({ cast = true, receive = true, cell = 0, live = false } = {}) {
    const bins = new Map(), box = new THREE.Box3(), c = V(), G = new THREE.Group();
    for (const g of this.parts) { let k = `${g.userData.mt}|${g.userData.ol > 0 ? 1 : 0}|${g.userData.sm}`; if (cell) { box.setFromBufferAttribute(g.attributes.position).getCenter(c); k += `|${Math.floor(c.x / cell)}|${Math.floor(c.z / cell)}`; } (bins.get(k) ?? bins.set(k, []).get(k)).push(g); }
    for (const [k, list] of bins) { const [mt, ol, sm] = k.split('|'), g = merge(list); list.forEach((x) => x.dispose()); const mesh = new THREE.Mesh(g, MAT[mt]); mesh.castShadow = cast && mt !== 'glow'; mesh.receiveShadow = receive; mesh.userData = { ...mesh.userData, scenery: !live, sm: +sm, mt }; if (ol === '1' && mt !== 'glow') { const o = new THREE.Mesh(g, INKS[mt] ?? ink); o.renderOrder = 1.5; /* 墨線在東西後面，等東西畫完再畫，大部分就不用上色 */ o.raycast = () => {}; o.userData.line = true; mesh.add(o); mesh.userData.riga = o; } G.add(mesh); }
    this.parts = []; return G;
  }
}
const sg = (n) => Math.max(5, Math.round(n * Q.k));
export const B = () => new Builder();

// 有厚度的布片：f(u, v) 給位置
export const sheet = (b, f, nu, nv, c, th = 0.005, o = {}) => { const P = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(...f(i / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, d = a + nu + 1; I.push(a, a + 1, d + 1, a, d + 1, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const k = g.clone(), p = k.attributes.position, n = k.attributes.normal; for (let i = 0; i < p.count; i++) { p.setXYZ(i, p.getX(i) - n.getX(i) * th, p.getY(i) - n.getY(i) * th, p.getZ(i) - n.getZ(i) * th); n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); } k.setIndex(I.slice().reverse()); return b.add(g, c, 0, 0, 0, o).add(k, typeof c === 'string' ? dark(c, 0.82) : c, 0, 0, 0, o); };

export function canvasTex(w, h, draw, { repeat } = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d', { willReadFrequently: true }), w, h); /* 畫在一般記憶體裡：畫在顯示晶片上的畫布，有時候傳過去會是空的，煙和光暈就不見了 */ const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t; }
export const soft = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
