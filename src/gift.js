// 在別的城裡留下的東西：一朵被叫醒的花、一株放進育苗池的珊瑚、一塊往外長的草地。會記住，下次來還在
import * as THREE from 'three';
import { B, TAU, PI, clamp, ease, rnd, seed, mixc } from './kit.js';
import { GIFT } from './afar.js';
import { limb } from './grown.js';
import { plant, leafy } from './props.js';
import { diary } from './memory.js';

const { sin, cos } = Math, petals = (b, x, y, z, r, n, c, mid, up = 0.5) => { b.use('tleaf').line(0); for (let i = 0; i < n; i++) leafy(b, x, y, z, (i / n) * TAU, up, r, r * 0.34, c, 0.5); b.use('glow').ball(r * 0.2, mid, x, y + r * 0.1, z, { seg: 6 }); };
const stem = (b, x, z, h, c = '#6f9a3c') => { limb(b.use('tleaf').line(0), [[x, 0, z], [x + 0.08, h * 0.5, z], [x, h, z + 0.05]], 0.05, 0.03, c, { seg: 5, tube: 5 }); plant(b, x, 0, z, 0.42, 6); };
// 海扇：一根一根分枝，攤成一片微微彎的扇子，海水可以從中間流過去
const fan = (b, x, z, a, h) => { const at = (q, r) => { const w = sin(q) * r, bow = 0.22 * w * w * h; return [x + (w * cos(a) + bow * sin(a)) * h, cos(q) * r * h, z + (bow * cos(a) - w * sin(a)) * h]; };
  const grow = (q, r, n, w) => { const L = (0.62 - 0.07 * (4 - n)) * (0.9 + 0.2 * sin(q * 9 + n)), tip = r + L; limb(b, [at(q * 0.97, r), at(q, r + L * 0.5), at(q * 1.03, tip)], w, w * 0.62, mixc('#9a4fc8', '#f0b8ff', clamp(tip / 2.3)), { seg: 3, tube: 5 }); if (n > 0) for (const k of [-1, 1]) grow(q + (k * 0.62) / (5.4 - n), tip - 0.03, n - 1, w * 0.68); else { const e = at(q * 1.03, tip); b.use('glow').ball(0.045 * h, '#ffd9ff', ...e, { seg: 4 }).use('tshell'); } };
  for (const q of [-0.95, -0.32, 0.32, 0.95]) grow(q, 0.02, 3, 0.085 * h); };
const MAKE = {
  ice: [
    (b) => { for (const [x, z, h] of [[0, 0, 2.5], [-0.8, 0.4, 1.8], [0.8, 0.3, 2.0], [0.2, -0.8, 1.6]]) { stem(b, x, z, h); petals(b, x, h, z, 0.62, 6, '#fff2e4', '#ffb040', 0.35); } },
    (b) => { for (const [x, z, h] of [[0, 0.1, 2.2], [-0.9, -0.2, 1.7], [0.7, 0.7, 1.5], [0.7, -0.7, 1.9], [-0.3, 0.9, 1.2]]) { stem(b, x, z, h, '#7f9a5c'); petals(b, x, h, z, 0.56, 5, '#4f8fe8', '#ffe070', 0.2); } },
    (b) => { limb(b.use('tshell').line(0.5), [[0, 0, 0], [0.15, 0.9, 0], [-0.05, 1.7, 0.1]], 0.16, 0.08, '#8a5c3a', { seg: 7, tube: 6 }); b.line(0).leaves(7, 0.7, 0.6, ['#f7b6cc', '#f39ab8', '#ffd9e4'], 0, 2.3, 0, [1.1, 0.8, 1.1]); for (let i = 0; i < 9; i++) b.use('glow').ball(0.1, '#ff6a7a', sin(i * 2.4) * 0.8, 1.9 + 0.1 * (i % 4), cos(i * 2.4) * 0.8, { seg: 6 }); },
  ],
  tide: [
    (b) => { for (let i = 0; i < 8; i++) { const a = i * 2.4, r = 0.2 + 0.07 * i; b.use('tshell').line(0.5); limb(b, [[sin(a) * 0.15, 0, cos(a) * 0.15], [sin(a) * r, 0.7, cos(a) * r], [sin(a) * r * 2, 1.5 + 0.1 * (i % 3), cos(a) * r * 2]], 0.15, 0.07, mixc('#ff7f70', '#ffc0a8', i / 8), { seg: 6, tube: 6 }); b.use('glow').line(0).ball(0.1, '#ffe0c0', sin(a) * r * 2, 1.55 + 0.1 * (i % 3), cos(a) * r * 2, { seg: 6 }); } },
(b) => { b.use('tshell').line(0.4); for (const [x, z, a, h] of [[0, 0, 0.25, 1], [-0.55, 0.5, 0.9, 0.62], [0.6, 0.45, -0.5, 0.72]]) fan(b, x, z, a, h); },
    (b) => { for (const [x, z, r] of [[0, 0, 0.95], [-1, 0.5, 0.55], [0.9, 0.7, 0.45]]) { b.use('tshell').line(0.6).ball(r, '#4fc0a0', x, r * 0.55, z, { seg: 20, scale: [1, 0.8, 1] }).line(0).use('glow'); for (let k = 0; k < 5; k++) b.tube(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * PI, c = k * 0.62 + 0.14 * sin(i * 2); return [x + sin(a) * sin(c) * r * 1.02 * (k % 2 ? 1 : -1), r * 0.55 + cos(a * 0.5) * r * 0.82, z + cos(a) * r * 1.02 * cos(c * 0.5)]; }), 0.03, '#c8fff0', { seg: 16, tube: 4 }); } },
  ],
  sand: [
    (b) => { for (let i = 0; i < 70; i++) { const a = i * 2.4, r = 4.5 * Math.sqrt(i / 70); plant(b, sin(a) * r, 0.1, cos(a) * r, rnd(0.8, 1.3), 7, ['#a8c658', '#7fae42', '#c8d878']); } },
    (b) => { for (const [x, z, s] of [[0, 0, 1.1], [-2.6, 1, 0.8], [2.3, 1.6, 0.9], [1, -2.6, 0.75], [-1.6, -2.3, 0.85]]) { limb(b.use('tshell').line(0.5), [[x, 0, z], [x + 0.2 * s, 1.1 * s, z], [x, 2.0 * s, z + 0.15]], 0.15 * s, 0.07 * s, '#8a6242', { seg: 6, tube: 6 }); b.line(0).leaves(6, 0.75 * s, 0.6 * s, ['#9fb88a', '#b8cc9c', '#86a878'], x, 2.5 * s, z, [1.15, 0.75, 1.15]); for (let k = 0; k < 6; k++) b.use('glow').ball(0.09, '#ffb050', x + sin(k * 2.4) * 0.9 * s, 2.1 * s + 0.1 * (k % 3), z + cos(k * 2.4) * 0.9 * s, { seg: 5 }); } for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 4.5 * Math.sqrt(i / 26); plant(b, sin(a) * r, 0.1, cos(a) * r, 0.7, 6, ['#a8c658', '#7fae42']); } },
    (b) => { const C = ['#ff8a5a', '#ffd24a', '#f06a9a', '#c98ae0', '#fff4e0']; for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 4.5 * Math.sqrt(i / 46), x = sin(a) * r, z = cos(a) * r, h = rnd(0.45, 0.95); stem(b, x, z, h); petals(b, x, h, z, 0.3, 5, C[i % 5], '#ffe9a0', 0.35); } },
  ],
};
const HIGH = { ice: -7.05, tide: 5.62, sand: -2.98 };

export function makeGift(sisters) {
  const have = {}; const put = (id, k, grown) => { const s = sisters.list.find((q) => q.id === id); if (have[id]) { s.G.remove(have[id].g); have[id].g.traverse((o) => o.geometry?.dispose()); } seed(40 + k); const b = B(); b.out = true; MAKE[id][k](b); const g = b.build({ cast: false, receive: false }); g.traverse((o) => { o.raycast = () => {}; o.userData.skip = true; }); const [x, z] = GIFT[id]; g.position.set(x, HIGH[id], z); s.G.add(g); have[id] = { g, k, v: grown ? 1 : 0 }; g.scale.setScalar(grown ? 1 : 1e-3); };
  for (const id in MAKE) if (diary.data.gift[id] >= 0) put(id, diary.data.gift[id], true);
  return { have, give(id, k) { put(id, k, false); diary.gave(id, k); }, update(dt, cam) { for (const id in have) { const h = have[id]; if (h.v < 1) { h.v = clamp(h.v + dt / 3.6); const e = ease(h.v); h.g.scale.set(0.3 + 0.7 * e, Math.max(1e-3, e * (1 + 0.16 * sin(h.v * PI))), 0.3 + 0.7 * e); } h.g.visible = !cam || cam.distanceTo(h.g.parent.position) < 420; } } };
}
void THREE;
