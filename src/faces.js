// 臉、頭髮、鬍子、手：每個人共用的五官做法。誰長什麼樣子寫在 crew.js
import * as THREE from 'three';
import { V, PI, TAU, rnd, pick, clamp, lerp, ease, dark, mixc, ang } from './kit.js';
import { HEAD, R } from './figure.js';

// ---- 頭骨、髮際線、髮束 ----
const skull = (k = 1, jaw = 0.16, seg = 26, f) => {
  const rows = Math.round(seg * 0.75), g = new THREE.SphereGeometry(R, seg, rows), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const u = y / R, s = f ? f(x / R, u, z / R) * (k - 0.88) + 0.88 : k; if (u < 0) { const n = 1 - jaw * u * u * 1.5; x *= n; if (z > 0) z *= 1 - jaw * 0.35 * u * u; y *= 1.02; } else x *= 1 - 0.03 * u; p.setXYZ(i, x * 1.02 * s, y * 0.98 * s, z * 0.95 * s); }
  g.computeVertexNormals(); const n = g.attributes.normal, a = V(), b = V(); for (let r = 0; r <= rows; r++) { const i = r * (seg + 1), j = i + seg; a.fromBufferAttribute(n, i).add(b.fromBufferAttribute(n, j)).normalize(); n.setXYZ(i, a.x, a.y, a.z); n.setXYZ(j, a.x, a.y, a.z); } return g;
};
const patch = (k, jaw, f) => skull(k, jaw, 38, (x, y, z) => ease((f(x, y, z) + 0.12) / 0.2)); // f 大於 0 的地方浮出頭皮，交界就是髮際線
const line = (front, side, back, peak = 0) => (x, y, z) => { const a = Math.atan2(Math.abs(x), z), t = ease((a - 0.72) / 0.5), u = ease((a - 1.5) / 0.55); return y - (((front - peak * Math.max(0, 0.35 - Math.abs(x))) * (1 - t) + side * t) * (1 - u) + back * u); };
const strand = (b, pts, r0, r1, c, seg = 7) => { const cv = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), g = new THREE.TubeGeometry(cv, seg, 1, 5), p = g.attributes.position, q = V(); for (let i = 0; i <= seg; i++) { cv.getPointAt(i / seg, q); const t = i / seg, r = (r0 + (r1 - r0) * t) * (0.22 + 0.78 * ease(t * 3.4)); for (let j = 0; j <= 5; j++) { const k = i * 6 + j; p.setXYZ(k, q.x + (p.getX(k) - q.x) * r, q.y + (p.getY(k) - q.y) * r, q.z + (p.getZ(k) - q.z) * r); } } b.add(g, c).ball(r1 * 0.98, c, ...pts.at(-1), { seg: 5 }); };
const curls = (b, n, c, f, r = 0.036) => { for (let i = 0; i < n; i++) { const [x, y, z, k = 1] = f(i, n); b.ball(r * k * rnd(0.85, 1.2), typeof c === 'function' ? c() : c, x, y, z, { seg: 6, scale: [1, rnd(0.8, 1), 1] }); } };
const onSkull = (a, h, k = 1.06) => { const w = Math.sqrt(Math.max(0, 1 - h * h)); return [Math.sin(a) * w * R * k * 1.02, h * R * k * 0.98, Math.cos(a) * w * R * k * 0.95]; }; // a：0 是正前方
const tones = (c, hi = '#a8643c') => () => pick([c, c, dark(c, 0.86), mixc(c, hi, 0.18)]);

const HAIR = {
  // 短捲髮
  curly(b, c, L) { if (L.cap) { b.add(patch(1.06, L.jaw, line(0.62, 0.0, -0.74, -0.1)), dark(c, 0.92)); curls(b, 44, tones(c), (i, n) => { const s = i % 2 ? 1 : -1, a = s * (1.12 + ((i * 0.618) % 1) * 2.0), top = L.cap(a) - 0.08, low = Math.abs(a) > 1.75 ? -0.76 : -0.5; return onSkull(a, top + (low - top) * ((i * 0.381) % 1), 1.09); }, 0.04); return; } // 戴著帽子：只留帽緣下面的頭髮
    b.add(patch(1.06, L.jaw, line(0.62, 0.0, -0.74, -0.1)), dark(c, 0.92)); curls(b, L.few ? 52 : 92, tones(c), (i, n) => { const a = (i * 2.399) % TAU, back = Math.abs(ang(a)), h = 0.98 - (i / n) * (back > 1.7 ? 1.74 : back > 0.95 ? 1.42 : 0.42); return onSkull(a, clamp(h, -0.74, 0.98), 1.1); }, L.few ? 0.046 : 0.037); },
  // 男孩：頭頂翹起來幾根
  boy(b, c, L) { b.add(patch(1.075, L.jaw, line(0.5, -0.05, -0.72)), c); for (let i = 0; i < 11; i++) { const a = -0.95 + i * 0.19; strand(b, [[Math.sin(a) * 0.06, 0.224, 0.02], [Math.sin(a) * 0.16, 0.185, Math.cos(a) * 0.145], [Math.sin(a + 0.12) * 0.198, 0.092 + (i % 3) * 0.012, Math.cos(a + 0.12) * 0.186]], 0.034, 0.01, i % 2 ? c : dark(c, 0.9)); } curls(b, 52, tones(c), (i, n) => { const r = Math.floor(i / 18); return onSkull(PI + ((i % 18) / 17 - 0.5) * (3.9 - r * 0.5), 0.55 - r * 0.45 + rnd(-0.1, 0.1), 1.08); }, 0.036); for (const [x, z, l] of [[0.02, -0.03, 0.05], [-0.02, -0.05, 0.04], [0.045, -0.055, 0.034]]) strand(b, [[x, 0.21, z], [x * 1.6, 0.225 + l, z - 0.012], [x * 2.6, 0.22 + l, z - 0.03]], 0.014, 0.004, c, 5); },
  // 頭巾底下露出來的中分頭髮
  parted(b, c, L) { b.add(patch(1.045, L.jaw, line(0.6, -0.15, -0.5, -0.2)), c); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) strand(b, [[s * 0.006, 0.196 - i * 0.004, 0.105 - i * 0.03], [s * (0.09 + i * 0.008), 0.158 - i * 0.004, 0.136 - i * 0.03], [s * 0.178, 0.065 - i * 0.01, 0.098 - i * 0.024], [s * 0.19, -0.03, 0.055]], 0.027, 0.016, i % 2 ? c : dark(c, 0.92), 8); },
  none() {},
};

// ---- 臉 ----
export function face(T, L) {
  const sk = L.skin, blush = mixc(sk, '#e8705a', 0.34), nose = mixc(sk, '#d9775c', 0.2), lip = L.lip ?? mixc(sk, '#a04a3a', 0.6), J = L.jaw;
  T.on('head', (b) => {
    b.cyl(0.05, 0.06, 0.09, sk, 0, -0.05, -0.008, { seg: 10 }); b.at(0, HEAD, 0, 0, (b) => {
      b.add(skull(1, J), sk); for (const s of [-1, 1]) { b.line(0.5).ball(0.04, sk, s * 0.198, -0.02, -0.012, { scale: [0.42, 1, 0.72], seg: 10, rz: -s * 0.12 }).line(0).ball(0.022, nose, s * 0.21, -0.018, -0.004, { scale: [0.36, 1, 0.7], seg: 7 }).ball(0.03, blush, s * 0.117, -0.064, 0.1395, { scale: [1.15, 0.74, 0.2], ry: s * 0.72, rx: 0.28, seg: 12 }); if (L.earring) b.line(0.3).ring(0.02, 0.0045, '#e0b04a', s * 0.212, -0.08, -0.008, { ry: PI / 2 - s * 0.2, seg: 14, tube: 5 }); }
      const n = L.nose ?? 1; b.line(0).ball(0.026 * n, nose, 0, -0.05, 0.187 + n * 0.012, { scale: [1, 0.86, 1], seg: 10 }).ball(0.02 * n, sk, 0, -0.018, 0.18 + n * 0.004, { scale: [0.62, 1.9, 0.9], seg: 10, rx: -0.2 }); for (const s of [-1, 1]) b.ball(0.013 * n, nose, s * 0.018 * n, -0.056, 0.186 + n * 0.004, { seg: 6 });
      if (L.beard) beard(b, L);
      if (L.lines) for (const s of [-1, 1]) { b.line(0).tube([[s * 0.128, -0.012, 0.146], [s * 0.142, -0.02, 0.131], [s * 0.147, -0.032, 0.124]], 0.0026, mixc(sk, '#8a4a34', 0.45), { seg: 4, tube: 4 }).tube([[s * 0.13, -0.028, 0.142], [s * 0.141, -0.04, 0.128]], 0.0024, mixc(sk, '#8a4a34', 0.4), { seg: 3, tube: 4 }); b.tube([[s * 0.026, 0.108, 0.168], [s * 0.06, 0.112, 0.156]], 0.0022, mixc(sk, '#8a4a34', 0.32), { seg: 3, tube: 4 }); if (!L.beard) b.tube([[s * 0.042, -0.072, 0.187], [s * 0.066, -0.096, 0.172], [s * 0.068, -0.12, 0.16]], 0.0026, mixc(sk, '#8a4a34', 0.4), { seg: 5, tube: 4 }); }
      b.line(0.7); b.at(0, 0, 0, 0, (b) => HAIR[L.hair[0]](b, L.hair[1], L), 0.97); b.line(1); // 都戴安全帽，頭髮收緊一點才不會穿出來
    });
  });
  // 眼睛、眉毛、嘴巴各有自己的骨頭，才能眨眼、笑、說話
  const e = L.eyeK ?? 1, iris = L.eye ?? '#5b3522';
  T.on('eyes', (b) => { b.line(0); for (const s of [-1, 1]) b.at(s * 0.073, 0, 0, s * 0.36, (b) => { b.ball(0.03 * e, '#fffaf2', 0, 0, 0.008, { scale: [1, 1.14, 0.3], seg: 14 }).ball(0.0258 * e, dark(iris, 0.62), -s * 0.002, -0.001, 0.0118, { scale: [1, 1.16, 0.3], seg: 14 }).ball(0.0222 * e, iris, -s * 0.002, -0.004, 0.0142, { scale: [1, 1.12, 0.28], seg: 12 }).ball(0.0162 * e, '#1f120d', -s * 0.002, 0.001, 0.0172, { scale: [1, 1.18, 0.25], seg: 10 }).ball(0.009 * e, '#ffffff', 0.008, 0.012, 0.0205, { seg: 6, scale: [1, 1.1, 0.4] }).ball(0.0046 * e, '#fff3e0', -0.009, -0.013, 0.02, { seg: 5, scale: [1, 1, 0.4] }); b.ring(0.0315 * e, 0.0048 * (L.lash ? 1.25 : 1), '#2b1710', 0, 0.0025, 0.0125, { arc: PI * 0.92, rz: PI * 0.04, seg: 12, tube: 5, scale: [1.02, 1.12, 1] }); if (L.lash) for (const [a, l] of [[0.3, 0.016], [0.62, 0.014]]) { const A = s > 0 ? a : PI - a; b.tube([[Math.cos(A) * 0.032, Math.sin(A) * 0.036, 0.012], [Math.cos(A) * (0.032 + l), Math.sin(A) * 0.036 + l * 0.75, 0.01]], 0.0034, '#2b1710', { seg: 3, tube: 4 }); } if (L.lines) b.ring(0.036, 0.0022, mixc(sk, '#8a4a34', 0.4), 0, -0.004, 0.008, { arc: PI * 0.6, rz: PI * 1.2, seg: 8, tube: 4 }); }); });
  T.on('happy', (b) => { b.line(0); for (const s of [-1, 1]) b.at(s * 0.073, -0.008, 0.012, s * 0.36, (b) => b.ring(0.028, 0.0058, '#2b1710', 0, 0, 0, { arc: PI * 0.86, rz: PI * 0.07, seg: 12, tube: 5 })); });
  for (const [n, s] of [['bL', 1], ['bR', -1]]) T.on(n, (b) => { b.line(0); const k = L.browK ?? 1; strand(b, [[-s * 0.028, -0.004, 0.008], [0, 0.007 * k, 0.005], [s * 0.032, -0.004, -0.013]], 0.0088 * k, 0.0038, L.brow ?? L.hair[1], 5); });
  T.on('smile', (b) => { b.line(0).ring(0.036, 0.0046, dark(lip, 0.72), 0, 0.022, 0.004, { arc: PI * 0.72, rz: PI * 1.14, seg: 12, tube: 5, rx: 0.12 }); if (L.lash) b.ball(0.0135, lip, 0, -0.0165, 0.004, { scale: [1.45, 0.5, 0.5], seg: 8 }); });
  T.on('open', (b) => { const g = new THREE.SphereGeometry(0.036, 14, 8, 0, TAU, PI / 2, PI / 2); b.line(0).add(g, '#6d2420', 0, 0.012, 0, { scale: [1.05, 1.15, 0.42] }).box(0.058, 0.009, 0.01, '#fffaf0', 0, 0.0, 0.006).ball(0.018, '#d9655c', 0, -0.018, 0.007, { scale: [1.1, 0.5, 0.45], seg: 8 }).box(0.074, 0.006, 0.016, dark(lip, 0.8), 0, 0.009, 0.004); });
}
// 鬍子：stubble 剛長出來、short 短、full 滿、long 長到胸口
function beard(b, L) {
  const [kind, c] = L.beard, f = kind === 'stubble', J = L.jaw, T = tones(c, '#c98a5a'), low = { stubble: 0, short: 0, full: 0.03, long: 0.06 }[kind];
  b.line(f ? 0 : 0.6).add(patch(f ? 1.014 : 1.06 + low * 0.6, J, (x, y, z) => { const m = Math.hypot(x / 0.3, (y + 0.53) / 0.13) - 1, a = Math.atan2(Math.abs(x), z), top = a < 0.9 ? -0.42 + a * 0.1 : -0.33 + ease((a - 0.9) / 0.45) * 0.42; return Math.min(top - y, 1.62 - a, z > 0 ? m * 0.3 : 1); }), f ? mixc(L.skin, c, 0.3) : c); if (f) return;
  curls(b, 44, T, (i, n) => { const a = ((i / (n - 1)) * 2 - 1) * 1.45, h = -0.52 - ((i * 5) % 4) * 0.13; return onSkull(a, clamp(h, -0.97, 0), 1.05); }, 0.022);
  if (kind === 'full') for (let i = -4; i <= 4; i++) { const a = i * 0.2; strand(b, [[Math.sin(a) * 0.125, -0.13, 0.13 - Math.abs(i) * 0.012], [Math.sin(a) * 0.12, -0.185, 0.128 - Math.abs(i) * 0.012], [Math.sin(a) * 0.07, -0.222 + Math.abs(i) * 0.007, 0.112]], 0.034, 0.016, T(), 6); }
  if (kind === 'long') for (let i = -5; i <= 5; i++) { const a = i * 0.17, l = 0.36 - Math.abs(i) * 0.02; strand(b, [[Math.sin(a) * 0.14, -0.12, 0.13 - Math.abs(i) * 0.01], [Math.sin(a) * 0.13, -0.2, 0.142 - Math.abs(i) * 0.01], [Math.sin(a) * 0.1 + 0.006 * Math.sin(i * 3), -0.27, 0.15 - Math.abs(i) * 0.007], [Math.sin(a) * 0.055, -l, 0.142]], 0.036, 0.013, T(), 8); }
  for (const s of [-1, 1]) strand(b, [[s * 0.004, -0.078, 0.199], [s * 0.034, -0.083, 0.198], [s * 0.068, -0.103, 0.175], [s * 0.084, -0.13, 0.155]], 0.02, 0.01, c, 7);
}

// ---- 手：放鬆、指、攤開、握 ----
export function hands(T, L) {
  const c = L.skin; for (const [k, s] of [['L', 1], ['R', -1]]) {
    const p = (b) => b.ball(0.035, c, 0, -0.03, 0, { scale: [0.68, 1.12, 1], seg: 10 }), fg = (b, pts, r = 0.0118) => b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => V(...q))), 4, r, 5), c).ball(r, c, ...pts.at(-1), { seg: 5 });
    T.on(`${k}0`, (b) => { b.line(0.4); p(b); for (let i = 0; i < 4; i++) { const z = 0.021 - i * 0.0145, l = [0.047, 0.054, 0.05, 0.039][i]; fg(b, [[0, -0.05, z], [-s * 0.004, -0.05 - l * 0.55, z * 1.05], [-s * 0.013, -0.05 - l, z]]); } fg(b, [[0, -0.018, 0.027], [-s * 0.006, -0.04, 0.044], [-s * 0.012, -0.062, 0.043]], 0.0132); });
    T.on(`${k}1`, (b) => { b.line(0.4); p(b); fg(b, [[0, -0.05, 0.02], [0, -0.085, 0.022], [0, -0.115, 0.021]], 0.0122); for (let i = 1; i < 4; i++) { const z = 0.02 - i * 0.0145; fg(b, [[0, -0.05, z], [-s * 0.016, -0.072, z], [-s * 0.028, -0.052, z]]); } fg(b, [[0, -0.02, 0.028], [-s * 0.016, -0.044, 0.036], [-s * 0.026, -0.058, 0.02]], 0.0132); });
    T.on(`${k}2`, (b) => { b.line(0.4); p(b); for (let i = 0; i < 4; i++) { const z = 0.022 - i * 0.0152, l = [0.052, 0.06, 0.056, 0.044][i]; fg(b, [[0, -0.05, z], [0, -0.05 - l * 0.5, z * 1.15], [s * 0.003, -0.05 - l, z * 1.3]]); } fg(b, [[0, -0.02, 0.028], [0, -0.042, 0.05], [0, -0.06, 0.06]], 0.0132); });
    T.on(`${k}3`, (b) => { b.line(0.4); p(b); for (let i = 0; i < 4; i++) { const z = 0.021 - i * 0.0145; fg(b, [[0, -0.05, z], [-s * 0.018, -0.076, z], [-s * 0.037, -0.062, z]]); } fg(b, [[0, -0.018, 0.027], [-s * 0.022, -0.03, 0.036], [-s * 0.04, -0.044, 0.024]], 0.0132); });
  }
}


export { skull, patch, line, strand, curls, onSkull, tones };
