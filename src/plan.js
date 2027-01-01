// 城市的平面圖：環、樓層、塔樓放在哪裡，哪裡可以站、哪裡是牆。模型、走路、鏡頭、居民都問這裡
// 城市座標：原點在主塔地面中心，+z 朝著種樹的岩台；角度 phi 從 +z 往 +x 轉
import { SPIRE, HUT, height } from './land.js';
import { V, PI, TAU, clamp, lerp, ease, ang } from './kit.js';

export const DECKW = [-10.6, 7.5]; // 屋頂街區：離環的中線，往內、往外各多寬
export const YAW = Math.atan2(2 - SPIRE.x, 4 - SPIRE.z), S = 1.7, BAY = TAU / 16, N = 2.8;
export const MID = { R: 48, w: 14, h: 13, y: 46 }, TOP = { R: 50, w: 9, h: 4.2, y: 91 }, LOW = { R: 43, w: 9, h: 3.6, y: 18 };
export const FH = 4.4, FLOOR = [0, 1, 2, 3, 4].map((i) => MID.y + 6.6 - i * FH), FNAME = ['餐廳與廚房', '實驗室與育苗', '濕地', '水處理', '露珠車站']; // 由上往下
export const ROOM = { r: 53, back: 48.5, front: 57.5, hall: 38.6 }; // 房間中心、後牆、窗邊、走道內側
export const HOLE = [-3.2, 1.9, 2.3]; // 樓梯井：中心 x、z，半徑
export const LOWGAP = 0.95, GAP = { a: 1.03, half: 0.25 }; // 下層環前面的開口、上層環還沒接上的缺口
export const DECK = [{ y: 0.5, r: 35 }, { y: 10.4, r: 17 }, { y: 27.4, r: 11 }]; // 主塔：工地地面、核心平台、花園平台

// 環的斷面
const sq = (v) => Math.sign(v) * Math.abs(v) ** (2 / N);
export const prof = (o, a, off = 0) => [o.R + (o.w + off) * sq(Math.cos(a)), o.y + (o.h + off) * sq(Math.sin(a))];
export const on = (o, phi, a, off = 0) => { const [r, y] = prof(o, a, off); return [Math.sin(phi) * r, y, Math.cos(phi) * r]; };
export const wide = (o, y, off = 0) => (o.w + off) * Math.max(0, 1 - Math.abs((y - o.y) / (o.h + off)) ** N) ** (1 / N); // 這個高度，離中線多寬

// 塔樓：站在中間那圈的屋頂上，門朝外
export const RT = 46, TF = 3.4, TBASE = MID.y + MID.h - 0.3, PLINTH = 1, TR = { home: [6.6, 6.45, 6.25, 5.95, 5.55, 5.1, 4.55], lab: [6.6, 6.3, 5.95, 5.5, 5.05, 4.6, 3.9] };
// 外形：樹塔的枝條托住上層環，所以不能放在還沒接上的缺口下面（k = 1、2）
export const TOWERS = Array.from({ length: 12 }, (_, k) => { const lab = [11, 2, 5, 8].includes(k); return { k, kind: lab ? 'lab' : 'home', form: lab ? 'dew' : [0, 4, 7, 10].includes(k) ? 'tree' : 'bud', phi: ang((k + 0.5) * (TAU / 12)) }; });
export const SHAFT = [0.95, 2.15]; // 塔樓電梯井的左右
// 五層樓：每一格放什麼
export const BAYS = Array.from({ length: 16 }, (_, i) => (i % 8 === 0 ? ['core', 'core', 'core', 'core', 'core'] : i === 3 ? ['kitchen', 'rain1', 'rain2', 'rain3', 'drop'] : i % 2 ? (i === 1 || i === 9 || i === 13 ? ['kitchen', 'nursery', 'marshR', 'filter', 'drop'] : ['kitchen', 'nursery', 'marshR', 'filter', 'wait']) : ['lounge', 'lab', 'marshL', 'tank', 'wait']));
BAYS[15] = ['lounge', 'lab', 'marshL', 'tank', 'wait'];
export const SOLID = {}; // 每種房間裡擋路的東西，rooms.js 填進來：[x0, x1, z0, z1]
export const DOOR = { core: [-5, -1.6] }, door = (kind) => DOOR[kind] ?? [-1.7, 1.7]; // 房間後牆的開口

const c = Math.cos(YAW), s = Math.sin(YAW);
export const toCity = (x, y, z) => { const a = x - SPIRE.x, b = z - SPIRE.z; return [a * c - b * s, y - SPIRE.y, a * s + b * c]; };
export const toWorld = (x, y, z) => [SPIRE.x + x * c + z * s, SPIRE.y + y, SPIRE.z - x * s + z * c];
export const bayAt = (phi) => ((Math.round(phi / BAY) % 16) + 16) % 16;
// 某一格房間裡的點 → 城市座標（x 沿著環，z 往外）
export const inBay = (i, x, z) => { const p = i * BAY, r = ROOM.r + z; return [Math.sin(p) * r + Math.cos(p) * x, Math.cos(p) * r - Math.sin(p) * x]; };
export const toBay = (i, x, z) => { const p = i * BAY; return [x * Math.cos(p) - z * Math.sin(p), x * Math.sin(p) + z * Math.cos(p) - ROOM.r]; };
export const inTower = (t, x, z) => { const p = t.phi, r = RT + z; return [Math.sin(p) * r + Math.cos(p) * x, Math.cos(p) * r - Math.sin(p) * x]; };
export const toTower = (t, x, z) => [x * Math.cos(t.phi) - z * Math.sin(t.phi), x * Math.sin(t.phi) + z * Math.cos(t.phi) - RT];
const PT = TBASE + PLINTH; // 塔樓一樓地板
export const towerFloor = (i) => PT + i * TF;
const towerNear = (x, z) => TOWERS.find((t) => { const [a, b] = toTower(t, x, z); return Math.hypot(a, b) < 9; });

// 鯨風船的棧橋：從屋頂街區往外伸，走得上去
export const PIER = { phi: -0.52, z0: 53.8, z1: 75.4, half: 2.7 };
const ps = Math.sin(PIER.phi), pc = Math.cos(PIER.phi); export const pierAt = (a, b) => [a * pc - b * ps, a * ps + b * pc]; // [左右, 往外]
export const onPier = (a, b) => { const [u, q] = pierAt(a, b); return q > PIER.z0 && q < PIER.z1 && Math.abs(u) < PIER.half + 0.5; };
// ---- 遠方的城、山裡的小站：各有各的座標（+z 朝著本城）。floors 是站得住的高度，push 是擋路的東西，s 是人的大小 ----
export const AFAR = [];
export const addAfar = (o) => { o.cos = Math.cos(o.ry); o.sin = Math.sin(o.ry); AFAR.push(o); return o; }, afarAt = (x, z) => AFAR.find((c) => Math.hypot(x - c.at[0], z - c.at[2]) < c.r);
export const toAfar = (c, x, z) => { const a = x - c.at[0], b = z - c.at[2]; return [a * c.cos - b * c.sin, a * c.sin + b * c.cos]; }, fromAfar = (c, x, y, z) => [c.at[0] + x * c.cos + z * c.sin, c.at[1] + y, c.at[2] - x * c.sin + z * c.cos];
// ---- 站得住的地方：比 y 低一點、最高的那一面 ----
const hc = Math.cos(0.5), hs = Math.sin(0.5);
const hut = (x, z) => { const a = x - HUT.x, b = z - HUT.z, u = a * hc - b * hs, v = a * hs + b * hc; return u > -1.9 && u < 4.5 && v > -1.7 && v < 2 ? HUT.y : null; };
export function surfaces(x, z) {
  const far = afarAt(x, z); if (far) return far.floors(...toAfar(far, x, z)).map((y) => y + far.at[1]);
  const L = [height(x, z)], h = hut(x, z); if (h !== null) L.push(h); const [a, , b] = toCity(x, 0, z), r = Math.hypot(a, b), phi = Math.atan2(a, b), add = (y) => L.push(y + SPIRE.y); if (onPier(a, b)) add(60); if (r > 70) return L;
  for (const d of DECK) if (r < d.r) add(d.y); if (Math.abs(r - LOW.R) < 6.4 && Math.abs(phi) > LOWGAP + 0.03) add(LOW.y + LOW.h); if (r > ROOM.hall && r < ROOM.front) FLOOR.forEach(add);
  if (r - MID.R > DECKW[0] && r - MID.R < DECKW[1]) add(MID.y + MID.h); if (Math.abs(r - TOP.R) < 6 && (Math.abs(ang(phi - GAP.a)) > GAP.half + 0.03 || state.joined)) add(TOP.y + TOP.h);
  const t = towerNear(a, b); if (t) { const [u, v] = toTower(t, a, b), q = Math.hypot(u, v); if (q < 8.6) add(PT); for (let i = 1; i < 7; i++) if (q < TR[t.kind][i]) add(PT + i * TF); } return L;
}
export const state = { joined: false };
export function floorAt(x, y, z, step = 0.9) { let best = -1e9; for (const f of surfaces(x, z)) if (f <= y + step && f > best) best = f; return best; }
export const scaleAt = (x, y, z) => { const far = afarAt(x, z); if (far) return far.s; const [a, , b] = toCity(x, y, z); return lerp(S, 1, ease((Math.hypot(a, b) - 75) / 40)); };

// ---- 牆：把走不過去的位置推回來 ----
export function push(x, y, z, ox, oz) {
  const far = afarAt(x, z); if (far) { const [u, v] = far.push(...toAfar(far, x, z), y - far.at[1], ...toAfar(far, ox, oz)), w = fromAfar(far, u, 0, v); return [w[0], w[2]]; }
  let [a, h, b] = toCity(x, y, z); const [oa, , ob] = toCity(ox, y, oz), pad = 0.55; const done = () => { const w = toWorld(a, h, b); return [w[0], w[2]]; };
  const r = Math.hypot(a, b); if (h > TBASE - 1 && h < TBASE + 5 && r > MID.R + DECKW[1] - 1.2 && r < 80) { let [u, q] = pierAt(a, b); const [u0, q0] = pierAt(oa, ob); if (Math.abs(q0 > 56 ? u0 : u) < PIER.half + 0.1 && q0 > 40) { if (q > 55.4) u = clamp(u, -PIER.half, PIER.half); q = Math.min(q, PIER.z1 - 0.6); a = u * pc + q * ps; b = q * pc - u * ps; return done(); } } if (r > 75) { for (const [px, pz, R] of [[-4.5, -3.7, 2.0], [0, 0, 0.55], [0.98, 0.66, 0.5], [1.62, 0.5, 0.5]]) { const dx = x - px, dz = z - pz, d = Math.hypot(dx, dz); if (d < R && d > 1e-4) { x = px + (dx / d) * R; z = pz + (dz / d) * R; } } return [x, z]; }
  const ringClamp = (lo, hi) => { const q = Math.hypot(a, b) || 1, k = clamp(q, lo, hi) / q; a *= k; b *= k; };
  const f = FLOOR.findIndex((v) => Math.abs(v - h) < 1.2);
  if (f >= 0 && r > 36 && r < 60) { ringClamp(ROOM.hall + 0.4, ROOM.front - pad); let i = bayAt(Math.atan2(a, b)); const i0 = bayAt(Math.atan2(oa, ob)), r0 = Math.hypot(oa, ob), back = ROOM.back; const r1 = Math.hypot(a, b);
    if (r1 > back && r0 > back && i !== i0) { a = oa; b = ob; i = i0; } let [u, v] = toBay(i, a, b); const kind = BAYS[i][f], [d0, d1] = door(kind), zb = back - ROOM.r;
    if ((v > zb - pad && v < zb + pad) && (u < d0 + 0.35 || u > d1 - 0.35)) { const [, v0] = toBay(i, oa, ob); v = v0 < zb ? zb - pad : zb + pad; }
    if (v > zb) { const m = 0.1989 * (ROOM.r + v) - 0.7; u = clamp(u, -m, m); for (const [x0, x1, z0, z1] of SOLID[kind] ?? []) if (u > x0 - 0.4 && u < x1 + 0.4 && v > z0 - 0.4 && v < z1 + 0.4) { const L = [[u - x0 + 0.4, -1, 0], [x1 + 0.4 - u, 1, 0], [v - z0 + 0.4, 0, -1], [z1 + 0.4 - v, 0, 1]].sort((p, q) => p[0] - q[0])[0]; u += L[1] * L[0]; v += L[2] * L[0]; } }
    [a, b] = inBay(i, u, v); return done(); }
  if (h > TBASE - 3 && h < TBASE + 32) { ringClamp(MID.R + DECKW[0] + 0.7, MID.R + DECKW[1] - 0.7); const t = towerNear(a, b); if (t && h > PT - 0.6) { let [u, v] = toTower(t, a, b); const [u0, v0] = toTower(t, oa, ob), i = clamp(Math.round((h - PT) / TF), 0, 6), R = TR[t.kind][i], q0 = Math.hypot(u0, v0), q = Math.hypot(u, v), gate = i === 0 && Math.abs(u) < 1.5 && v > 0; if (i === 0 && v > 0 && Math.abs(u0) < 1.5 && q0 > R - 0.9 && q0 < R + 0.7) u = clamp(u, -1.45, 1.45); /* 站在門洞裡：兩邊是門框 */
      if (q0 < R - 0.2) { if (q > R - 0.8 && !gate) { u *= (R - 0.8) / q; v *= (R - 0.8) / q; } if (!(gate && v > R - 2)) { v = Math.max(v, 0.75); if (u > SHAFT[0] - 0.5) u = SHAFT[0] - 0.5; } for (const [x0, x1, z0, z1] of SOLID[`${t.kind}${i}`] ?? []) if (u > x0 - 0.35 && u < x1 + 0.35 && v > z0 - 0.35 && v < z1 + 0.35) { const L = [[u - x0 + 0.35, -1, 0], [x1 + 0.35 - u, 1, 0], [v - z0 + 0.35, 0, -1], [z1 + 0.35 - v, 0, 1]].sort((p, q) => p[0] - q[0])[0]; u += L[1] * L[0]; v += L[2] * L[0]; } }
      else if (i === 0 && q < R + 0.6 && !gate) { u *= (R + 0.6) / q; v *= (R + 0.6) / q; } [a, b] = inTower(t, u, v); } return done(); }
  if (h > TOP.y) { ringClamp(TOP.R - 5.4, TOP.R + 5.4); return done(); } if (h > LOW.y + 1 && h < LOW.y + 8 && r > 30) { ringClamp(LOW.R - 5.8, LOW.R + 5.8); return done(); }
  if (h > DECK[2].y - 1 && h < DECK[2].y + 3 && r < 14) { ringClamp(6.7, DECK[2].r - 0.8); return done(); } if (h > DECK[1].y - 1 && h < DECK[1].y + 3 && r < 18) { const cz = b - 1.5, q = Math.hypot(a, cz); if (q < 7.4) { a *= 7.4 / q; b = 1.5 + (cz * 7.4) / q; } ringClamp(0, DECK[1].r - 0.8); return done(); }
  if (h < 4) ringClamp(20.6, 999); return done();
}

// ---- 視線碰到什麼：用來決定縮放往哪裡靠、點一下去哪裡 ----
const inRing = (o, r, y) => Math.abs((r - o.R) / o.w) ** N + Math.abs((y - o.y) / o.h) ** N < 1;
export function solid(x, y, z, xray) {
  const far = afarAt(x, z); if (far) { const h = y - far.at[1]; return h < 30 && far.floors(...toAfar(far, x, z)).some((f) => h < f && h > f - 1.4); }
  if (y < 130 && y < height(x, z)) return true; const [a, h, b] = toCity(x, y, z), r = Math.hypot(a, b); if (r > 68 || h > 128) return false; if (h < 0.5 && r < 36) return true; const phi = Math.atan2(a, b);
  if (h > MID.y - MID.h && h < MID.y + MID.h && inRing(MID, r, h)) { if (!xray) return true; if (r < ROOM.back && r > ROOM.hall - 2) return true; return FLOOR.some((f) => h < f && h > f - 0.5); }
  if (inRing(LOW, r, h) && Math.abs(phi) > LOWGAP) return true; if (inRing(TOP, r, h)) return true;
  if (h > TBASE && h < TBASE + 29) { const t = towerNear(a, b); if (t) { const [u, v] = toTower(t, a, b), i = Math.floor((h - PT) / TF), R = TR[t.kind][clamp(i, 0, 6)] * (i > 6 ? 0.6 : 1); if (Math.hypot(u, v) < R) { if (!xray) return true; const g = h - PT - i * TF; return Math.abs(v) < 0.3 || g > TF - 0.3; } if (h < PT && Math.hypot(u, v) < 8.6) return true; } }
  if (r < 17 && (Math.abs(h - DECK[1].y + 0.6) < 0.6 || (r < 11 && Math.abs(h - DECK[2].y + 0.6) < 0.6))) return true; return Math.hypot(a, h - 18.8, b - 2) < 5 || (r < 26 && h < 6) || (r < 3 && h < 122);
}
export function probe(o, d, max = 900, xray = false) { let t = 0.3; const free = solid(o.x, o.y, o.z, xray); let out = !free; while (t < max) { const h = solid(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t, xray); if (!h) out = true; else if (out) return t; t += 0.22 + t * 0.012; } return null; }
export const toCityV = (v) => { const q = toCity(v.x, v.y, v.z); return V(q[0], q[1], q[2]); };


// ---- 電梯：城市電梯串起主塔和環；每棟塔樓有自己的電梯 ----
const stop = (name, x, y, z, look) => ({ name, at: toWorld(x, y, z), look });
export const LIFTS = [{ name: '城市電梯', stops: [
  stop('上層環', Math.sin(0.35) * 50, TOP.y + TOP.h, Math.cos(0.35) * 50, 0), stop('屋頂街區', 0, MID.y + MID.h, 47, 0), ...FLOOR.map((y, i) => stop(`${5 - i} 樓 ${FNAME[i]}`, 2.9, y, 46.4, -1.24)), stop('花園平台', 0, DECK[2].y, 9.6, Math.PI), stop('下層花園環', Math.sin(1.2) * 43, LOW.y + LOW.h, Math.cos(1.2) * 43, 1.2), stop('城市的心', 6.5, DECK[1].y, 13, Math.PI + 0.45), stop('主塔地面', 6, DECK[0].y, 23.5, 0),
] }, ...TOWERS.map((t) => ({ name: t.kind === 'lab' ? '生態研究塔' : '居住塔', tower: t, stops: [6, 5, 4, 3, 2, 1, 0].map((i) => { const [x, z] = inTower(t, 0, 1.7); return stop(`${i + 1} 樓 ${(t.kind === 'lab' ? ['收樣大廳', '蓄水機房', '種子庫', '野生動物監測室', '實驗室', '育苗室', '玻璃溫室'] : ['門廳與收件區', '住家', '共享廚房', '住家', '和潮城共用的客廳', '住家', '空中花園'])[i]}`, x, PT + i * TF, z, t.phi); }) }))];
export const EXTRA = [toWorld(...(([x, z]) => [x, FLOOR[0], z])(inBay(8, 2.9, -6.6)))]; // 另一側的電梯口
export function liftNear(p) { let best = null, m = 3.4; for (const l of LIFTS) l.stops.forEach((q, i) => { const d = Math.hypot(p.x - q.at[0], (p.y - q.at[1]) * 2, p.z - q.at[2]); if (d < m) { m = d; best = { lift: l, i }; } }); return best; }
