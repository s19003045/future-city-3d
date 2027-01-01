// 有人來接：下船時，當地的人站在碼頭上等，帶你走到要一起做事的地方；種樹的時候，小禾會走過來蹲在坑邊
import { AIR, V, clamp } from './kit.js';
import { AFAR, fromAfar, toAfar } from './plan.js';

// 誰來接、按鈕寫什麼、去做什麼、一路走過的點 [x, z]（最後一點就是他平常站的地方）
const HOST = {
  ice: ['冬伯', '跟冬伯去看種子', 'wake', [[0.7, 48], [5.6, 47.4], [7.4, 42.8]]],
  tide: ['汐月', '跟汐月去看珊瑚', 'coral', [[0.7, 45], [4.6, 36], [8, 29.6]]],
  sand: ['拉哈婆婆', '跟拉哈婆婆去看草', 'grass', [[0.4, 57], [-8, 54.6], [-13.4, 61], [-15.8, 69.2]]],
};

export function makeHost({ rig, folk, run }) {
  let h = null, last = 0; const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const drop = () => { if (!h) return; h.o.act = h.act; h.o.set = false; rig.to(null); h = null; }; // 回到他平常站的地方
  return {
    get who() { return h?.o ?? null; },
    get led() { return !!h?.follow; },
    get offer() { return h && !h.on ? { text: h.text, run: () => { h.on = h.follow = true; rig.free = false; rig.tilt(-0.3); } } : null; },
    // 下船的時候：先站在前面幾步，揮手
    meet(id) { drop(); const [name, text, act, P] = HOST[id], o = folk.list.find((q) => q.name === name), c = AFAR.find((q) => q.id === id), z = c.end[2] - 7.5, y = Math.max(...c.floors(0.9, z)); o.pos.set(...fromAfar(c, 0.9, y, z)); o.set = true; o.base = o.yaw = c.ry; h = { o, c, text, see: 1.7, do: act, P, i: 0, x: 0.9, z, y, act: o.act, on: false, follow: false, hi: 0, end: 0 }; o.act = 'idle'; },
    drop,
    update() {
      const t = AIR.time.value, dt = clamp(t - last, 0, 0.1); last = t; if (!h) return; const { o, c } = h, f = rig.feet, gap = Math.hypot(f.x - o.pos.x, f.z - o.pos.z); if (rig.mode !== 'walk' || gap > 70) return drop(); if (rig.free) h.follow = false;
      const face = Math.atan2(f.x - o.pos.x, f.z - o.pos.z), still = () => { o.act = 'idle'; o.base = face; };
      if (!h.on) { still(); if (h.see > 0 && (h.see -= dt) <= 0) rig.tilt(-0.4); /* 先看一眼整座城，再低頭看到來接的人 */ if ((h.hi -= dt) < 0) { o.hi = 3.2; o.hiAt = t; h.hi = 5; } const [, z] = toAfar(c, f.x, f.z); if (z < h.z - 2) h.on = true; return; }
      if (folk.say === o) { rig.to(null); return still(); } // 聊天的時候先不走
      const q = h.P[h.i]; if (q && (!h.follow || gap < 9)) { const a = q[0] - h.x, b = q[1] - h.z, L = Math.hypot(a, b), v = Math.min((gap < 4.4 ? 5.2 : 4.1) * dt, L); h.x += (a / (L || 1)) * v; h.z += (b / (L || 1)) * v; if (L - v < 0.05 && ++h.i === 1 && h.follow) rig.tilt(-0.05); h.y = c.floors(h.x, h.z).reduce((m, y) => (Math.abs(y - h.y) < Math.abs(m - h.y) ? y : m), 1e9); o.pos.set(...fromAfar(c, h.x, h.y, h.z)); o.act = 'walk'; o.hi = 0; o.base += ang(Math.atan2(a, b) + c.ry - o.base) * (1 - Math.exp(-dt * 6)); }
      else still();
      if (h.follow) { if (gap > 4.2) rig.to(V(o.pos.x + ((f.x - o.pos.x) / gap) * 3.6, o.pos.y, o.pos.z + ((f.z - o.pos.z) / gap) * 3.6)); else rig.to(null); }
      if (!h.P[h.i]) { h.end += dt; if (h.follow && gap < 5 && h.end > 0.7) { const k = h.do; drop(); run(k); } else if (!h.follow || h.end > 9) drop(); }
    } };
}

// 種樹的時候：小禾走到新的坑旁邊蹲下來，種完再走回去
export function makeMate(f, height) {
  const at = f.root.position, home = at.clone(), r0 = f.root.rotation.y, act = f.act; let to = null, face = r0, last = 0, left = 0;
  return { go([x, z]) { const p = [x - 0.5, z + 0.36]; to = V(p[0], height(...p), p[1]); face = Math.atan2(x - p[0], z - p[1]); left = 10; }, get near() { return !!to && at.distanceTo(to) < 0.1; },
    update(busy) { const t = AIR.time.value, dt = clamp(t - last, 0, 0.1); last = t; if (!to) return; if (!busy && to !== home && (left -= dt) < 0) { to = home; face = r0; }
      const a = to.x - at.x, b = to.z - at.z, L = Math.hypot(a, b), v = Math.min(1.7 * dt, L), turn = (r) => { f.root.rotation.y += Math.atan2(Math.sin(r - f.root.rotation.y), Math.cos(r - f.root.rotation.y)) * (1 - Math.exp(-dt * 7)); };
      if (L > 0.03) { at.x += (a / L) * v; at.z += (b / L) * v; at.y = to === home && L < 0.6 ? home.y : height(at.x, at.z); f.act = 'walk'; turn(Math.atan2(a, b)); } else { at.copy(to); f.act = act; turn(face); if (to === home && Math.abs(f.root.rotation.y - r0) < 0.01) { f.root.rotation.y = r0; to = null; } } } };
}
