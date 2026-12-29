// 雨水站的屋頂：天溝、葉子濾網、落水管，和「跟著水走」第一步下的那場雨
import * as THREE from 'three';
import { B, AIR, PI, rnd, seed } from './kit.js';
import { BAY, FLOOR, ROOM, inBay, toWorld } from './plan.js';
import { Field, place } from './skin.js';
import { PALE, GREY, STEEL, ORANGE, LEAF, pipe, flange, leafy, bend } from './props.js';
export function makeRain(scene) {
  seed(77); const b = B(), P = 3 * BAY, y0 = FLOOR[1]; b.out = true; // y=0 是四樓地板
  const Y = 8.0, Z = 7.0, bow = (x) => Z - (x * x) / 116; b.use('dark').line(0.8); for (let i = 0; i < 12; i++) { const x = -9.35 + i * 1.7; b.box(1.72, 0.12, 1.1, PALE, x, Y, bow(x), { ry: x / 60 }).box(1.72, 0.55, 0.12, PALE, x, Y, bow(x) + 0.55, { ry: x / 60 }); b.use('glowS').line(0).box(1.7, 0.04, 0.85, '#4fb8e0', x, Y + 0.16, bow(x), { ry: x / 60 }).use('dark').line(0.8); } // 天溝和裡面的水
  b.box(2.4, 1.0, 1.5, STEEL, -8.2, Y - 0.25, bow(8.2), { r: 0.15 }).box(2.0, 0.1, 1.2, GREY, -8.2, Y + 0.78, bow(8.2), { r: 0.03 }); for (let i = 0; i < 7; i++) b.line(0).box(0.06, 0.08, 1.15, ORANGE, -9.0 + i * 0.27, Y + 0.86, bow(8.2)); b.use('tleaf'); for (let i = 0; i < 16; i++) leafy(b, -8.2 + rnd(-0.9, 0.9), Y + 0.92, bow(8.2) + rnd(-0.5, 0.5), rnd(6), 0.15, 0.4, 0.1, i % 3 ? LEAF[i % 4] : '#d89a3a', 0.2);
  pipe(b, bend([[-8.4, Y - 0.2, bow(8.2)], [-8.4, 7.0, 4.0], [-8.4, 6.4, 1.8], [-8.4, 4.3, 1.8]], 0.5), 0.3, '#5cc88a', 'flow', 30); b.use('dark'); flange(b, -8.4, 5.2, 1.8, 0.32);
  const F = new Field(scene, b, [place(Math.sin(P) * ROOM.r, y0, Math.cos(P) * ROOM.r, P)], { near: 50, cast: true });
  // 雨絲
  const n = 900, pos = new Float32Array(n * 6), at = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const [a, c] = inBay(3, rnd(-17, 17), rnd(-9, 8)), [x, y, z] = toWorld(a, 56, c), u = rnd(); pos.set([x, y, z, x, y, z], i * 6); at.set([u, u + 1], i * 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('u', new THREE.BufferAttribute(at, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: AIR.time, k: { value: 0 } }, vertexShader: 'attribute float u; uniform float t; varying float a; void main(){ float e = step(1.0, u), f = fract(fract(u) * 7.31 + t * 1.5); vec3 p = position; p.y += 20.0 * (1.0 - f) + e * 0.9; p.x += (1.0 - f) * 1.6 + e * 0.07; a = 1.0 - e; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }', fragmentShader: 'uniform float k; varying float a; void main(){ gl_FragColor = vec4(0.82, 0.95, 1.0, k * (0.15 + 0.6 * a)); }' }), m = new THREE.LineSegments(g, mat); m.frustumCulled = false; m.renderOrder = 9; m.visible = false; m.raycast = () => {}; scene.add(m);
  let goal = 0; return { go: (v) => (goal = v ? 1 : 0), update(t, dt) { mat.uniforms.k.value += (goal - mat.uniforms.k.value) * Math.min(1, dt * 2); m.visible = mat.uniforms.k.value > 0.01; }, show: (cam) => F.update(cam), F };
}
void PI;
