import './style.css';
import * as THREE from 'three';
import { AIR, V, PI, clamp, ease, lerp, B, MAT } from './kit.js';
import { makeLand, height, HUT } from './land.js';
import { makeSpire } from './spire.js';
import { makeLedge, HOLE } from './ledge.js';
import { makePerson, ACT, hello } from './crew.js';
import { makeLight } from './light.js';
import { makeNav } from './nav.js';
import { makePost } from './post.js';
import { toWorld, toCity, YAW, liftNear, EXTRA, LIFTS, probe, push as wall, floorAt, state } from './plan.js';
import { makeResidents } from './folk.js';
import { makeXray } from './xray.js';
import { makeRain } from './rain.js';
import { PLACES, TOURS, where } from './guide.js';
import { makeDetail, PX, VIEW, nearFirst } from './detail.js';

const $ = (s) => document.querySelector(s), canvas = $('#view'), renderer = (() => { try { return new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch (e) { document.body.classList.add('no3d'); throw e; } })();
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.08, 3200), post = makePost(renderer), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches; post.glow = 0.4;

// ---- 場景 ----
const light = makeLight(scene), land = makeLand(scene), spire = makeSpire(scene), ledge = makeLedge(scene), rain = makeRain(scene);
// 岩台上的五個人
const c = Math.cos(0.5), s = Math.sin(0.5), deck = (x, z) => [HUT.x + x * c + z * s, HUT.y + 0.03, HUT.z - x * s + z * c];
const CAST = [['sprout', 'plant', [-0.5, 0.02, -0.17], 1.24, '小禾', '種樹的人', ['土要拍實，根才站得穩。', '這是今年第一百棵。等它長高，城市也蓋好了。']], ['ranger', 'steady', [0.47, 0.02, -0.3], -1.0, '大山', '護林員', ['別急，我先扶好，她再填土。', '後面那棵老樹，比我們所有人都老。']], ['scout', 'record', [-1.62, null, -0.15], 0.75, '阿敏', '生態記錄員', ['溼度剛好。這塊地可以再種六棵。', '山谷裡的水、土、動物，每天都要記一次。']], ['deckA', 'point', deck(3.5, 1.45), 0.75, '志遠', '觀測員', ['你看，上層環只差最後一段了！', '想進城的話，按左上角選一個地方就到了。']], ['deckB', 'lean', deck(2.55, 1.62), 0.5, '阿潔', '觀測員', ['早上的霧散掉以後，看得到鹿走過來。', '從這裡看城市，最好看的是傍晚。']]];
const crew = CAST.map(([id, act, [x, y, z], r, name, role, lines]) => { const f = makePerson(id); f.root.position.set(x, y ?? height(x, z), z); f.root.rotation.y = r; f.act = act; f.hi = 0; scene.add(f.root); const o = { name, role, lines, f, s: 1, h: 1.2 * f.s * (act === 'plant' || act === 'steady' ? 0.78 : 1), pos: f.root.position, vis: true, crew: true }; f.o = o; return f; });
// 透明平板
const pad = B().line(0.5).box(0.4, 0.27, 0.012, '#dff4fb', 0, 0, 0, { r: 0.006 }).line(0).use('glow').box(0.37, 0.24, 0.006, '#1f86b4', 0, 0.015, -0.008); for (const [x, y, w] of [[-0.09, 0.2, 0.13], [-0.1, 0.17, 0.1], [0.1, 0.05, 0.12], [0.1, 0.08, 0.08]]) pad.box(w, 0.011, 0.004, '#bff2ff', x, y, -0.013); pad.ring(0.052, 0.006, '#9ff0c0', 0.085, 0.175, -0.013, { seg: 20, tube: 4 }).tube([[-0.15, 0.05, -0.013], [-0.09, 0.1, -0.013], [-0.05, 0.075, -0.013], [0, 0.13, -0.013]], 0.005, '#9ff0c0', { seg: 12, tube: 4 }); pad.box(0.4, 0.05, 0.004, '#f07a22', 0, 0.02, 0.008).ring(0.03, 0.006, '#6fdcff', 0, 0.16, 0.009, { seg: 20, tube: 4 }); const tablet = pad.build({ cast: false }); { const f = crew[2]; tablet.position.set(0.02, 0.6, 0.36); tablet.rotation.set(0.62, 0, 0); tablet.scale.setScalar(f.s); f.root.add(tablet); }

const detail = makeDetail(scene), rig = makeNav(camera, canvas, $('#stick'), $('#stick i')), xray = makeXray(renderer), folk = makeResidents(scene, spire.rings.hoist); rig.fly({ at: [0, 50, 0], r: 190, city: 1 }, true);

// ---- 提示、淡入淡出 ----
const show = (el, v) => { el.hidden = !v; }; let hintT = 0; const hint = (t, sec = 6) => { const h = $('#hint'); h.textContent = t; h.classList.add('on'); hintT = sec; };
const TIP = touch ? { look: '一指轉動，兩指縮放和平移，點兩下飛過去', walk: '左邊搖桿走路，在畫面上滑動看四周', fly: '左邊搖桿飛行，右邊按鈕上下，滑動轉方向' } : { look: '拖曳轉動，滾輪拉近，右鍵拖曳平移，點兩下飛過去', walk: 'W A S D 走路，拖曳看四周，Shift 跑步', fly: 'W A S D 飛行，拖曳轉方向，E 往上，Q 往下' };
const swift = (f, far) => { if (!far || calm) return f(); $('#fade').classList.add('on'); setTimeout(() => { f(); setTimeout(() => $('#fade').classList.remove('on'), 60); }, 230); };

// ---- 模式、透視、夜晚 ----
let night = false; const setNight = (v, fast) => { night = v; light.go(v ? 1 : 0, fast); $('#sky').setAttribute('aria-pressed', v); $('#sky span').textContent = v ? '看白天' : '看夜晚'; };
const setXray = (v, fast) => { xray.on = rig.xray = v; if (fast) xray.k = v ? 1 : 0; $('#xray').setAttribute('aria-pressed', v); };
const paint = (m) => { document.querySelectorAll('#modes button').forEach((b) => b.setAttribute('aria-checked', b.dataset.m === m)); show($('#stick'), touch && m !== 'look'); show($('#alt'), touch && m === 'fly'); show($('#reach'), m === 'look'); AIR.near.value = m === 'look' ? 0 : 1; hint(TIP[m]); }; rig.onmode = paint;
const setMode = (m) => { if (m === rig.mode) return; if (tour) endTour(); if (!rig.setMode(m)) return hint('這裡沒有地方可以站，先對準地面或平台'); if (m === 'walk' && xray.on) setXray(false); };
document.querySelectorAll('#modes button').forEach((b) => (b.onclick = () => { setMode(b.dataset.m); canvas.focus({ preventScroll: true }); })); $('#sky').onclick = () => setNight(!night); $('#xray').onclick = () => { setXray(!xray.on); if (xray.on) hint('圓圈對準房子，就看得到裡面。房子本身沒有變', 5); };
const press = (el, on, off) => { el.onpointerdown = (e) => { el.setPointerCapture(e.pointerId); on(); }; el.onpointerup = el.onpointercancel = off; }; let push = 0; press($('#rise'), () => (rig.lift = 1), () => (rig.lift = 0)); press($('#sink'), () => (rig.lift = -1), () => (rig.lift = 0)); press($('#closer'), () => { push = -1; rig.zoom(0.8); }, () => (push = 0)); press($('#wider'), () => { push = 1; rig.zoom(1.25); }, () => (push = 0)); $('#closer').onclick = (e) => { if (!e.detail) rig.zoom(0.75); }; $('#wider').onclick = (e) => { if (!e.detail) rig.zoom(1.33); };

// ---- 去哪裡 ----
const list = $('#places'), openMap = (v) => { show(list, v); $('#map').setAttribute('aria-expanded', v); if (v) hush(); }; $('#map').onclick = () => openMap(list.hidden);
const walkTo = (w) => { const at = w.city ? toWorld(...w.at) : [w.at[0], Math.max(w.at[1], height(w.at[0], w.at[2])), w.at[2]]; swift(() => { folk.clear(...at); rig.setMode('walk', { at, yaw: w.yaw + (w.city ? YAW : 0), pitch: w.pitch }); }, true); };
const visit = (p) => { openMap(false); hush(); if (tour) endTour(); if (rig.mode === 'walk') { setXray(false); return walkTo(p.walk); } if (rig.mode === 'fly') rig.setMode('look'); setXray(!!p.view.xray); rig.fly(p.view, calm); };
for (const p of PLACES) { const b = document.createElement('button'); b.type = 'button'; b.textContent = p.name; b.onclick = () => visit(p); $('#spots').append(b); }
for (const k in TOURS) { const b = document.createElement('button'); b.type = 'button'; b.textContent = TOURS[k].name; b.onclick = () => startTour(k); $('#trips').append(b); }

// ---- 跟著看 ----
let tour = null; const FX = { rain: () => rain.go(true), h0: () => { spire.rings.st.speed = 0.4; spire.rings.st.goal = 0.36; }, h1: () => { spire.rings.st.speed = 0.075; spire.rings.st.goal = 0.72; }, h2: () => { spire.rings.st.speed = 0.075; spire.rings.st.goal = 1; }, c0: () => (spire.core.st.goal = 0), c1: () => (spire.core.st.goal = 1) };
const step = (i) => { const T = TOURS[tour.k], [title, text, view, fx] = T.steps[i]; tour.i = i; $('#count').textContent = `${T.name}　${i + 1} / ${T.steps.length}`; $('#tour h2').textContent = title; $('#cap').textContent = text; $('#prev').disabled = i === 0; $('#prev').style.visibility = i ? '' : 'hidden'; $('#next').textContent = i + 1 === T.steps.length ? '看完了' : '下一步'; rain.go(false); FX[fx]?.(); setXray(!!view.xray); rig.fly(view, calm); };
function startTour(k) { openMap(false); hush(); if (rig.mode !== 'look') rig.setMode('look'); tour = { k, i: 0 }; show($('#tour'), true); document.body.classList.add('busy'); step(0); $('#hint').classList.remove('on'); }
function endTour() { rain.go(false); if (tour?.k === 'core') spire.core.st.goal = 0; tour = null; show($('#tour'), false); document.body.classList.remove('busy'); }
$('#next').onclick = () => (tour.i + 1 < TOURS[tour.k].steps.length ? step(tour.i + 1) : endTour()); $('#prev').onclick = () => step(Math.max(0, tour.i - 1)); $('#quit').onclick = endTour;

// ---- 和居民說話 ----
let who = null; const say = $('#say'), headOf = (o, out) => (o.crew ? out.copy(o.pos).setY(o.pos.y + o.h) : folk.head(o, out));
const talk = (o) => { if (tour) endTour(); const same = who === o; who = o; o.n = same || o.n === undefined ? ((o.n ?? -1) + 1) % o.lines.length : (o.n + 1) % o.lines.length; if (o.crew) o.f.hi = 6; else folk.greet(o, now); $('#who b').textContent = o.name; $('#who span').textContent = o.role; $('#line').textContent = o.lines[o.n]; show($('#more'), o.lines.length > 1); show($('#lead'), !!o.tour); if (o.tour) $('#lead').textContent = TOURS[o.tour].ask; show(say, true); openMap(false); bubble(); const d = camera.position.distanceTo(o.pos); if (rig.mode === 'look' && !same && d > 16 * o.s) rig.fly({ at: [o.pos.x, o.pos.y + o.h * 0.75, o.pos.z], r: 7.5 * o.s, az: rig.g.az, el: clamp(rig.g.el, 0.02, 0.35), tall: 1.2 }, calm); };
function hush() { show(say, false); if (who && !who.crew) folk.say = null; who = null; }
$('#more').onclick = () => who && talk(who); $('#bye').onclick = hush; $('#lead').onclick = () => { const k = who?.tour; hush(); if (k) startTour(k); };
const hp = V(); function bubble() { if (!who) return; headOf(who, hp); const d = camera.position.distanceTo(hp); hp.y += 0.12 * who.s; hp.project(camera); const w = say.offsetWidth, h = say.offsetHeight, x = (hp.x * 0.5 + 0.5) * innerWidth, y = (0.5 - hp.y * 0.5) * innerHeight, off = hp.z > 1 || x < -40 || x > innerWidth + 40 || y < -60 || y > innerHeight + 60; if (off && d > 14 * who.s && !rig.busy()) return hush(); const X = clamp(x - w / 2, 12, innerWidth - w - 12), Y = clamp(y - h - 14, 70, innerHeight - h - 96); say.style.transform = `translate(${X.toFixed(1)}px, ${Y.toFixed(1)}px)`; say.style.setProperty('--tip', `${clamp(x - X, 24, w - 24)}px`); say.classList.toggle('side', off || Math.abs(Y - (y - h - 14)) > 3); }
const ray = new THREE.Raycaster(), nd = new THREE.Vector2(), aim = (x, y) => { ray.setFromCamera(nd.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera); const h = ray.intersectObjects(crew.map((f) => f.hit))[0]; if (h) return crew.find((f) => f.id === h.object.userData.person).o; const o = folk.pick(ray.ray, 110); if (!o) return null; const w = rig.hit(x, y); return w && !xray.k && !xray.inside && camera.position.distanceTo(w) < camera.position.distanceTo(o.pos) - 4 ? null : o; };
rig.tap = (x, y) => { if (!list.hidden) return openMap(false); const o = aim(x, y); if (o) talk(o); else if (who) hush(); };

// ---- 走近時能做的事：說話、搭電梯 ----
const lift = $('#lift'); let near = null; const act = $('#act');
const ride = (L, i) => { show(act, false); show(lift, true); $('#lift h2').textContent = L.name; const S = $('#stops'); S.replaceChildren(...L.stops.map((q, j) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = q.name; if (j === i) b.setAttribute('aria-current', 'true'); b.onclick = () => { show(lift, false); if (j !== i) swift(() => { hush(); folk.clear(...q.at); rig.setMode('walk', { at: q.at, yaw: q.look + YAW + PI }); }, true); canvas.focus({ preventScroll: true }); }; return b; })); S.firstChild.focus(); }; $('#stay').onclick = () => show(lift, false);
const around = () => { near = null; if (rig.mode !== 'look' && !who && lift.hidden) { let m = 1e9; for (const o of [...folk.live, ...crew.map((f) => f.o)]) { const a = o.pos.x - camera.position.x, b = o.pos.z - camera.position.z, d = Math.hypot(a, b) / o.s; if (d > 2.6 || Math.abs(o.pos.y + o.s - camera.position.y) > 1.3 * o.s) continue; const f = (a * rig.dir.x + b * rig.dir.z) / (Math.hypot(a, b) || 1); if (f > 0.35 && d - f * 5 < m) { m = d - f * 5; near = { text: `和${o.name}說話`, run: () => talk(o) }; } } if (!near && rig.mode === 'walk') { const e = liftNear(rig.feet) ?? (EXTRA.some((q) => Math.hypot(rig.feet.x - q[0], (rig.feet.y - q[1]) * 2, rig.feet.z - q[2]) < 3.2) ? { lift: LIFTS[0], i: 2 } : null); if (e) near = { text: '搭電梯', run: () => ride(e.lift, e.i) }; } } show(act, !!near); if (near && act.textContent !== near.text) act.textContent = near.text; }; act.onclick = () => near?.run();
addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase(); if (k === 'n') setNight(!night); else if (k === 'x') $('#xray').click(); else if (k === 'f' && near) near.run(); else if (k === '1' || k === '2' || k === '3') setMode(['look', 'walk', 'fly'][k - 1]); else if (k === 'escape') { if (!lift.hidden) show(lift, false); else if (!list.hidden) openMap(false); else if (who) hush(); else if (tour) endTour(); } else if ((k === '+' || k === '=') && rig.mode === 'look') rig.zoom(0.8); else if (k === '-' && rig.mode === 'look') rig.zoom(1.25); });

// ---- 畫面大小與畫質 ----
renderer.setOpaqueSort(nearFirst(camera));
const DOTS = 1.9e6, tier = [1, 0.84, 0.7, 0.58]; let lv = 0, slow = 0, acc = 0, rounds = 0, fixed = false;
function size() { const w = innerWidth, h = innerHeight, dp = devicePixelRatio || 1, r = Math.min(dp, 1.75, Math.max(Math.sqrt(DOTS / (w * h)), 0.7)) * tier[lv]; renderer.setPixelRatio(r); renderer.setSize(w, h, false); post.size(w, h, r, lv); camera.aspect = w / h; camera.fov = w / h < 0.8 ? 52 : 44; camera.updateProjectionMatrix(); const px = (h * r) / (2 * Math.tan((camera.fov * PI) / 360)); land.size(px); ledge.size(px); PX.v = (1.5 * 2 * Math.tan((camera.fov * PI) / 360)) / (h * r); /* 差一個半像素以內就用簡單的 */ }
addEventListener('resize', size); size();
const took = [], pace = (dt) => { took.push(dt); acc += dt; if (acc < 0.8 || took.length < 8) return; took.sort((a, b) => a - b); const ms = took[Math.floor(took.length * 0.65)] * 1000; /* 三成五以上的格子都慢才算慢，偶爾卡一下不算 */ acc = took.length = 0; app.ms = ms; if (fixed || rounds++ < 3 || document.visibilityState !== 'visible') return; slow = ms > 23 && ms < 900 ? slow + 1 : 0; /* 視窗被蓋住時瀏覽器只給每秒一格，那不是慢 */ if (slow >= 2 && lv < 3) { lv++; slow = 0; size(); } };

// ---- 每一格 ----
let now = 0, frame = 0, spot = ''; const ctx = { hole: HOLE }, ring = $('#ring');
function tick(dt, draw = true) {
  now += dt; frame++; if (push) rig.zoom(Math.exp(push * dt * 1.5)); if (hintT > 0 && (hintT -= dt) <= 0) $('#hint').classList.remove('on');
  rig.people = [...[...folk.live].map((o) => ({ x: o.pos.x, y: o.pos.y, z: o.pos.z, s: o.s })), ...(camera.position.z > -30 ? crew.map((f) => ({ x: f.root.position.x, y: f.root.position.y, z: f.root.position.z, s: 1 })) : [])]; folk.you = rig.mode === 'walk' ? rig.feet : null; rig.update(dt); const p = camera.position, atLedge = Math.hypot(p.x, p.z) < 60;
  light.st.focus.copy(rig.focus); light.st.size = clamp(rig.span * 1.15, atLedge ? 6 : 14, 150); light.update(dt, now); scene.fog.near = 60 + rig.span; scene.fog.far = 1500 + rig.span * 2;
  if (atLedge || frame % 6 === 0) for (const f of crew) { f.face.happy = 0; f.face.open = 0; ACT[f.act](f, now, ctx); if (f.hi > 0) { f.hi -= dt; hello(f, now, p, ease(clamp(Math.min(6 - f.hi, f.hi) * 4))); if (f.hi > 3 && who?.f === f) f.face.open = 0.25 + 0.4 * Math.abs(Math.sin(now * 9)); } f.settle(1 - Math.exp(-dt * 9), dt, now); f.root.updateMatrixWorld(true); f.lod(p.distanceTo(f.root.position)); }
  spire.update(now, dt, camera); ledge.update(now); rain.update(now, dt); xray.update(rig, camera, dt); folk.update(now, dt, p, xray); if (who && frame % 1 === 0) bubble();
  if (frame % 8 === 0) { around(); const f = rig.mode === 'look' ? rig.focus : p, q = toCity(f.x, f.y - (rig.mode === 'walk' ? rig.eye : 0), f.z), w = rig.mode === 'look' && rig.span > 95 ? '整座城市' : where(...q, Math.hypot(f.x, f.z - 1)); if (w !== spot) { spot = w; $('#here').textContent = w; } }
  const lens = xray.k > 0.5; ring.classList.toggle('on', lens); if (lens) { const k = innerHeight / renderer.domElement.height, R = xray.R * k * 1; ring.style.cssText = `left:${innerWidth / 2 - R}px;top:${innerHeight - xray.cy * k - R}px;width:${R * 2}px;height:${R * 2}px`; }
  if (!draw) return; if (frame % 3 === 1 || app.fresh) detail.update(camera); const far = rig.span > 34 ? 1 : 0; VIEW.set(camera); land.show(p); rain.show(p); spire.rings.show(p, xray.room, far); spire.towers.show(p, (t) => xray.towers.has(t), xray.room, far); spire.rooms.show(p, (i, f) => xray.bays.has(i) && (f === undefined || xray.floor === null || f === xray.floor)); if (frame % (rig.span > 60 ? 6 : 3) === 0 || app.fresh) renderer.shadowMap.needsUpdate = true; app.fresh = false; post.mix.uniforms.night.value = AIR.night.value; renderer.info.reset(); post.render(scene, camera);
}
const app = { MAT, THREE, scene, camera, renderer, spire, xray, folk, rig, light, crew, detail, post, rain, tick, height, setNight, setXray, setMode, talk, visit, startTour, PLACES, TOURS, LIFTS, liftNear, probe, push: wall, floorAt, toWorld, toCity, YAW, state, fresh: true, ms: 0, still: false, get tour() { return tour; }, get who() { return who; }, get spot() { return spot; }, get level() { return lv; }, set level(v) { lv = v; fixed = true; size(); } }; window.app = app;
app.view = (v) => { if (v.place) return visitNow(v.place); if (v.walk) rig.setMode('walk', { at: v.city ? toWorld(...v.walk) : v.walk, yaw: (v.yaw ?? 0) + (v.city ? YAW : 0) }); else if (v.fly) rig.setMode('fly', { at: v.city ? toWorld(...v.fly) : v.fly, yaw: (v.yaw ?? 0) + (v.city ? YAW : 0), pitch: v.pitch }); else rig.fly({ tall: 1, ...v }, true); }; const visitNow = (name) => { const p = PLACES.find((q) => q.name === name); setXray(!!p.view.xray, true); rig.fly(p.view, true); };
for (let i = 0; i < 40; i++) tick(0.05, false); renderer.compile(scene, camera); let last = performance.now(); const loop = (t) => { requestAnimationFrame(loop); const raw = (t - last) / 1000, dt = clamp(raw, 0, 0.1); last = t; /* 慢的電腦上，第一格的時間會比載入完還早 */ if (app.still) return; pace(raw); tick(calm ? dt * 0.4 : dt); }; requestAnimationFrame(loop); requestAnimationFrame(() => { document.body.classList.add('ready'); window.ready = true; hint(TIP.look, 8); }); void lerp;
