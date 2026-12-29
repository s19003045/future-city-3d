// 透視：畫面中央（手機是中央偏上）開一個圓，圓裡擋在前面的外牆不畫。關掉時房子永遠是完整的
// 也決定哪幾格房間要畫：透視開著、或人已經在裡面、或貼近窗戶時才需要
import * as THREE from 'three';
import { AIR, V, clamp, ang } from './kit.js';
import { MID, FLOOR, FH, BAY, TBASE, PLINTH, RT, TF, TOWERS, bayAt, probe, toCity, wide } from './plan.js';
import { SPIRE } from './land.js';

const hot = (p, m = 0) => { const [a, y, b] = toCity(p.x, p.y, p.z), r = Math.hypot(a, b); return { r, y, phi: Math.atan2(a, b), ring: y > MID.y - MID.h - m && y < MID.y + MID.h + m && Math.abs(r - MID.R) < wide(MID, clamp(y, MID.y - MID.h + 0.4, MID.y + MID.h - 0.4)) + m, tower: y > TBASE - m && y < TBASE + 29 + m ? TOWERS.find((t) => Math.hypot(a - Math.sin(t.phi) * RT, b - Math.cos(t.phi) * RT) < 7.6 + m) : null }; };
export function makeXray(renderer) {
  const st = { on: false, k: 0, at: [0.5, 0.5], d: 40, bays: new Set(), towers: new Set(), cx: 0, cy: 0, R: 0, dx: 0, dy: 0 }, size = new THREE.Vector2(), p = V();
  st.update = (nav, camera, dt) => {
    const goal = st.on ? 1 : 0; st.k += clamp(goal - st.k, -dt * 2.6, dt * 2.6); const k = st.k * st.k * (3 - 2 * st.k); renderer.getDrawingBufferSize(size); st.R = Math.min(size.x, size.y) * (nav.mode === 'look' ? 0.4 : 0.34); st.cx = size.x * (0.5 + st.dx); st.cy = size.y * ((size.x < size.y ? 0.56 : 0.52) + st.dy); AIR.lens.value.set(st.cx, st.cy, st.R, k);
    const c = hot(camera.position, 0.2), inside = c.ring || !!c.tower; st.inside = inside; st.floor = c.ring && st.k === 0 ? FLOOR.reduce((q, h, i) => (h <= c.y + 0.3 && h > FLOOR[q] ? i : q), 4) : null; st.room = c.ring && c.r > 48.6 && st.k === 0; st.span = nav.span; st.bays.clear(); st.towers.clear(); const add = (phi, n) => { const i = Math.round(phi / BAY); for (let j = -n; j <= n; j++) st.bays.add((((i + j) % 16) + 16) % 16); };
    // 透視圈中央的視線碰到哪一棟
    let cut = 1e6; if (st.k > 0) { const t = probe(camera.position, nav.dir, 420, false); if (t !== null) { p.copy(camera.position).addScaledVector(nav.dir, t); const h = hot(p, 1.6); let d = t; if (h.ring) { d = t + 15; const down = -nav.dir.y; if (down > 0.5) { d = t + 6; const y = p.y - SPIRE.y - 2 - down * 3, f = FLOOR.reduce((q, v) => (v < y + 1 && v > q ? v : q), FLOOR[4]); cut = SPIRE.y + f + FH - 0.6; } add(h.phi, t < 60 ? 2 : 3); } else if (h.tower) { st.towers.add(h.tower); d = t + 7.2; if (-nav.dir.y > 0.55) { const i = clamp(Math.floor((h.y - TBASE - PLINTH - 1) / TF), 0, 6); cut = SPIRE.y + TBASE + PLINTH + i * TF + TF - 0.5; d = t + 5; } } else { const a = nav.mode === 'look' ? hot(nav.focus, 2) : c; if (a.tower) { st.towers.add(a.tower); d = nav.span + 0.6; } else if (a.ring) { add(a.phi, 2); d = nav.span + 2; } } st.d += (d - st.d) * (1 - Math.exp(-dt * 9)); if (Math.abs(st.d - d) > 30) st.d = d; } }
    if (c.ring) add(c.phi, 3); if (c.tower) st.towers.add(c.tower); const n = hot(camera.position, 34); st.close = false; if (n.ring && Math.abs(c.r - MID.R) - wide(MID, clamp(c.y, MID.y - 10, MID.y + 10)) < 30) { add(c.phi, c.r > MID.R ? 1 : 3); st.close = true; } if (c.y > TBASE - 4 && c.y < TBASE + 34 && c.r < 90) for (const t of TOWERS) { const a = Math.sin(t.phi) * RT, b = Math.cos(t.phi) * RT; if (Math.hypot(Math.sin(c.phi) * c.r - a, Math.cos(c.phi) * c.r - b) < 25) { st.towers.add(t); st.close = true; } }
    AIR.cutY.value = cut; AIR.lensD.value = st.d; AIR.reveal.value = st.close || inside ? 1 : 0; void ang; void bayAt;
  };
  return st;
}
