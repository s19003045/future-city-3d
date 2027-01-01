// 認識的人：一本小冊。說過話的人有畫像，還沒遇到的是一個淡淡的輪廓
import * as THREE from 'three';
import { AIR } from './kit.js';
import { makeFolk } from './folk.js';
import { makePerson, ACT } from './crew.js';
import { BAYS, FLOOR, FNAME } from './plan.js';

const SIZE = 144;
// 一章一章：[標題, 誰在裡面]。路上遇到的人太多，只放已經認識的
const CHAPTERS = [
  ['中央的長桌', (o) => o.table !== undefined], ['種樹苗的岩台', (o) => o.crew], ['鯨風船上', (o) => o.ship !== undefined], ['冰藏城', (o) => o.afar === 'ice'], ['潮城', (o) => o.afar === 'tide'], ['砂光城', (o) => o.afar === 'sand'],
  ['林間小站、走路的山', (o) => o.afar === 'grove' || o.hill], ['城環裡的五層樓', (o) => o.bay !== undefined && !o.hall], ['塔樓和高處', (o) => !o.way], ['在路上遇到的人', (o) => !!o.way, true],
];
const where = (o) => { if (o.bay === undefined) return o.role; const f = FLOOR.findIndex((y) => Math.abs(y - o.at[1]) < 1.6); return `${5 - f} 樓 ${BAYS[o.bay]?.[0] === 'core' ? '樓梯間' : FNAME[f] ?? ''}`; };

export function makeBook({ $, show, renderer, diary, people, meet }) {
  const el = $('#book'), body = $('#chapters'), art = new Map(), queue = []; let busy = false;
  // 畫像：用同一個 3D 小人，另外拍一張大頭照，拍過就留著
  let stage = null; const setup = () => { const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(11, 1, 0.5, 30), sun = new THREE.DirectionalLight('#fff2dc', 2.5), rt = new THREE.WebGLRenderTarget(SIZE, SIZE, { samples: 4 }); sun.position.set(2, 3, 4); scene.add(sun, new THREE.HemisphereLight('#dcefff', '#c8b898', 1.9)); stage = { scene, cam, rt, px: new Uint8Array(SIZE * SIZE * 4), head: new THREE.Vector3() }; };
  const LUT = Uint8Array.from({ length: 256 }, (_, i) => { const v = Math.min(1, (i / 255) * 1.12); return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); });
  const shoot = (o) => {
    if (!stage) setup(); const { scene, cam, rt, px, head } = stage, f = o.crew ? makePerson(o.look) : makeFolk(`book-${o.look}`, o.look); f.root.scale.setScalar(1.7); f.root.rotation.y = 0.32; scene.add(f.root); ACT.idle(f, 0.6, {}); f.look?.(0, -0.16); f.face.happy = 0.6; f.blink = 1; f.settle(1, 0, 0.6); f.root.updateMatrixWorld(true); f.bones.head.getWorldPosition(head); cam.position.set(head.x, head.y + 0.34, head.z + 7.2); cam.lookAt(head.x, head.y + 0.16, head.z); scene.background = new THREE.Color(o.afar === 'ice' ? '#bcd8ee' : o.afar === 'tide' ? '#a8dcd4' : o.afar === 'sand' ? '#f0d09a' : o.afar || o.hill || o.crew ? '#c2dc9c' : '#f3dfb8');
    const keep = { rt: renderer.getRenderTarget(), night: AIR.night.value, auto: renderer.shadowMap.autoUpdate, clear: renderer.autoClear }; AIR.night.value = 0; renderer.shadowMap.autoUpdate = false; renderer.autoClear = true;
    renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, SIZE, SIZE, px); renderer.setRenderTarget(keep.rt); AIR.night.value = keep.night; renderer.shadowMap.autoUpdate = keep.auto; renderer.autoClear = keep.clear; scene.remove(f.root); f.mesh.skeleton?.dispose();
    const c = document.createElement('canvas'), g = c.getContext('2d'), im = g.createImageData(SIZE, SIZE); c.width = c.height = SIZE; for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const a = ((SIZE - 1 - y) * SIZE + x) * 4, d = (y * SIZE + x) * 4; for (let k = 0; k < 3; k++) im.data[d + k] = LUT[px[a + k]]; im.data[d + 3] = 255; } g.putImageData(im, 0, 0); return c.toDataURL();
  };
  const key = (o) => `${o.look}|${o.afar ?? (o.hill || o.crew ? 'wood' : '')}`;
  const work = () => { if (busy || !queue.length) return; busy = true; requestAnimationFrame(() => { busy = false; const [o, img] = queue.shift() ?? []; if (!o || el.hidden) { queue.length = 0; return; } const k = key(o); if (!art.has(k)) art.set(k, shoot(o)); img.src = art.get(k); work(); }); };

  const slot = (o, today) => { const on = diary.data.met[o.name] > 0, b = document.createElement('button'), n = document.createElement('span'); b.type = 'button'; b.className = on ? 'slot' : 'slot no'; n.textContent = on ? o.name : where(o); if (on) { const i = document.createElement('img'); i.alt = ''; i.width = i.height = 64; b.append(i); queue.push([o, i]); if (today) { b.classList.add('new'); b.setAttribute('aria-label', `${o.name}，今天說過話`); } } else { b.append(document.createElement('i')); b.setAttribute('aria-label', `還沒認識：${where(o)}`); } b.append(n); b.onclick = () => { const r = meet(o, on); if (!r) return; /* 還去不了：在這一格下面說一句，附上怎麼去 */ body.querySelector('.note')?.remove(); const p = document.createElement('div'), t = document.createElement('span'), g = document.createElement('button'); p.className = 'note'; p.setAttribute('role', 'status'); t.textContent = r.text; g.type = 'button'; g.textContent = r.label; g.onclick = r.run; p.append(t, g); let end = b; while (end.nextElementSibling && end.nextElementSibling.offsetTop === b.offsetTop) end = end.nextElementSibling; end.after(p); p.scrollIntoView({ block: 'nearest' }); }; return b; };
  return { get open() { return !el.hidden; },
    shut() { if (el.hidden) return; show(el, false); queue.length = 0; document.body.classList.remove('busy', 'reading'); },
    show() {
      const all = people(), used = new Set(), L = diary.today.met; $('#booksay').textContent = diary.text(); queue.length = 0; let have = 0, sum = 0;
      body.replaceChildren(...CHAPTERS.flatMap(([title, mine, only]) => { const S = all.filter((o) => !used.has(o) && mine(o)); S.forEach((o) => used.add(o)); const met = S.filter((o) => diary.data.met[o.name] > 0), see = only ? met : S; if (!only) { have += met.length; sum += S.length; } if (!see.length) return []; const h = document.createElement('h3'), d = document.createElement('div'); h.textContent = title; const c = document.createElement('small'); c.textContent = only ? `${met.length} 位` : met.length === S.length ? '都認識了' : `${met.length} / ${S.length}`; h.append(c); d.className = 'slots'; d.append(...see.map((o) => slot(o, L.includes(o)))); return [h, d]; }));
      void have; void sum; show(el, true); document.body.classList.add('busy', 'reading'); el.scrollTop = 0; $('#unread').focus({ preventScroll: true }); work();
    } };
}
