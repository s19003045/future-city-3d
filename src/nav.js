// 鏡頭：三種看法。環視（繞著一個點轉、平移、往指到的地方拉近）、走路（第一人稱，有牆有地板）、飛行
// 三種共用同一個鏡頭位置，切換時從現在的地方接過去，不會跳
import * as THREE from 'three';
import { V, PI, clamp, lerp, ease, ang } from './kit.js';
import { height } from './land.js';
import { probe, floorAt, push, scaleAt, surfaces, toWorld, YAW } from './plan.js';

const KEYS = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', KeyE: 'u', Space: 'u', KeyQ: 'd', KeyC: 'd', ShiftLeft: 'run', ShiftRight: 'run' }, MIN = 0.7, MAX = 430;
const dirOf = (yaw, pitch, out) => out.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)); // 鏡頭看出去的方向

export function makeNav(camera, el, stick, knob) {
  const g = { t: V(0, 0.5, 0), r: 9, az: 0, el: 0.1 }, c = { t: V(0, 0.5, 0), r: 9, az: 0, el: 0.1 }; // 目標值與現在的值
  const n = { mode: 'look', g, c, xray: false, held: false, feet: V(), yaw: 0, pitch: 0, vel: V(), speed: 0, bob: 0, eye: 1.7, keys: new Set(), joy: [0, 0], lift: 0, moving: false, people: [], pos: camera.position, dir: V(), focus: V(), span: 9, block: null };
  const p = V(), q = V(), d = V(), side = V(), up = V(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), pts = new Map(); let pinch = 0, mid = [0, 0], moved = 0, last = 0, lastAt = [0, 0], tr = null, look = [0, 0], idle = 0;
  const rayAt = (x, y) => { ray.setFromCamera(ndc.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera); return ray.ray; };
  n.hit = (x, y) => { const R = rayAt(x, y), t = probe(R.origin, R.direction, 900, n.xray); return t === null ? null : R.origin.clone().addScaledVector(R.direction, t); };
  const place = (o, out) => out.set(o.t.x + Math.sin(o.az) * Math.cos(o.el) * o.r, o.t.y + Math.sin(o.el) * o.r, o.t.z + Math.cos(o.az) * Math.cos(o.el) * o.r);

  // ---- 環視 ----
  const pan = (dx, dy) => { const k = (2 * c.r * Math.tan((camera.fov * PI) / 360)) / innerHeight; side.set(1, 0, 0).applyQuaternion(camera.quaternion); up.set(0, 1, 0).applyQuaternion(camera.quaternion); g.t.addScaledVector(side, -dx * k).addScaledVector(up, dy * k); keep(); };
  const keep = () => { const f = Math.min(...[g.t.y - (height(g.t.x, g.t.z) + 0.1), 0]); g.t.y -= f; g.t.y = Math.min(g.t.y, 190); const dx = g.t.x - 40, dz = g.t.z + 140, m = Math.hypot(dx, dz); if (m > 420) { g.t.x = 40 + (dx / m) * 420; g.t.z = -140 + (dz / m) * 420; } };
  n.zoom = (k, x = innerWidth / 2, y = innerHeight / 2) => { // 往指到的那一點靠近：那一點在畫面上不動
    if (n.mode !== 'look') return; tr = null; const R = rayAt(x, y), t = probe(R.origin, R.direction, 900, n.xray) ?? c.r, h = q.copy(R.origin).addScaledVector(R.direction, clamp(t, 0.5, Math.max(c.r * 1.6, 4))), r = clamp(g.r * k, MIN, MAX), f = r / g.r; g.t.sub(h).multiplyScalar(f).add(h); if (f > k + 0.001 && k < 1) g.t.addScaledVector(R.direction, Math.max(0.12, g.r * (f - k))); /* 已經貼到最近了，就往前走 */ g.r = r; keep(); };
  n.fly = (o, fast) => { if (n.mode !== 'look') n.setMode('look'); const s = o.city ? toWorld(...o.at) : o.at, az = (o.az ?? 0) + (o.city ? YAW : 0), wide = innerWidth / innerHeight, r = o.r * (wide < 1 ? o.tall ?? 1.45 : 1); if (fast) { g.t.set(...s); g.r = r; g.az = az; g.el = o.el ?? 0.1; c.t.copy(g.t); c.r = r; c.az = az; c.el = g.el; tr = null; return; } tr = { u: 0, t: c.t.clone(), r: c.r, az: c.az, el: c.el, T: V(...s), R: r, AZ: c.az + ang(az - c.az), EL: o.el ?? 0.1, lift: Math.min(150, c.t.distanceTo(q.set(...s)) * 0.5), time: clamp(1.1 + c.t.distanceTo(q) * 0.006, 1.2, 2.8) }; };

  // ---- 切換 ----
  let join = null; // 從現在的鏡頭接到下一個
  const from = () => { join = { u: 0, p: camera.position.clone(), q: camera.quaternion.clone() }; };
  n.setMode = (m, at) => { // at：走到哪裡（世界座標的腳底）和面向
    if (m === n.mode && !at) return true; const D = camera.getWorldDirection(d).clone();
    if (m === 'walk') { let f = at?.at; if (!f) f = landing(D); if (!f) return false; n.feet.set(...f); n.feet.y = floorAt(f[0], f[1] + 0.2, f[2], 0.6); n.yaw = at?.yaw ?? Math.atan2(-D.x, -D.z); n.pitch = at ? at.pitch ?? 0 : clamp(Math.asin(D.y), -0.3, 0.3); n.vel.set(0, 0, 0); n.eye = 1.03 * scaleAt(f[0], f[1], f[2]); }
    if (m === 'fly') { n.yaw = Math.atan2(-D.x, -D.z); n.pitch = Math.asin(clamp(D.y, -1, 1)); n.feet.copy(camera.position); n.vel.set(0, 0, 0); if (at) { n.feet.set(...at.at); n.yaw = at.yaw; n.pitch = at.pitch ?? 0; } }
    if (m === 'look') { const t = clamp(probe(camera.position, D, 60, n.xray) ?? 14, 2.5, 60); g.t.copy(camera.position).addScaledVector(D, t); g.r = t; g.az = Math.atan2(-D.x, -D.z); g.el = Math.asin(clamp(-D.y, -1, 1)); Object.assign(c, { r: g.r, az: g.az, el: g.el }); c.t.copy(g.t); } else from();
    n.mode = m; tr = null; n.keys.clear(); n.joy[0] = n.joy[1] = 0; n.onmode?.(m); return true; };
  // 要降落在哪裡：畫面中央看到的那一點附近，找得到站的地方就用
  const landing = (D) => { const t = probe(camera.position, D, 500, n.xray), h = t === null ? g.t : q.copy(camera.position).addScaledVector(D, t); let best = null, m = 1e9; for (let r = 0; r < 26; r += 1.3) for (let i = 0; i < (r ? 14 : 1); i++) { const a = (i / 14) * 2 * PI, x = h.x + Math.sin(a) * r, z = h.z + Math.cos(a) * r; for (const y of surfaces(x, z)) { const e = Math.abs(y - h.y) * 1.4 + r + (y > h.y + 3 ? 4 : 0); if (e < m && ok(x, y, z)) { m = e; best = [x, y, z]; } } } return best && m < 40 ? best : null; };
  const ok = (x, y, z) => { if (Math.abs(y - height(x, z)) < 0.05) { const s = Math.max(Math.abs(height(x + 1, z) - y), Math.abs(height(x, z + 1) - y)); if (s > 0.8) return false; } const [a, b] = push(x, y, z, x, z); return Math.hypot(a - x, b - z) < 0.05 && n.people.every((f) => Math.hypot(f.x - x, f.z - z) > 1.2 || Math.abs(f.y - y) > 2); };

  // ---- 走路、飛行 ----
  const wish = () => { const K = n.keys, x = (K.has('r') ? 1 : 0) - (K.has('l') ? 1 : 0) + n.joy[0], y = (K.has('f') ? 1 : 0) - (K.has('b') ? 1 : 0) - n.joy[1], m = Math.hypot(x, y); return m > 1 ? [x / m, y / m, 1] : [x, y, m]; };
  const stepOn = (dx, dz) => { const f = n.feet, s = scaleAt(f.x, f.y, f.z); let x = f.x + dx, z = f.z + dz; [x, z] = push(x, f.y, z, f.x, f.z); for (const o of n.people) { const R = 0.42 * o.s, a = x - o.x, b = z - o.z, m = Math.hypot(a, b); if (m < R + 0.3 * s && m > 1e-4 && Math.abs(o.y - f.y) < 1.6) { x = o.x + (a / m) * (R + 0.3 * s); z = o.z + (b / m) * (R + 0.3 * s); } } const y = floorAt(x, f.y, z, 0.62 * s); if (f.y - y > 1.5 * s) return false; f.x = x; f.z = z; n.want = y; return true; };
  const walk = (dt) => { const [x, y, m] = wish(), s = scaleAt(n.feet.x, n.feet.y, n.feet.z), run = n.keys.has('run') || m > 0.98 && Math.hypot(...n.joy) > 0.98 ? 1.9 : 1, v = 2.5 * s * run, k = 1 - Math.exp(-dt * 11), sy = Math.sin(n.yaw), cy = Math.cos(n.yaw); n.vel.x += ((cy * x - sy * y) * v - n.vel.x) * k; n.vel.z += ((-sy * x - cy * y) * v - n.vel.z) * k; const len = Math.hypot(n.vel.x, n.vel.z) * dt, N = Math.max(1, Math.ceil(len / 0.14)); n.want = floorAt(n.feet.x, n.feet.y, n.feet.z, 0.62 * s); for (let i = 0; i < N; i++) { const a = (n.vel.x * dt) / N, b = (n.vel.z * dt) / N; if (!stepOn(a, b) && !stepOn(a, 0)) stepOn(0, b); n.feet.y = n.want > n.feet.y ? n.feet.y + (n.want - n.feet.y) * (1 - Math.exp((-dt / N) * 14)) : Math.max(n.want, n.feet.y - (dt / N) * 7 * s); } n.speed = len / Math.max(dt, 1e-4); n.bob += (len / s) * 4.2; n.eye += (1.03 * s - n.eye) * k; p.set(n.feet.x, n.feet.y + n.eye + Math.sin(n.bob) * 0.022 * s * Math.min(1, n.speed / (2 * s)), n.feet.z); };
  const fly = (dt) => { const [x, y] = wish(), u = (n.keys.has('u') ? 1 : 0) - (n.keys.has('d') ? 1 : 0) + n.lift, near = Math.min(probe(n.feet, dirOf(n.yaw, n.pitch, d), 120, true) ?? 120, n.feet.y - height(n.feet.x, n.feet.z) + 4), v = clamp(near * 0.55, 6, 46) * (n.keys.has('run') ? 2.2 : 1), k = 1 - Math.exp(-dt * 4.5); dirOf(n.yaw, n.pitch, d); side.set(Math.cos(n.yaw), 0, -Math.sin(n.yaw)); up.copy(d).multiplyScalar(y).addScaledVector(side, x); up.y += u; if (up.length() > 1) up.normalize(); n.vel.lerp(up.multiplyScalar(v), k); n.feet.addScaledVector(n.vel, dt); const lo = height(n.feet.x, n.feet.z) + 0.8; if (n.feet.y < lo) n.feet.y = lo; n.feet.y = Math.min(n.feet.y, 240); const a = n.feet.x - 40, b = n.feet.z + 140, m = Math.hypot(a, b); if (m > 480) { n.feet.x = 40 + (a / m) * 480; n.feet.z = -140 + (b / m) * 480; } n.speed = n.vel.length(); p.copy(n.feet); };

  // ---- 輸入 ----
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button, s: e.shiftKey }); if (pts.size === 1) moved = 0; pinch = 0; n.held = true; });
  el.addEventListener('pointermove', (e) => { const o = pts.get(e.pointerId); n.at = [e.clientX, e.clientY]; if (!o) return; const dx = e.clientX - o.x, dy = e.clientY - o.y; o.x = e.clientX; o.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (moved < 4) return; idle = 0;
    if (n.mode !== 'look') { const k = 3.6 / Math.min(innerWidth, 1000); look[0] += dx * k; look[1] += dy * k * 0.9; return; } tr = null;
    if (pts.size === 2) { const [a, b] = [...pts.values()], m = Math.hypot(a.x - b.x, a.y - b.y), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; if (pinch) { n.zoom(clamp(pinch / m, 0.8, 1.25), x, y); pan(x - mid[0], y - mid[1]); } pinch = m; mid = [x, y]; return; } if (pts.size > 2) return;
    if (o.b === 2 || o.b === 1 || o.s) pan(dx, dy); else { const k = 5 / Math.min(innerWidth, 900); g.az -= dx * k; g.el = clamp(g.el + dy * k * 0.8, -1.35, 1.5); } });
  const done = (e) => { if (!pts.delete(e.pointerId)) return; pinch = 0; n.held = pts.size > 0; if (moved < 7 && e.type === 'pointerup' && e.button !== 2) { const t = performance.now(), two = t - last < 330 && Math.hypot(e.clientX - lastAt[0], e.clientY - lastAt[1]) < 24; last = two ? 0 : t; lastAt = [e.clientX, e.clientY]; if (two) n.go(e.clientX, e.clientY); else n.tap?.(e.clientX, e.clientY); } }; el.addEventListener('pointerup', done); el.addEventListener('pointercancel', done);
  // 點兩下：飛到那裡。走路時是走過去
  n.go = (x, y) => { const h = n.hit(x, y); if (!h) return; const m = camera.position.distanceTo(h); if (n.mode === 'look') tr = { u: 0, t: c.t.clone(), r: c.r, az: c.az, el: c.el, T: h, R: clamp(m * 0.32, 2.2, 60), AZ: c.az, EL: clamp(c.el, -0.4, 1), lift: 0, time: 1.1 }; };
  el.addEventListener('wheel', (e) => { e.preventDefault(); const w = clamp(e.deltaY * (e.deltaMode === 1 ? 24 : 1), -120, 120); if (n.mode === 'look') n.zoom(Math.exp(w * 0.0021), e.clientX, e.clientY); else if (n.mode === 'fly') n.vel.addScaledVector(d.copy(n.dir), -w * 0.09); }, { passive: false });
  addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const k = KEYS[e.code]; if (!k || (e.code === 'Space' && e.target.tagName === 'BUTTON')) return; n.keys.add(k); idle = 0; if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); }); addEventListener('keyup', (e) => n.keys.delete(KEYS[e.code])); addEventListener('blur', () => n.keys.clear());
  if (stick) { let id = null; const mv = (e) => { const b = stick.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, m = Math.hypot(x, y), R = b.width * 0.34, k = m > R ? R / m : 1; n.joy[0] = (x * k) / R; n.joy[1] = (y * k) / R; knob.style.transform = `translate(${x * k}px, ${y * k}px)`; }; stick.addEventListener('pointerdown', (e) => { id = e.pointerId; stick.setPointerCapture(id); mv(e); }); stick.addEventListener('pointermove', (e) => e.pointerId === id && mv(e)); const off = (e) => { if (e.pointerId !== id) return; id = null; n.joy[0] = n.joy[1] = 0; knob.style.transform = ''; }; stick.addEventListener('pointerup', off); stick.addEventListener('pointercancel', off); }

  // ---- 每一格 ----
  const E = new THREE.Euler(0, 0, 0, 'YXZ'), want = new THREE.Quaternion(); let nearP = 0.08;
  n.update = (dt) => {
    if (n.mode === 'look') {
      const [x, y] = wish(), K = n.keys, u = (K.has('u') ? 1 : 0) - (K.has('d') ? 1 : 0); if (x || y || u) { tr = null; const v = clamp(c.r, 3, 160) * 0.7 * dt * (K.has('run') ? 2 : 1); g.t.x += (Math.cos(g.az) * x - Math.sin(g.az) * y) * v; g.t.z += (-Math.sin(g.az) * x - Math.cos(g.az) * y) * v; g.t.y += u * v; keep(); } // 環視時方向鍵是平移
      if (tr) { tr.u = Math.min(1, tr.u + dt / tr.time); const k = ease(tr.u), hop = Math.sin(k * PI); g.t.lerpVectors(tr.t, tr.T, k); g.r = Math.exp(lerp(Math.log(tr.r), Math.log(tr.R), k)) + tr.lift * hop; g.az = lerp(tr.az, tr.AZ, k); g.el = lerp(tr.el, tr.EL, k) + hop * Math.min(0.25, tr.lift * 0.01); c.t.copy(g.t); c.r = g.r; c.az = g.az; c.el = g.el; if (tr.u === 1) tr = null; } else { const k = 1 - Math.exp(-dt * 11); c.t.lerp(g.t, k); c.r = Math.exp(lerp(Math.log(c.r), Math.log(g.r), k)); c.az += (g.az - c.az) * k; c.el += (g.el - c.el) * k; }
      place(c, p); const lo = height(p.x, p.z) + 0.3; if (p.y < lo) p.y = lo; if (n.block) n.block(p); camera.position.copy(p); camera.lookAt(p.distanceToSquared(c.t) < 0.04 ? q.copy(c.t).addScaledVector(dirOf(c.az, -c.el, d), 1) : c.t); n.focus.copy(c.t); n.span = c.r; n.moving = !!tr;
    } else {
      const [x, y, m] = wish(); n.moving = m > 0.05; void x; void y; const k = 1 - Math.exp(-dt * 24), a = look[0] * k, b = look[1] * k; look[0] -= a; look[1] -= b; n.yaw += a; n.pitch = clamp(n.pitch + b, -1.25, 1.25); if (n.mode === 'walk') walk(dt); else fly(dt); camera.position.copy(p); camera.quaternion.setFromEuler(E.set(n.pitch, n.yaw, 0)); const ahead = n.mode === 'walk' ? 7 : clamp(n.feet.y - height(n.feet.x, n.feet.z), 8, 70); n.focus.copy(p).addScaledVector(dirOf(n.yaw, clamp(n.pitch, -0.6, 0.2), d), ahead); n.span = n.mode === 'walk' ? 9 : clamp(ahead * 1.6, 14, 150);
    }
    if (join) { join.u = Math.min(1, join.u + dt / 1.25); const k = ease(join.u); want.copy(camera.quaternion); camera.position.lerpVectors(join.p, p, k); camera.quaternion.slerpQuaternions(join.q, want, k); if (join.u === 1) join = null; }
    const near = n.mode === 'look' ? clamp(c.r * 0.03, 0.05, 1.2) : 0.06; if (Math.abs(near / nearP - 1) > 0.15) { nearP = camera.near = near; camera.updateProjectionMatrix(); } camera.getWorldDirection(n.dir); camera.updateMatrixWorld(); idle += dt;
  };
  n.busy = () => !!(tr || join); n.view = () => ({ at: g.t.toArray(), r: g.r, az: g.az, el: g.el }); return n;
}
