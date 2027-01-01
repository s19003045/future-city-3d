// 冰藏城夜裡的極光：三道垂在天上的光簾，一陣一陣亮起來。從山谷看過去，也在雪山頂上
import * as THREE from 'three';
import { AIR, clamp, ease } from './kit.js';

const SKIRT = [[-240, 66, 1250, 230, 0.0], [330, 120, 1000, 190, 2.1], [520, 210, 1300, 230, 4.4]]; // 前後多遠（正的在廣場前方，抬頭就看得到）、下緣多高、多長、多高、起伏的起點
export const aurora = { k: 0 }; // 現在有多亮（0 到 1）

export function makeAurora(G) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { t: AIR.time, k: { value: 0 } }, vertexShader: `attribute vec4 box; attribute float s; varying vec2 q; varying float p; uniform float t;
    void main(){ q = uv; p = s; float u = uv.x - 0.5; vec3 v = vec3(u * box.z, box.y + uv.y * box.w * (0.75 + 0.25 * sin(uv.x * 9.0 + s + t * 0.11)), box.x);
      v.z += 70.0 * sin(u * 5.0 + s + t * 0.07) + 26.0 * sin(u * 13.0 - t * 0.13 + s * 2.0) + uv.y * 40.0 * sin(u * 4.0 + s); v.y += 26.0 * sin(u * 4.2 + s * 1.7 + t * 0.05) - u * u * 120.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(v, 1.0); }`, fragmentShader: `varying vec2 q; varying float p; uniform float t, k;
    float h(float x){ return fract(sin(x * 91.7 + p) * 4375.5); } float n(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h(i), h(i + 1.0), f); }
    void main(){ float ray = 0.35 + 0.65 * n(q.x * 70.0 + t * 0.35) * n(q.x * 23.0 - t * 0.22), fold = 0.45 + 0.55 * n(q.x * 7.0 + t * 0.12), up = smoothstep(0.0, 0.07, q.y) * pow(clamp(1.0 - q.y, 0.0, 1.0), 1.7), end = smoothstep(0.0, 0.16, q.x) * smoothstep(1.0, 0.84, q.x);
      vec3 c = mix(vec3(0.16, 1.0, 0.55), vec3(0.14, 0.62, 1.0), smoothstep(0.1, 0.5, q.y)); c = mix(c, vec3(0.72, 0.3, 1.0), smoothstep(0.42, 0.9, q.y)); gl_FragColor = vec4(c * (ray * fold * up * end * k * 0.85), 1.0); }` });
  const g = new THREE.BufferGeometry(), P = [], U = [], X = [], Q = [], I = [], nu = 110, nv = 5;
  SKIRT.forEach((b) => { const o = P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(0, 0, 0); U.push(i / nu, j / nv); X.push(b[0], b[1], b[2], b[3]); Q.push(b[4]); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i; I.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); } });
  for (const [n, a, w] of [['position', P, 3], ['uv', U, 2], ['box', X, 4], ['s', Q, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, w)); g.setIndex(I);
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 7; m.raycast = () => {}; m.userData.skip = true; m.visible = false; G.add(m);
  // 一分鐘一輪：暗一陣子，再慢慢亮起來
  return { update(t) { const wave = 0.42 + 0.58 * ease(clamp(0.5 + 1.1 * Math.sin(t * 0.105 + 0.6))); aurora.k = ease(clamp((AIR.night.value - 0.62) / 0.34)) * wave; mat.uniforms.k.value = aurora.k; m.visible = aurora.k > 0.004; } };
}
