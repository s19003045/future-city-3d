// 一起做的事：種一棵樹、坐下來吃飯、寄光信、搭鯨風船。還有一打開時的那幾句話
import { AIR, PI, clamp } from './kit.js';
import { SPIRE } from './land.js';
import { SISTERS } from './sister.js';
import { DECK, GAP, PIER, TOP, YAW, state, toWorld } from './plan.js';
import { diary } from './memory.js';
import { DOORS, DUSKSPOT } from './town.js';

export const CITY = { at: [0, 65, 0], r: 226, city: 1, az: 0.02, el: 0.07, tall: 1.5, tallEl: 0.17 }; // 一打開看到的樣子
const Y = DECK[2].y, SEAT = { city: 1, at: [0, Y + 1.25, 1.4], r: 6.4, az: 0.05, el: 0.17, tall: 1.2 }, TREES = { at: [-5.4, 0.9, 5.4], r: 9, az: 0.55, el: 0.2 };

const PIERVIEW = { city: 1, at: [Math.sin(PIER.phi) * 66, 61.5, Math.cos(PIER.phi) * 66], r: 40, az: PIER.phi + 0.72, el: 0.2, tall: 1.35 }; // 碼頭

// 光信：三句話，每座城有自己的回答
const ASK = ['我們今天種了一棵樹。', '你們今天晚餐吃什麼？', '你們那邊的天空，現在是什麼樣子？'];
const REPLY = {
  ice: ['我們替它在雪裡留了一格。它的種子，寄一顆來吧。', '熱的南瓜湯。窗外零下二十度，屋裡大家的臉都紅紅的。', '極光剛剛出來，是綠色的。我們全城的人都站在外面看。'],
  tide: ['太好了！我們今天也種了三排紅樹林，小魚已經住進去了。', '海帶飯糰。退潮的時候，全城的人一起去撿的。', '剛下過雨，海面上有兩道彩虹，一道是你們那邊的。'],
  sand: ['替我們摸摸它的葉子。我們這裡，一棵樹有一百個人輪流澆水。', '石頭烤的麵餅，沾一點蜂蜜。多烤了幾塊，下次船來帶給你們。', '沙是金色的，天是紫色的。晚上星星很近，好像伸手就拿得到。'],
};
const TABLE = [
  ['喝一口湯', '春婆婆', '春婆婆幫你舀了一碗。「小心燙。水是屋頂下來的，菜是樓下剪的，火是地底借的。」'],
  ['幫隔壁夾菜', '海生', '海生把碗遞過來，眼睛都亮了。「在潮城，會幫你夾菜的人，就是家人。」'],
  ['說說今天的事', '阿川', '一桌的人都放下筷子聽你說。河的代言人阿川點點頭：「這個，我也去告訴河。」'],
];

// 搭船去：路上看到的、靠岸時來接的人說的
const WAY = {
  ice: ['底下那條白線是雪線。每年春天，它都往山下多走一點', '前面發光的是種子庫。全世界睡著的種子，都在那裡面'],
  tide: ['出海口到了。河的代言人說，水從我們這裡走到這裡要兩天', '海面上那幾艘小船是去收海帶的。我們飛高一點，把風留給他們'],
  sand: ['草只長到這裡。砂光城的人，每年把它往外帶一百步', '一圈一圈的綠色，一圈是一年'],
};
const ARRIVE = {
  ice: ['門口的人舉著燈，南瓜湯還是熱的。「先進來，手給我，暖一下。」', '玻璃罩裡是今年要醒來的種子，晚上會有人輪流說故事給它們聽'],
  tide: ['一群孩子從貝殼屋跑出來。「你們的船來了！今天的海帶是我撿的！」', '這棵珊瑚樹是全城一起養大的，樹冠底下住了三百家人'],
  sand: ['有人遞來一塊剛烤好的麵餅。「先吃。吃完帶你去看今年長出來的草。」', '玻璃是沙子燒的。裡面種菜，晚上關上，濕氣一滴都不浪費'],
};

export function makeDeeds({ $, show, rig, sisters, voyage, vine, gather, folk, hint, swift, calm, snd, setMode, setXray, setHour, talk, reel, town }) {
  const card = $('#card'), picks = $('#picks'), form = $('#naming'), name = $('#treename'); let on = null, invite = null, serial = 0;
  const open = (title, text, L, close = '先不要', grid = '') => { serial++; picks.dataset.grid = grid || (L.length === 3 && L.every(([t]) => t.length < 6) ? 'three' : ''); $('#card h2').textContent = title; $('#card p').textContent = text; $('#card p').hidden = !text; show(form, false); picks.replaceChildren(...L.map(([t, f, soft]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (soft) b.className = 'soft'; b.onclick = f; return b; })); $('#leave').textContent = close; show(card, true); card.scrollTop = 0; document.body.classList.add('busy'); };
  const shut = () => { if (card.hidden) return; show(card, false); document.body.classList.remove('busy'); on = null; }; $('#leave').onclick = () => { const f = on; shut(); f?.(); };
  const look = (v) => { if (rig.mode !== 'look') setMode('look'); rig.fly(v, calm); };

  // ---- 種樹 ----
  const plant = () => { if (gather.full) { look(TREES); return open('這片坡地種滿了', '八棵樹都是你種的。明天再來，它們會再長高一點。', [], '好'); } look(TREES); open('和小禾種一棵樹', '替它取個名字。它會留在這片坡地上，下次來會長高一點。', []); show(form, true); name.value = ''; if (!matchMedia('(pointer: coarse)').matches) setTimeout(() => name.focus({ preventScroll: true }), 50); };
  form.onsubmit = (e) => { e.preventDefault(); const n = [...name.value.replace(/\s+/g, ' ').trim()].slice(0, 8).join(''); if (!n) { $('#card p').textContent = '先給它一個名字，它才知道你在叫它。'; $('#card p').classList.add('nudge'); setTimeout(() => $('#card p').classList.remove('nudge'), 900); snd('no'); name.focus(); return; } name.blur(); const t = gather.plant(n); snd('plant'); diary.did('tree', `種了「${n}」`); rig.fly({ at: [t.pos.x, t.pos.y + 0.7, t.pos.z], r: 5, az: 0.75, el: 0.3, tall: 1.2 }, calm); show(form, false); open(`「${n}」種好了`, t.kept ? '小禾幫你把土拍實了。五百年後，它會比現在這座城還高。' : '小禾幫你把土拍實了。這個瀏覽器不能記東西，關掉後這棵樹不會留著。', [['去長桌坐坐，跟大家說', eat], ['從這裡看看城市', () => { shut(); look(CITY); }]], '再看一下'); };

  // ---- 自己種的樹：點它一下 ----
  const mine = (e) => { look({ at: [e.pos.x, e.pos.y + 0.7, e.pos.z], r: 4.6, az: 0.75, el: 0.24, tall: 1.2 }); const d = gather.days(e), wet = gather.thirsty(e); open(`「${e.o.n}」`, `${d ? `種下 ${d} 天了，` : '今天才種下的，'}現在 ${gather.tall(e)} 公分。${wet ? '土有一點乾。' : '土是濕的，葉子很有精神。'}`, wet ? [['幫它澆水', () => { gather.water(e); snd('soup'); diary.did('water', `幫「${e.o.n}」澆了水`); open(`「${e.o.n}」喝飽了`, `長到 ${gather.tall(e)} 公分了。你不在的時候，小禾會幫你照顧它。`, [], '好'); }]] : [], '再看一下'); };

  // ---- 一起吃飯 ----
  const eat = () => { const go = () => { if (rig.mode !== 'look') rig.setMode('look'); rig.fly(SEAT, true); }; swift(go, true); snd('table'); diary.did('eat', '和大家吃了一頓飯'); const list = TABLE.map(([t, who, r], i) => [t, () => { $('#card h2').textContent = t; $('#card p').textContent = r; $('#card p').hidden = false; { const o = folk.cheer(who); if (o) { diary.meet(o); /* 坐在原位，轉頭看說話的人 */ const s = toWorld(0, Y + 1.75, 4.2), a = s[0] - o.pos.x, b = s[2] - o.pos.z; rig.fly({ at: [o.pos.x, o.pos.y + 0.95, o.pos.z], r: Math.hypot(a, b) > 4.6 ? 2.8 : Math.max(Math.hypot(a, b), 2.7), az: Math.atan2(a, b), el: 0.2, tall: 1.15 }); } } snd(['soup', 'bowl', 'warm'][i]); }]); open('坐下來一起吃', '黃色的椅子一直空著，是留給今天來的人的。', list, '吃飽了，謝謝'); on = () => { hint('他們會幫你留著那張椅子', 5); look({ city: 1, at: [0, Y + 2.4, 0], r: 24, az: 0.1, el: 0.36 }); api.invite('寄一封光信給遠方的人', () => letter(), 90, true); }; };

  // ---- 阿嬤的鍋子、阿凱的位子 ----
  const beside = (name, r, az = 0.5, el = 0.16) => { const o = folk.list.find((o) => o.name === name); if (rig.mode !== 'look') setMode('look'); setXray(true); rig.fly({ at: [o.pos.x, o.pos.y + 1.1, o.pos.z], r, az: o.base + az, el, tall: 1.2 }, calm); folk.greet(o, AIR.time.value); folk.say = null; return o; };
  const taste = () => { beside('阿嬤', 6.4, 1.75); snd('soup'); open('幫阿嬤試鹹淡', '她舀了一小匙，先吹兩下，才遞過來。', [['淡了一點', () => said(0)], ['剛剛好', () => said(1)], ['太鹹了！', () => said(2)]], '等一下再試'); const said = (i) => { diary.taste(i); diary.did('taste', '幫阿嬤試了鹹淡'); snd(i === 2 ? 'warm' : 'bowl'); open(['阿嬤加了一撮鹽', '阿嬤笑得眼睛都不見了', '阿嬤愣了一下，大笑'][i], ['「還好有問你。我舌頭老了，鹹淡要靠大家。」', '「這鍋就算你煮的。等一下端出去，我要跟大家說是你。」', '「哎呀，加水加水！小宇，去叫隔壁的人來，今天湯變多了！」'][i], [['跟她把湯端到長桌', eat]], '謝謝阿嬤'); }; };
  const sit = () => { beside('阿凱', 5.8, -0.6, 0.2); snd('table'); diary.did('sit', '在五樓的窗邊坐了一會兒'); const L = [['看窗外', '小晴把椅子挪開一點，讓你看得到。「那條河，以前是黑的。我阿公說的，我不太相信。」'], ['問他們今天做了什麼', '阿凱說他洗了三百個碗。小晴說她教一個孩子認了兩朵雲。兩個人都覺得自己賺到了。'], ['說說你從哪裡來', '他們問了好多問題：那裡的人，晚上都跟誰吃飯？']].map(([t, r]) => [t, () => { $('#card h2').textContent = t; $('#card p').textContent = r; $('#card p').hidden = false; snd('warm'); const o = folk.list.find((o) => o.name === (t === '看窗外' ? '小晴' : '阿凱')); folk.greet(o, AIR.time.value); folk.say = null; }]); open('阿凱把椅子拉開', '「坐啊。這張桌子四個人剛好，今天少一個。」', L, '謝謝，我再走走'); };

  // ---- 寄光信 ----
  const letter = (id) => { if (!id) return open('寄一封光信', '光從塔頂送出去，那座城收到了會亮一下，再把話送回來。', SISTERS.map((s) => [`給${s.name}`, () => letter(s.id)])); const s = SISTERS.find((q) => q.id === id); open(`寫給${s.name}`, s.line, ASK.map((t, i) => [t, () => send(s, i)])); };
  const id = (s) => s.id; const send = (s, i) => { const [x, , z] = s.at, az = Math.atan2(SPIRE.x - x, SPIRE.z - z); look({ at: [SPIRE.x + (x - SPIRE.x) * 0.1, 76, SPIRE.z + (z - SPIRE.z) * 0.1], r: 205, az: az + 0.16, el: 0.1, tall: 1.3 }); open('光信出發了', `「${ASK[i]}」`, [], '不等了'); snd('send'); diary.did(`letter${id(s)}`, `寄了一封光信到${s.name}`); on = () => (sisters.letter = null); const mine = serial, here = () => mine === serial && !card.hidden; sisters.send(s.id, (what) => { if (what === 'hit') { snd('far', s.id); if (here()) $('#card h2').textContent = `${s.name}收到了`; } else { snd('back', s.id); if (!here()) return hint(`${s.name}：${REPLY[s.id][i]}`, 9); open(`${s.name}的回信`, REPLY[s.id][i], [['再寫一封', () => letter()], [`搭船去${s.name}`, () => sail(SISTERS.indexOf(s) + 1)]], '收下'); } }); };
  const far = (s) => ({ at: [s.at[0], s.at[1] + s.tip * 0.42, s.at[2]], tall: 1.35, ...s.view });

  // ---- 鯨風船：在碼頭上船，繞城一圈，或搭去另一座城 ----
  const V3 = rig.pos.clone(), V3B = rig.pos.clone(), harbor = () => { look(PIERVIEW); open('搭鯨風船', '每一分鐘都有一班靠岸。船上有花園，會慢慢游過去。', [['繞城一圈', () => sail(0)], ...SISTERS.map((s, i) => [`去${s.name}`, () => sail(i + 1)]), ['坐露珠車下山', slide, true]], '先不要', 'ship'); };
  let trip = null; const aboard = (i) => () => ({ at: voyage.on(i, 0, voyage.deck + 2.5, 5, AIR.time.value, V3), yaw: voyage.yaws[i] });
  const sail = (i) => { shut(); swift(() => { voyage.depart(i, 7); voyage.ridden = i; voyage.update(AIR.time.value, 0); trip = { i, n: 0, from: voyage.now[i].n }; rig.board(aboard(i), { r: i ? 24 : 30, az: PI + 0.8, el: 0.24 }); hint(i ? `往${SISTERS[i - 1].name}，順風。碼頭上的人在跟你揮手` : '船順著風繞城一圈。拖曳看四周，拉近可以看背上的花園', 7); }, true); snd('board'); if (!i) diary.did('ring', '搭船繞了城一圈'); };
  const slide = () => { shut(); swift(() => { const id = vine.board(AIR.time.value); vine.update(AIR.time.value); trip = { car: id, n: 0 }; rig.board(() => ({ at: V3.copy(vine.pos[id]).setY(vine.pos[id].y + 0.7), yaw: vine.yaw[id] }), { r: 13, az: PI - 0.55, el: 0.3 }); hint('從城環的窗邊出發，沿著藤一路滑進山裡', 7); }, true); snd('slip'); diary.did('slide', '坐露珠車滑進山裡'); };
  const ashore = (i) => swift(() => { const s = SISTERS[i - 1], D = voyage.docks[i], [x, y, z, r] = s.shore; trip = null; voyage.ridden = -1; rig.leave(); rig.fly({ at: D.to(x, y, z, V3).toArray(), r, az: D.ry + 0.75, el: 0.34, tall: 1.3 }, true); hint(ARRIVE[s.id][1], 8); }, true);
  const land = () => { const q = trip && trip.i ? voyage.now[trip.i] : null; if (q && q.k === 1 && q.stop === 1) return ashore(trip.i); shut(); swift(() => { trip = null; voyage.ridden = -1; rig.leave(); rig.fly(CITY, true); }, true); };
  // 搭船的路上：看得到什麼、到了誰來接
  const tick = () => { if (!trip) return; if (!rig.aboard) { trip = null; voyage.ridden = -1; return; }
    if (trip.car !== undefined) { if (vine.far > 0.42 && !trip.n) { trip.n = 1; hint('藤自己長氣根撐住，底下的路留給鹿走', 6); } if (vine.far > 0.955) { trip = null; land(); } return; }
    const q = voyage.now[trip.i], l = voyage.lines[trip.i], s = SISTERS[trip.i - 1]; if (s && q.k === 0 && q.stop < 0) { const f = q.s / l.stops[1]; if (f > (trip.n ? 0.74 : 0.36) && trip.n < 2) hint(WAY[s.id][trip.n++], 8); if (f > 0.9 && !trip.turn) { trip.turn = true; rig.face(V3B.set(s.at[0], s.at[1] + 40, s.at[2])); } }
    if (s && q.k === 1 && q.stop === 1 && q.u > 0.8 && !trip.here) { trip.here = true; snd('far', s.id); diary.did(`sail${s.id}`, `去了${s.name}`); open(`到${s.name}了`, ARRIVE[s.id][0], [['下船走走', () => { shut(); ashore(trip.i); }]], '繼續坐，搭回家'); }
    if (q.n > trip.from && q.k === 0 && q.stop === 0 && q.u > 0.8 && !trip.home) { trip.home = true; snd('back', 'ice'); open('回到家了', '碼頭上有人在等船，也有人在等你。', [['下船', () => { shut(); swift(() => { trip = null; voyage.ridden = -1; rig.leave(); rig.fly(PIERVIEW, true); api.invite('一起看花合起來', dusk, 240, true); }, true); }]], '再坐一圈'); trip.from = q.n; trip.here = trip.home = false; trip.n = 0; } };

  // ---- 黃昏：大家提著燈走上來，一起看花瓣合起來 ----
  const F = (phi, r, y) => [Math.sin(phi) * r, y, Math.cos(phi) * r], HIGH = TOP.y + TOP.h;
  const S = DUSKSPOT;
  const stroll = () => { shut(); swift(() => rig.setMode('walk', { at: toWorld(...F(S, TOP.R + 4.1, HIGH)), yaw: S + YAW - 0.25 }), true); };
  const dusk = () => { shut(); setXray(false); swift(() => { if (rig.mode !== 'look') rig.setMode('look'); rig.leave(); snd('hold', 8); setHour('dusk', true); town.t = 5; const D = DOORS[1]; rig.fly({ city: 1, at: F(D + 0.08, TOP.R - 0.2, HIGH + 1.9), r: 13, az: D + 1.2, el: 0.12, tall: 1.25 }, true); diary.did('dusk', '和大家一起看了花合起來');
    reel([[0.6, '天快黑了。大家提著燈，慢慢走上來。'], [5.5, '長桌那邊，米可拿起笛子。', () => snd('vesper', state.joined)], [9.5, '', () => { setHour('night', false, 15); rig.fly({ city: 1, at: F(S, TOP.R - 4, HIGH + 4.6), r: 19, az: S, el: -0.1, tall: 1.15 }, calm, 5); snd('fold'); }], [12, '聽。花瓣合起來的聲音，像有人輕輕闔上一本書。'], [17.5, '大家把燈舉高，讓遠方的人看見。', () => { town.up = 1; snd('night'); }], [22, state.joined ? '環接好了。這一次，他把最後一個音吹完了。' : '最後一個音還沒落下來。他說，等環接好那天。', () => rig.fly({ ...CITY, el: 0.12 }, calm, 6)], [28, '晚安。明天早上六點，它會再打開。']], 32, () => { town.up = 0; diary.data.lamp = 1; open('花合起來了', '小河把手上的燈遞給你。「這盞給你，晚上走路比較亮。」', [['提著燈，在環上走走', stroll], ['今天認識了誰', pages]], '再看一下'); }); }, true); };

  // ---- 今天認識了誰 ----
  const pages = () => { const L = diary.today.met.slice(-6).reverse(); open(L.length ? '今天認識的人' : '今天認識了誰', diary.text(), L.map((o) => [o.name, () => { shut(); if (o.crew) { look({ at: [o.pos.x, o.pos.y + 0.8, o.pos.z], r: 6, az: 0.4, el: 0.12 }); talk(o); return; } beside(o.name, 6); talk(o); }]), '收起來', 'three'); };

  const api = { LIST: [['種一棵樹', plant], ['坐下來一起吃', eat], ['寄一封光信', () => letter()], ['搭鯨風船', harbor], ['一起看花合起來', dusk], ['今天認識了誰', pages]], plant, mine, taste, sit, dusk, stroll, pages, eat, letter, ride: harbor, sail, slide, land, tick, get trip() { return trip; }, far, shut, get open() { return !card.hidden; }, TREES,
    invite(text, run, sec, any = false) { invite = { text, any, run: () => { invite = null; run(); }, until: performance.now() + sec * 1000 }; },
    get offer() { if (invite && performance.now() > invite.until) invite = null; return invite; }, drop() { invite = null; } }; return api;
}
void clamp; void YAW;
