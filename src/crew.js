// 工作人員：橘色連身工作服、白色安全帽、背包、手套、工作靴。誰長什麼樣子寫在 LOOK
import * as THREE from 'three';
import { V, PI, TAU, B, clamp, lerp, ease, dark, mixc, sheet } from './kit.js';
import { Tailor, Figure, HIP, THIGH, SHIN, UA, FA, HEAD } from './figure.js';
import { face, hands, patch, strand } from './faces.js';

const SUIT = '#f07a22', TRIM = '#3b4654', WHITE = '#f5f3ec', LIGHT = '#6fdcff', SKY = '#3f9fe0';

export const LOOK = {
  // 種樹的女孩：綁馬尾
  sprout: { scale: 0.98, skin: '#f2c39c', jaw: 0.2, hair: ['parted', '#4a2c20'], tail: true, eye: '#5a3a24', eyeK: 1.24, lash: true, nose: 0.8, browK: 0.85, lip: '#d9705e' },
  // 扶著樹苗的大叔：短鬍子
  ranger: { scale: 1.1, skin: '#d99e72', jaw: 0.1, hair: ['curly', '#3a261c'], few: true, beard: ['short', '#4a2f20'], eye: '#4a3020', eyeK: 1.1, nose: 1.15, browK: 1.35 },
  // 拿透明平板記錄的人
  scout: { scale: 1.02, skin: '#a86c46', jaw: 0.18, hair: ['curly', '#2a1a14'], few: true, eye: '#3a2418', eyeK: 1.22, lash: true, nose: 0.9, browK: 0.9, lip: '#b8584c' },
  // 觀測站平台上的兩個人
  deckA: { scale: 1.04, skin: '#eab98e', jaw: 0.14, hair: ['curly', '#7a5232'], beard: ['stubble', '#7a5232'], eye: '#4a6a7a', eyeK: 1.12, nose: 1, browK: 1.1 },
  deckB: { scale: 0.98, skin: '#c98a5e', jaw: 0.2, hair: ['parted', '#241612'], eye: '#4a2c1c', eyeK: 1.2, lash: true, nose: 0.82, browK: 0.85, lip: '#c4604e' },
};

// ---- 安全帽：圓圓的白色外殼，額頭上有一盞燈，透明面罩推到上面 ----
const brim = (a) => { a = Math.abs(a); const t = ease((a - 0.95) / 0.35), u = ease((a - 1.75) / 0.5); return 0.5 * (1 - t) - 0.28 * t * (1 - u) - 0.5 * u; };
function helmet(T) {
  T.on('head', (b) => b.at(0, HEAD, 0, 0, (b) => {
    b.line(1).add(patch(1.24, 0.06, (x, y, z) => y - brim(Math.atan2(x, z))), WHITE);
    b.line(0.4); const rim = []; for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU - PI, h = brim(a), w = Math.sqrt(1 - h * h) * 0.248; rim.push([Math.sin(a) * w, h * 0.248, Math.cos(a) * w * 0.985]); } b.tube(rim, 0.0125, '#d5dadb', { seg: 90, tube: 6, closed: true });
    for (const s of [-1, 1]) b.cyl(0.042, 0.046, 0.03, TRIM, s * 0.238, -0.02, 0.0, { rz: -s * PI / 2, seg: 14 }).cyl(0.026, 0.026, 0.008, LIGHT, s * 0.266, -0.02, 0, { rz: -s * PI / 2, seg: 12 });
    b.box(0.07, 0.036, 0.03, TRIM, 0, 0.128, 0.212, { r: 0.012, rx: -0.45 }).line(0).ball(0.017, '#fff6d8', 0, 0.152, 0.226, { scale: [1.3, 0.85, 0.5], seg: 10 });
    b.line(0); sheet(b, (u, v) => { const a = PI + (u - 0.5) * 0.34, h = lerp(0.2, -0.06, v), w = Math.sqrt(1 - (h / 0.246) ** 2) * 0.25; return [Math.sin(a) * w, h, Math.cos(a) * w]; }, 4, 8, SUIT, 0.004);
  }));
}
// 透明面罩，另外一片，跟著頭轉
const glass = new THREE.MeshBasicMaterial({ color: '#8fdcf6', transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });
const visorGeo = (() => { const g = new THREE.SphereGeometry(0.272, 24, 8, PI / 2 - 1.12, 2.24, 0.62, 0.62); g.scale(1.02, 1, 0.98); return g; })();

// ---- 工作服 ----
function suit(T, L) {
  const c = L.suit ?? SUIT, d = dark(c, 0.8);
  T.trunk((b) => {
    b.line(1).lathe([[0.02, -0.075], [0.09, -0.07], [0.146, -0.035], [0.158, 0.03], [0.152, 0.1], [0.156, 0.18], [0.15, 0.25], [0.122, 0.305], [0.08, 0.335], [0.05, 0.345]], c, 0, 0, 0, { seg: 26, scale: [1, 1, 0.84] });
    b.line(0.5).lathe([[0.16, 0.012], [0.169, 0.02], [0.169, 0.052], [0.16, 0.06]], TRIM, 0, 0, 0, { seg: 26, scale: [1, 1, 0.85] }).box(0.05, 0.044, 0.016, '#c9ced2', 0, 0.014, 0.142, { r: 0.006 });
    for (const s of [-1, 1]) b.box(0.05, 0.062, 0.04, TRIM, s * 0.128, -0.02, 0.085, { r: 0.01, ry: s * 0.75 }); // 腰包
    b.line(0.3).box(0.008, 0.2, 0.008, d, 0, 0.075, 0.13);
    b.line(0.5); const strap = (s) => [[s * 0.055, 0.318, 0.085], [s * 0.086, 0.26, 0.124], [s * 0.092, 0.17, 0.133], [s * 0.1, 0.07, 0.128]]; for (const s of [-1, 1]) b.tube(strap(s), 0.013, TRIM, { seg: 10, tube: 6 }); b.box(0.2, 0.02, 0.014, TRIM, 0, 0.19, 0.127, { r: 0.004 });
    b.line(0.3).cyl(0.021, 0.021, 0.01, SKY, 0.05, 0.232, 0.122, { rx: PI / 2 - 0.2, seg: 14 }).cyl(0.01, 0.01, 0.012, WHITE, 0.05, 0.232, 0.123, { rx: PI / 2 - 0.2, seg: 10 }); // 徽章
    b.line(0.7).lathe([[0.066, 0.31], [0.092, 0.318], [0.09, 0.352], [0.07, 0.358]], '#dfe3e4', 0, 0, -0.004, { seg: 20, scale: [1, 1, 0.92] });
  });
  // 背包
  if (L.pack !== false) T.on('chest', (b) => {
    b.line(1).box(0.235, 0.27, 0.115, WHITE, 0, 0.0, -0.185, { r: 0.045, seg: 3 }); b.line(0.5).box(0.17, 0.09, 0.03, '#dfe3e4', 0, 0.02, -0.246, { r: 0.014 }).box(0.2, 0.024, 0.13, SUIT, 0, 0.195, -0.186, { r: 0.008 }); for (const s of [-1, 1]) b.cyl(0.024, 0.024, 0.2, '#cfd6d9', s * 0.128, 0.03, -0.19, { seg: 10 });
    b.line(0).box(0.075, 0.016, 0.01, LIGHT, 0, 0.148, -0.246, { r: 0.004 }).box(0.04, 0.012, 0.01, LIGHT, 0, 0.125, -0.246, { r: 0.004 });
  });
  for (const [k, s] of [['L', 1], ['R', -1]]) {
    const N = UA + FA; T.limb(`u${k}`, `f${k}`, UA, [[0.03, N - 0.02], [0.046, N - 0.028], [0.05, N - 0.06], [0.052, UA + 0.05], [0.05, UA], [0.056, UA - 0.08], [0.062, 0.03], [0.058, 0], [0.042, -0.03], [0.018, -0.044], [0, -0.046]], c, { seg: 14, soft: 0.06 });
    T.on(`f${k}`, (b) => b.line(0.5).lathe([[0.05, -FA + 0.004], [0.054, -FA + 0.016], [0.05, -FA + 0.05]], WHITE, 0, 0, 0, { seg: 14 })); T.on(`u${k}`, (b) => b.line(0).cyl(0.0605, 0.0605, 0.02, '#e9edee', 0, -0.09, 0, { seg: 14, open: true }));
    const M = THIGH + SHIN; T.limb(`t${k}`, `s${k}`, THIGH, [[0.05, M - 0.05], [0.066, M - 0.055], [0.07, M - 0.1], [0.068, THIGH + 0.02], [0.07, THIGH - 0.03], [0.079, THIGH - 0.1], [0.082, 0.05], [0.07, 0.0], [0, -0.02]], c, { seg: 16, soft: 0.06 });
    T.on(`s${k}`, (b) => b.line(0.6).ball(0.05, TRIM, 0, -0.012, 0.045, { scale: [0.95, 1.1, 0.6], seg: 12 }).line(0).cyl(0.0705, 0.0705, 0.02, '#e9edee', 0, -0.09, 0, { seg: 16, open: true }));
    // 工作靴：圓圓的鞋頭、淺色鞋底
    T.on(`a${k}`, (b) => b.line(0.8).cyl(0.056, 0.06, 0.085, TRIM, 0, -0.045, -0.004, { seg: 16 }).ball(0.066, TRIM, 0, -0.045, 0.056, { scale: [0.94, 0.68, 1.12], seg: 14 }).box(0.126, 0.02, 0.215, '#d8d2c4', 0, -0.086, 0.028, { r: 0.01, seg: 2 }).line(0.4).box(0.075, 0.014, 0.02, SUIT, 0, -0.012, 0.052, { r: 0.004 })); void s;
  }
}
function tail(T, c) { T.on('head', (b) => b.at(0, HEAD, 0, 0, (b) => { b.line(0.7).ring(0.03, 0.012, SKY, 0, -0.085, -0.196, { rx: 0.5, seg: 12 }); for (const [x, k] of [[0, 1], [0.022, 0.9], [-0.022, 0.92]]) strand(b, [[x, -0.07, -0.165], [x * 1.4, -0.098, -0.245], [x * 2, -0.19, -0.29], [x * 1.4, -0.3 * k, -0.262], [x * 0.6, -0.36 * k, -0.27]], 0.042, 0.014, x ? dark(c, 0.9) : c, 10); })); }

export { suit, helmet, tail, visorGeo, glass, brim };
export function makePerson(id) {
  const L = { ...LOOK[id], cap: brim }, T = new Tailor(); suit(T, L); face(T, L); helmet(T); hands(T, { ...L, skin: '#f1efe8' }); if (L.tail) tail(T, L.hair[1]);
  const f = new Figure(id, T.build(), { scale: L.scale, sx: 0.148 }); f.bones.head.scale.setScalar(1.2);
  const v = new THREE.Mesh(visorGeo, glass); v.position.set(0, HEAD + 0.004, 0); v.renderOrder = 3; v.raycast = () => {}; f.bones.head.add(v); return f;
}

// ---- 動作 ----
const { sin, cos } = Math, q = V();
const local = (f, p) => { const a = f.root.rotation.y, k = f.root.scale.x, x = (p.x - f.root.position.x) / k, z = (p.z - f.root.position.z) / k; return [x * cos(a) - z * sin(a), (p.y - f.root.position.y) / k, x * sin(a) + z * cos(a)]; };
const kneel = (f, t, lean) => { const b = sin(t * 1.5 + f.phase); f.hy = 0.268 * f.s; f.body(f.hy, { lean: lean + b * 0.015, pitch: 0.05 }); f.foot('L', 0.1 * f.s, 0, 0.14 * f.s); f.foot('R', -0.085 * f.s, 0.03, -0.17 * f.s, { toe: 1.0 }); };
const stand = (f, t) => { const w = sin(t * 0.5 + f.phase), b = sin(t * 1.6 + f.phase); f.hy = (HIP - 0.01) * f.s; f.body(f.hy + b * 0.003, { x: w * 0.012, roll: w * 0.02, side: -w * 0.03, lean: 0.02 + b * 0.01 }); for (const [k, s] of [['L', 1], ['R', -1]]) f.foot(k, s * 0.085 * f.s, 0, 0); };
const SEAT = 0.075; // 坐著時，骨盆比椅面高多少
export const ACT = {
  // 兩隻手輪流把土拍實
  plant(f, t, c) { kneel(f, t, 0.34); for (const [k, s] of [['L', 1], ['R', -1]]) { const u = Math.max(0, sin(t * 3.1 + (s > 0 ? 0 : PI))), [x, y, z] = local(f, q.copy(c.hole)); f.fingers(k, 'open'); f.hand(k, x + s * 0.13, y + 0.08 + u * 0.05, z - 0.13, { flare: 0.9 }); f.aim(k, [-s * 0.35, -0.55, 0.8], 0.9); } const up = ease((sin(t * 0.37 + 2) - 0.6) / 0.2); f.look(lerp(0.2, -0.12, up) + sin(t * 0.7) * 0.03, lerp(-0.12, 0.28, up)); f.face.smile = 1; f.face.happy = up > 0.6 ? 1 : 0; },
  // 扶著樹苗，等土拍好；偶爾抬頭看夥伴
  steady(f, t, c) { kneel(f, t, 0.24); const [x, y, z] = local(f, q.copy(c.hole)), up = ease((sin(t * 0.5) - 0.35) / 0.3); f.fingers('L', 'grip'); f.fingers('R', 'open'); f.hand('L', x + 0.035, y + 0.27, z - 0.045, { flare: 0.8 }); f.hand('R', x - 0.15, y + 0.09, z - 0.09, { flare: 0.8 }); f.aim('R', [0.4, -0.5, 0.8], 0.9); f.look(lerp(0.2, -0.08, up), lerp(0.14, -0.2, up)); f.face.happy = up > 0.6 ? 1 : 0; },
  // 看著平板記錄
  record(f, t) { stand(f, t); const tap = Math.max(0, sin(t * 2.3)) * (sin(t * 0.6) > -0.2 ? 1 : 0); f.fingers('L', 'grip'); f.hand('L', 0.15 * f.s, 0.6 * f.s, 0.24 * f.s, { flare: 0.7 }); f.fingers('R', 'point'); f.hand('R', (-0.03 + sin(t * 0.9) * 0.05) * f.s, (0.68 + sin(t * 0.7) * 0.03) * f.s, (0.215 + tap * 0.03) * f.s, { flare: 0.9 }); f.look(0.2 + sin(t * 0.4) * 0.05, sin(t * 0.5) * 0.12); },
  // 靠著欄杆看山谷，一個人指給另一個人看
  point(f, t) { stand(f, t); const u = ease((sin(t * 0.55) + 0.4) / 0.4); f.fingers('R', u > 0.5 ? 'point' : 'relax'); f.hand('R', lerp(-0.2, -0.24, u) * f.s, lerp(0.46, 0.8, u) * f.s, lerp(0.06, 0.33, u) * f.s, { flare: 0.8 }); f.hand('L', 0.2 * f.s, 0.46 * f.s, 0.05 * f.s); f.look(0.02, lerp(0.3, -0.25, u)); f.face.open = u > 0.6 ? 0.45 + 0.45 * Math.abs(sin(t * 7)) : 0; },
  // ---- 城市裡的居民 ----
  idle(f, t) { stand(f, t); f.fingers('L', 'relax'); f.fingers('R', 'relax'); f.hand('L', 0.2 * f.s, 0.47 * f.s, 0.05 * f.s); f.hand('R', -0.2 * f.s, 0.47 * f.s, 0.05 * f.s); f.look(sin(t * 0.4 + f.phase) * 0.06, sin(t * 0.31 + f.phase) * 0.45); },
  // 走路：手腳前後擺
  walk(f, t) { const w = t * 6.2 + f.phase, a = sin(w); f.hy = (HIP - 0.018) * f.s; f.body(f.hy + Math.abs(cos(w)) * 0.012, { lean: 0.06, twist: a * 0.1, yaw: -a * 0.06 }); for (const [k, s] of [['L', 1], ['R', -1]]) { const u = sin(w + (s > 0 ? 0 : PI)), h = Math.max(0, cos(w + (s > 0 ? 0 : PI))); f.foot(k, s * 0.07 * f.s, h * 0.06 * f.s, u * 0.15 * f.s, { toe: h * 0.5 }); f.fingers(k, 'relax'); f.hand(k, s * 0.2 * f.s, 0.48 * f.s, -u * 0.15 * f.s + 0.03); } f.look(0.02, sin(t * 0.3 + f.phase) * 0.3); },
  sit(f, t) { const h = f.seat ?? 0.33, b = sin(t * 1.4 + f.phase); f.hy = h + SEAT * f.s; f.body(f.hy, { lean: 0.06 + b * 0.012, z: -0.02 }); f.legs(-1.42, 1.36, 0.06); const g = f.chat ? Math.max(0, sin(t * 0.7 + f.phase)) : 0; f.fingers('L', 'relax'); f.fingers('R', g > 0.4 ? 'open' : 'relax'); f.hand('L', 0.1 * f.s, h + 0.17 * f.s, 0.17 * f.s); f.hand('R', lerp(-0.1, -0.2, g) * f.s, h + lerp(0.17, 0.42, g) * f.s + sin(t * 5) * 0.02 * g, lerp(0.17, 0.24, g) * f.s, { flare: 0.7 }); f.look(0.05 + b * 0.02, (f.toward ?? 0) + sin(t * 0.43 + f.phase) * 0.18); f.face.open = f.chat && g > 0.4 ? 0.3 + 0.4 * Math.abs(sin(t * 8)) : 0; f.face.happy = sin(t * 0.33 + f.phase) > 0.75 ? 1 : 0; },
  // 坐著，兩手捧著一樣東西低頭看
  cup(f, t) {
    ACT.sit(f, t); const h = f.seat ?? 0.33, y = h + (0.27 + sin(t * 1.2) * 0.006) * f.s;
    f.body(f.hy, { lean: 0.13, z: -0.02 }); for (const [k, s] of [['L', 1], ['R', -1]]) { f.fingers(k, 'open'); f.hand(k, s * 0.1 * f.s, y, 0.235 * f.s, { flare: 0.9 }); f.aim(k, [-s * 0.55, 0.15, 1], 0.6 * s); }
    f.look(0.3, 0); f.face.happy = 1; f.face.open = 0;
  },
  eat(f, t) { ACT.sit(f, t); const u = ease((sin(t * 0.9 + f.phase) + 0.1) / 0.5); f.fingers('R', 'grip'); f.hand('R', lerp(-0.12, -0.05, u) * f.s, lerp(0.62, 0.82, u) * f.s, lerp(0.3, 0.2, u) * f.s, { flare: 0.7 }); f.face.open = u > 0.85 ? 0.7 : 0; },
  // 兩手在桌面上操作
  type(f, t) { stand(f, t); for (const [k, s] of [['L', 1], ['R', -1]]) { f.fingers(k, 'open'); f.hand(k, s * (0.1 + sin(t * 1.7 + s) * 0.03) * f.s, (0.62 + Math.max(0, sin(t * 5.5 + s * 1.5)) * 0.018) * f.s, 0.27 * f.s, { flare: 0.8 }); f.aim(k, [0, -0.35, 1], 1.2); } f.look(0.12, sin(t * 0.6 + f.phase) * 0.3); },
  scope(f, t) { stand(f, t); const up = ease((sin(t * 0.45 + f.phase) - 0.5) / 0.25); f.body(f.hy, { lean: lerp(0.32, 0.06, up) }); f.fingers('L', 'grip'); f.fingers('R', 'grip'); f.hand('L', 0.11 * f.s, 0.66 * f.s, 0.28 * f.s); f.hand('R', -0.11 * f.s, 0.66 * f.s, 0.28 * f.s); f.look(lerp(0.3, -0.05, up), lerp(0, 0.4, up)); f.face.happy = up > 0.7 ? 1 : 0; },
  // 一手拿鍋、一手翻炒
  cook(f, t) { stand(f, t); f.fingers('L', 'grip'); f.fingers('R', 'grip'); f.hand('L', 0.14 * f.s, 0.66 * f.s, 0.26 * f.s); f.hand('R', (-0.06 + sin(t * 4.4) * 0.05) * f.s, 0.7 * f.s, (0.28 + cos(t * 4.4) * 0.04) * f.s, { flare: 0.9 }); f.look(0.22, sin(t * 0.5) * 0.25); f.face.happy = sin(t * 0.6) > 0.6 ? 1 : 0; },
  // 照顧架子上的苗、轉閥門
  tend(f, t) { stand(f, t); const u = sin(t * 0.9 + f.phase); f.fingers('L', 'open'); f.fingers('R', 'open'); f.hand('L', 0.13 * f.s, (0.78 + u * 0.05) * f.s, 0.28 * f.s, { flare: 0.8 }); f.hand('R', (-0.12 + u * 0.04) * f.s, (0.7 - u * 0.05) * f.s, 0.28 * f.s, { flare: 0.8 }); f.aim('L', [-0.2, 0.2, 1], 1); f.aim('R', [0.2, 0.1, 1], 1); f.look(-0.02, u * 0.18); },
  valve(f, t) { stand(f, t); const a = sin(t * 0.8) * 0.9; f.body(f.hy, { lean: 0.1, side: sin(t * 0.8) * 0.05 }); f.fingers('L', 'grip'); f.fingers('R', 'grip'); f.hand('L', cos(a) * 0.15 * f.s, (0.86 + sin(a) * 0.14) * f.s, 0.27 * f.s, { flare: 1 }); f.hand('R', -cos(a) * 0.15 * f.s, (0.86 - sin(a) * 0.14) * f.s, 0.27 * f.s, { flare: 1 }); f.look(-0.08, 0); },
  // 指揮：兩隻手引導
  guide(f, t) { stand(f, t); const u = sin(t * 1.6); f.fingers('L', 'open'); f.fingers('R', 'open'); f.hand('L', (0.3 + u * 0.05) * f.s, (0.98 + u * 0.06) * f.s, 0.12 * f.s, { flare: 1 }); f.hand('R', -(0.3 + u * 0.05) * f.s, (0.98 + u * 0.06) * f.s, 0.12 * f.s, { flare: 1 }); f.aim('L', [0.3, 1, 0], 0); f.aim('R', [-0.3, 1, 0], 0); f.look(-0.3, sin(t * 0.5) * 0.3); },
  // 好久不見：兩隻手抱過去，頭靠在一起，輕輕搖
  hug(f, t) { stand(f, t); const u = sin(t * 0.9) * 0.03; f.body(f.hy, { lean: 0.13, side: u }); f.fingers('L', 'open'); f.fingers('R', 'open'); f.hand('L', 0.07 * f.s, 0.79 * f.s, 0.36 * f.s, { flare: 0.9 }); f.hand('R', -0.1 * f.s, 0.69 * f.s, 0.35 * f.s, { flare: 0.9 }); f.look(0.12, 0.34); f.face.happy = 1; },
  lean(f, t) { stand(f, t); f.fingers('L', 'grip'); f.fingers('R', 'grip'); f.hand('L', 0.14 * f.s, 0.66, 0.3, { flare: 0.9 }); f.hand('R', -0.14 * f.s, 0.66, 0.3, { flare: 0.9 }); f.look(0.05 + sin(t * 0.5) * 0.05, 0.2 + sin(t * 0.33) * 0.25); },
};
// 點到誰，誰就抬頭跟你揮手
export function hello(f, t, cam, k) {
  const [x, y, z] = local(f, q.copy(cam)), yaw = clamp(Math.atan2(x, z), -1.05, 1.05), pitch = clamp(-Math.atan2(y - f.hy - 0.45 * f.s, Math.hypot(x, z)), -0.4, 0.3); f.look(pitch * k - 0.1 * k, yaw * k); f.face.happy = k > 0.5 ? 1 : 0; const s = x >= 0 ? 1 : -1, h = s > 0 ? 'L' : 'R'; f.fingers(h, 'open'); f.hand(h, s * (0.27 + sin(t * 9) * 0.04) * f.s, f.hy + 0.52 * f.s, 0.12 * f.s, { flare: 1 }); f.aim(h, [s * (0.1 + sin(t * 9) * 0.3), 1, 0.1]);
}

// 遠處的小人：城市和工地裡用，一個人只有幾十個面
export function tinyPerson(white) { const b = B().line(0), c = white ? '#f3f3ee' : SUIT; b.cyl(0.2, 0.26, 0.7, c, 0, 0.55, 0, { seg: 7 }).box(0.2, 0.62, 0.24, dark(c, 0.88), 0.12, 0, 0).box(0.2, 0.62, 0.24, dark(c, 0.88), -0.12, 0, 0); for (const s of [-1, 1]) b.box(0.13, 0.6, 0.15, c, s * 0.32, 0.6, 0.06, { rx: -0.35 }); b.ball(0.34, '#e8b48c', 0, 1.52, 0.03, { seg: 8 }).ball(0.37, white ? '#5a3a28' : WHITE, 0, 1.6, -0.03, { seg: 8 }); if (!white) b.box(0.36, 0.5, 0.2, WHITE, 0, 0.7, -0.28); return b; }
void mixc; void TAU;
