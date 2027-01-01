// 幫遠方的家人捎東西：離開那座城以前，有人追上來塞給你一個小包。帶回長桌以後，東西會一直放在桌上
import * as THREE from 'three';
import { AIR, B, TAU } from './kit.js';
import { SPIRE } from './land.js';
import { DECK, YAW, toCity } from './plan.js';
import { seatAt } from './gather.js';
import { limb } from './grown.js';
import { leafy, LEAF } from './props.js';

// from 是誰託你的，to 是長桌上的誰，seat 是他坐第幾張椅子
export const BRING = {
  ice: { from: '冬伯', to: '雪和', seat: 6, what: '一小罐雪', h: '冬伯追出來了', yes: '好，我拿給她',
    ask: '他把一個小罐子塞進你手裡，蓋子上還有他的手溫。「這個，幫我拿給雪和。她在你們的長桌上。跟她說，湯要放涼了才喝。」',
    way: '小罐子放在你腿上，裡面的雪一點都沒有化',
    give: '雪和把罐子捧在手心，很久沒有說話。「是我們家門口的雪。」她把它放在桌子中間，大家都湊過來看。' },
  tide: { from: '汐月', to: '海生', seat: 2, what: '一顆會發光的貝殼', h: '汐月從水邊跑過來', yes: '好，我拿給他',
    ask: '她的手還是濕的，手心裡有一顆會發光的貝殼。「海生上船的時候忘了帶。幫我拿給他，跟他說，家裡的燈都亮著。」',
    way: '貝殼在你口袋裡一亮一亮，像有人在呼吸',
    give: '海生把貝殼貼在耳朵上，笑了，眼睛紅紅的。「是我們家門口的浪。」他把貝殼傳下去，一桌的人一個一個聽。' },
  sand: { from: '沙耶', to: '沙蘭', seat: 3, what: '三塊剛烤好的麵餅', h: '沙耶抱著一包東西追上來', yes: '好，我拿給她',
    ask: '布一打開，都是剛烤好的香味。「帶給我姊姊。邊邊那塊焦的，她最喜歡，以前都要跟我搶。」',
    way: '布包還是溫的，整個花園都聞得到麵餅的味道',
    give: '沙蘭先找到那塊焦的，掰了一半給你。「我弟弟烤的。跟在家裡一樣。」剩下的，一桌的人剛好一人一小塊。' },
};

export function makeCarry(scene, diary) {
  const G = new THREE.Group(), h = DECK[2].y + 0.92, out = {}; G.position.set(SPIRE.x, SPIRE.y, SPIRE.z); G.rotation.y = YAW; scene.add(G);
  const make = {
    ice(b) { b.use('toon').line(0.5).lathe([[0, 0], [0.24, 0], [0.26, 0.05], [0.24, 0.08]], '#c98f55', 0, 0, 0, { seg: 16 }).line(0).ball(0.2, '#ffffff', 0, 0.12, 0, { seg: 10, scale: [1, 0.55, 1] }).ball(0.12, '#f2fbff', 0.06, 0.2, 0.04, { seg: 8 }); leafy(b.use('green'), 0, 0.24, 0, 0.6, 0.9, 0.16, 0.06, '#7fc05a', 0.3); leafy(b, 0, 0.24, 0, 3.6, 0.9, 0.14, 0.06, '#9ad46a', 0.3); b.use('glow').ball(0.045, '#bfeaff', -0.1, 0.2, 0.08, { seg: 6 }).use('bubble').lathe([[0.23, 0.06], [0.27, 0.22], [0.24, 0.42], [0.16, 0.5]], '#bfe8ff', 0, 0, 0, { seg: 18 }).use('toon').line(0.4).cyl(0.17, 0.17, 0.08, '#d8b07a', 0, 0.5, 0, { seg: 14 }); },
    tide(b) { for (const [rx, y] of [[-0.5, 0.13], [0.16, 0.05]]) b.use('toon').line(0.5).ball(0.27, rx < 0 ? '#ffc4b4' : '#ffe0d0', 0, y, rx < 0 ? -0.1 : 0, { seg: 14, scale: [1, 0.3, 0.86], rx }); b.use('glow').line(0).ball(0.11, '#a8fff0', 0, 0.16, 0.05, { seg: 12 }); for (let i = 0; i < 5; i++) b.ball(0.022, '#d8fff8', Math.sin(i * 1.3) * 0.24, 0.12 + i * 0.05, Math.cos(i * 1.3) * 0.2, { seg: 5 }); },
    sand(b) { b.use('toon').line(0.4).cyl(0.36, 0.38, 0.025, '#e0904a', 0, 0, 0, { seg: 8 }).line(0).cyl(0.3, 0.31, 0.028, '#fff0cf', 0, 0.005, 0, { seg: 8, ry: 0.4 }); for (let i = 0; i < 3; i++) { b.line(0.5).ball(0.24, ['#e8b870', '#dfa85c', '#edc27e'][i], 0.03 * (i - 1), 0.06 + i * 0.07, 0.02 * i, { seg: 14, scale: [1, 0.2, 1] }).line(0); for (let k = 0; k < 5; k++) b.ball(0.035, '#9a5f30', Math.sin(k * 1.25 + i) * 0.14, 0.1 + i * 0.07, Math.cos(k * 1.25 + i) * 0.14, { seg: 5, scale: [1, 0.3, 1] }); } limb(b, [[0.24, 0.03, 0.2], [0.36, 0.08, 0.16], [0.46, 0.06, 0.06]], 0.018, 0.01, '#8a6242', { seg: 4, tube: 4 }); for (let i = 0; i < 4; i++) b.ball(0.05, '#b0572e', 0.28 + i * 0.05, 0.05, 0.22 - i * 0.05, { seg: 6, scale: [1, 0.8, 1.3] }); b.use('green'); leafy(b, 0.4, 0.07, 0.12, 1.2, 0.5, 0.22, 0.05, LEAF[1], 0.4); },
  };
  for (const id in BRING) { const b = B(), a = seatAt(BRING[id].seat) + 0.13, r = 4.45; make[id](b); const g = b.build({ cast: false, receive: true }); g.position.set(Math.sin(a) * r, h, Math.cos(a) * r); g.rotation.y = a + Math.PI + 0.6; g.scale.setScalar(1.15); g.traverse((o) => { o.raycast = () => {}; }); g.visible = !!diary.data.sent[id]; G.add(g); out[id] = g; }
  // 剛收到的時候捧在手上，過一會兒才放到桌上
  let held = null; const HOLD = 7, DOWN = 1.5;
  const update = () => {
    if (!held) return; const { g, o, home, act } = held, t = AIR.time.value - held.t, k = THREE.MathUtils.smoothstep(t, HOLD, HOLD + DOWN), a = o.yaw;
    const [x, y, z] = toCity(o.pos.x + Math.sin(a) * o.h * 0.235, o.pos.y + o.seat * o.s + o.h * 0.235, o.pos.z + Math.cos(a) * o.h * 0.235);
    g.position.set(x, y, z).lerp(home, k); g.position.y += Math.sin(k * Math.PI) * 0.22; g.scale.setScalar(0.72 + 0.43 * k);
    if (t > HOLD + 0.5) o.act = act; if (k >= 1) held = null;
  };
  void TAU; return { G: out, update, set(id, o) {
    out[id].visible = true; if (!o || o.seat === undefined) return; if (held) { held.o.act = held.act; held.g.position.copy(held.home); held.g.scale.setScalar(1.15); }
    held = { g: out[id], o, home: out[id].position.clone(), act: o.act, t: AIR.time.value }; o.act = 'cup'; o.hi = 0; update();
  }, get pending() { return Object.keys(BRING).filter((k) => diary.data.carry[k] && !diary.data.sent[k]); } };
}
