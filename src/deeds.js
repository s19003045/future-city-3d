// 一起做的事：種一棵樹、坐下來吃飯、寄光信、搭鯨風船。還有一打開時的那幾句話
import { makeHost } from './host.js';
import { AIR, PI, clamp } from './kit.js';
import { SPIRE } from './land.js';
import { SISTERS } from './sister.js';
import { AFAR, fromAfar, DECK, FLOOR, GAP, PIER, RT, TOP, YAW, state, toBay, toCity, toWorld, floorAt } from './plan.js';
import { diary } from './memory.js';
import { DOORS, DUSKSPOT } from './town.js';
import { GIFT } from './afar.js';
import { MOSS } from './grove.js';
import { BRING } from './carry.js';
import { makeBook } from './book.js';
import { seatAt } from './gather.js';

const DROP = { at: [-47.6, FLOOR[4], 19.7], yaw: 2.75 }; // 露珠車站的月臺，面向剛下的那輛車和窗外
export const CITY = { at: [0, 65, 0], r: 226, city: 1, az: 0.02, el: 0.07, tall: 1.5, tallEl: 0.17 }; // 一打開看到的樣子
const Y = DECK[2].y, SEAT = { city: 1, at: [0, Y + 1.25, 1.4], r: 6.4, az: 0.05, el: 0.17, tall: 1.2 }, TREES = { at: [-5.4, 0.9, 5.4], r: 9, az: 0.55, el: 0.2 };

// 三座城的固定時刻，從哪裡看最好：往上多少、多遠、轉多少、多高；日記裡怎麼寫；卡片上的字
const SHOW = {
  ice: [-34, 285, 0.35, 0.0, '冰花', '廣場上的人都停下來，把手舉高。冬伯說，每一片花瓣，是一顆還在睡的種子。'],
  tide: [-70, 300, 0.5, 0.03, '海跳起來', '孩子們早就站在水邊等。汐月說，海隔一陣子就跳起來一次，是在數我們有沒有都到齊。'],
  sand: [-40, 265, 0.3, 0.04, '沙吹成的樹', '沙耶說，風記得這裡以前有一棵樹，一有空就把它畫一次。等我們種的那棵長大，風就不用畫了。'],
};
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
// 回程：剛剛留下的東西，有人幫你看著
const WAVE = { ice: '你叫醒的那顆種子，冬伯會幫你看著', tide: '你放的那株珊瑚，汐月每次退潮都會去看它', sand: '拉哈婆婆還站在你那塊草地旁邊，一直揮手' };
const ARRIVE = {
  ice: ['門口的人舉著燈，南瓜湯還是熱的。「先進來，手給我，暖一下。」', '玻璃罩裡是今年要醒來的種子，晚上會有人輪流說故事給它們聽'],
  tide: ['一群孩子從貝殼屋跑出來。「你們的船來了！今天的海帶是我撿的！」', '這棵珊瑚樹是全城一起養大的，樹冠底下住了三百家人'],
  sand: ['有人遞來一塊剛烤好的麵餅。「先吃。吃完帶你去看今年長出來的草。」', '玻璃是沙子燒的。裡面種菜，晚上關上，濕氣一滴都不浪費'],
};

// 在每座城留下一點什麼：[問題, 說明, 鏡頭, 三個選擇 [名字, 長好以後]]
const LEAVE = {
  ice: { h: '叫醒一顆種子', p: '冬伯拉開抽屜。三顆種子躺在棉花上，都睡了很久很久。你想叫醒哪一顆？', did: '在冰藏城叫醒了一顆種子', cam: [-5.3, 7.8, -0.22, 0.12], L: [
    ['雪絨花', '四朵一起開了。冬伯說：「它睡著的那年，山上的雪正一年一年變少。現在它醒來，雪回來了。」'], ['藍罌粟', '「這種藍色，兩百年沒有人看過了。」整條街的人都放下手上的事，走過來看。'], ['山櫻桃', '「明年結的第一顆，要留給你。」霜霜已經在樹下站好，嘴巴張得大大的。']] },
  tide: { h: '把一株珊瑚放進育苗池', p: '汐月捧著水盆走過來，裡面有三株小小的珊瑚。「挑一株。放進去的時候，手要慢。」', did: '在潮城放了一株珊瑚', cam: [7, 11.5, 0.4, 0.4], L: [
    ['紅色的鹿角珊瑚', '它輕輕張開了觸手。汐月說：「一年長十公分。等它跟你一樣高，你要回來看喔。」'], ['紫色的海扇', '海扇順著水慢慢搖。小貝說：「它在跟你揮手。真的，我看得懂。」'], ['綠色的腦珊瑚', '看起來沒有動，其實一直在長。汐月說：「它可以活九百歲。我孫子的孫子，會跟它說起你。」']] },
  sand: { h: '把草地往外推一步', p: '拉哈婆婆蹲下來撥開沙子，底下已經有一點濕。「這一塊留給你。要帶什麼過去？」', did: '幫砂光城把草地往外推了一步', cam: [-2.2, 17, 2.5, 0.3], L: [
    ['一把草籽', '風一吹，整片都彎下腰。婆婆說：「草最勇敢。它先去，別人才敢跟著去。」'], ['五棵沙棗樹', '五棵小樹站成一圈。沙耶說：「三年後這裡就有樹蔭。我搬一張桌子過來。」'], ['一袋野花', '顏色一下子跑了出來。婆婆看了很久。「我六歲那年，這裡連影子都沒有。」']] },
};

// 從走路的山上撒一把種子：[名字, 撒下去以後]
const SOW = [['會開花的', '一陣粉紅色的風吹過去。苗苗說：「明年我們走回這裡，就知道它們住在哪裡了。」'], ['會結果的', '阿岳看著種子落進樹影裡。「果子是給鳥吃的。鳥會再帶到更遠的地方去。」'], ['會長得很高的', '雲姨點點頭。「這種要一百年才長得高。你今天，替一百年後的人種了一片樹蔭。」']];

export function makeDeeds({ hill, carry, renderer, crew, gifts, $, show, rig, sisters, voyage, vine, gather, folk, hint, swift, calm, snd, setMode, setXray, setHour, talk, reel, town, mate, idle, clear }) {
  const card = $('#card'), picks = $('#picks'), form = $('#naming'), name = $('#treename'); let on = null, invite = null, serial = 0, seeOff = null; /* 追上來的人，說完要回原位 */
  const open = (title, text, L, close = '先不要', grid = '') => { serial++; picks.dataset.grid = grid || (L.length === 3 && L.every(([t]) => t.length < 6) ? 'three' : ''); $('#card h2').textContent = title; $('#card p').textContent = text; $('#card p').hidden = !text; show(form, false); picks.replaceChildren(...L.map(([t, f, soft]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (soft) b.className = 'soft'; b.onclick = f; return b; })); $('#leave').textContent = close; show(card, true); card.scrollTop = 0; document.body.classList.add('busy'); };
  const shut = () => { book.shut(); if (card.hidden) return; show(card, false); document.body.classList.remove('busy'); on = null; if (seeOff) { setTimeout(seeOff, 260); seeOff = null; } }; $('#leave').onclick = () => { const f = on; shut(); f?.(); };
  const look = (v) => { if (rig.mode !== 'look') setMode('look'); rig.fly(v, calm); };

  const host = makeHost({ rig, folk, run: (k) => api[k]() });

  // ---- 種樹 ----
  const plant = () => { if (gather.full) { look(TREES); return open('這片坡地種滿了', '八棵樹都是你種的。明天再來，它們會再長高一點。', [], '好'); } look(TREES); mate.go(gather.next); open('和小禾種一棵樹', '替它取個名字。它會留在這片坡地上，下次來會長高一點。', []); show(form, true); name.value = ''; if (!matchMedia('(pointer: coarse)').matches) setTimeout(() => name.focus({ preventScroll: true }), 50); };
  form.onsubmit = (e) => { e.preventDefault(); const n = [...name.value.replace(/\s+/g, ' ').trim()].slice(0, 8).join(''); if (!n) { $('#card p').textContent = '先給它一個名字，它才知道你在叫它。'; $('#card p').classList.add('nudge'); setTimeout(() => $('#card p').classList.remove('nudge'), 900); snd('no'); name.focus(); return; } name.blur(); const t = gather.plant(n); snd('plant'); diary.did('tree', `種了「${n}」`); rig.fly({ at: [t.pos.x, t.pos.y + 0.7, t.pos.z], r: 5, az: 0.75, el: 0.3, tall: 1.2 }, calm); show(form, false); open(`「${n}」種好了`, t.kept ? '小禾幫你把土拍實了。五百年後，它會比現在這座城還高。' : '小禾幫你把土拍實了。這個瀏覽器不能記東西，關掉後這棵樹不會留著。', [['去長桌坐坐，跟大家說', eat], ['從這裡看看城市', () => { shut(); look(CITY); }]], '再看一下'); };

  // ---- 自己種的樹：點它一下 ----
  const mine = (e) => { look({ at: [e.pos.x, e.pos.y + 0.7, e.pos.z], r: 4.6, az: 0.75, el: 0.24, tall: 1.2 }); const d = gather.days(e), wet = gather.thirsty(e); open(`「${e.o.n}」`, `${d ? `種下 ${d} 天了，` : '今天才種下的，'}現在 ${gather.tall(e)} 公分。${wet ? '土有一點乾。' : '土是濕的，葉子很有精神。'}`, wet ? [['幫它澆水', () => { gather.water(e); snd('soup'); diary.did('water', `幫「${e.o.n}」澆了水`); open(`「${e.o.n}」喝飽了`, `長到 ${gather.tall(e)} 公分了。你不在的時候，小禾會幫你照顧它。`, [], '好'); }]] : [], '再看一下'); };

  // ---- 一起吃飯 ----
  const eat = () => { const go = () => { if (rig.mode !== 'look') rig.setMode('look'); rig.fly(SEAT, true); }; swift(go, true); snd('table'); diary.did('eat', '和大家吃了一頓飯'); const list = TABLE.map(([t, who, r], i) => [t, () => { $('#card h2').textContent = t; $('#card p').textContent = r; $('#card p').hidden = false; { const o = folk.cheer(who); if (o) { diary.meet(o); facing(o); /* 坐在原位，轉頭看說話的人 */ } } snd(['soup', 'bowl', 'warm'][i]); }]); open('坐下來一起吃', '黃色的椅子一直空著，是留給今天來的人的。', list, '吃飽了，謝謝'); on = () => { hint('他們會幫你留著那張椅子', 5); look({ city: 1, at: [0, Y + 2.4, 0], r: 24, az: 0.1, el: 0.36 }); api.invite('寄一封光信給遠方的人', () => letter(), 90, true); }; };

  // ---- 阿嬤的鍋子、阿凱的位子 ----
  // 長桌上的人：從你那張椅子的方向看過去，不會被柱子擋住
  const facing = (o) => { const s = toWorld(0, Y + 1.75, 4.2), a = s[0] - o.pos.x, b = s[2] - o.pos.z, L = Math.hypot(a, b); rig.fly({ at: [o.pos.x, o.pos.y + (innerWidth < innerHeight ? 1.45 : 0.95), o.pos.z], r: L > 4.6 ? 2.8 : Math.max(L, 2.7), az: Math.atan2(a, b), el: 0.2, tall: 1.15 }, calm); };
  // 去找長桌上的人：站在桌子中間往外看，才不會看到柱子背面
  const outward = (o) => { const [x, , z] = toCity(o.pos.x, o.pos.y, o.pos.z), a = Math.atan2(x, z), tall = innerWidth < innerHeight; rig.fly({ at: toWorld(Math.sin(a) * 5.3, Y + (tall ? 1.5 : 1.25), Math.cos(a) * 5.3), r: 3.3, az: a + PI + YAW + 0.85, el: 0.3, tall: 1.15 }, calm); };
  // 去找屋子裡的人：他常常面對牆做事，鏡頭要挑房間裡空的那一側，不能站進牆裡
  const SIDES = [0.5, -0.5, 0.95, -0.95, 1.4, -1.4, 1.9, -1.9, 2.4, -2.4, 3.1];
  const aim = { 阿海: 1.9, 老姜: 2.1, 阿寶: 2.9, 阿娥: 2.7, 小琪: 1.2, 周管理員: 2, 小柔: 2, 小芽: 2.4 }; // 中間隔著機器的，另外指定
  const clearSide = (o, r) => {
    if (aim[o.name]) return aim[o.name];
    if (o.bay === undefined && !o.tower) return 0.5;
    const t = o.tower, cost = (k) => {
      const a = o.r + k, x = o.at[0] + Math.sin(a) * r, z = o.at[2] + Math.cos(a) * r;
      if (!t) { const [u, v] = toBay(o.bay, x, z); return v < -3.9 ? 9 : Math.max(0, v - 4) * 0.5 + Math.max(0, Math.abs(u) - 8.5); }
      const c = Math.cos(t.phi), q = Math.sin(t.phi), u = x * c - z * q, v = x * q + z * c - RT; // 塔屋靠城外那半間才看得穿，靠裡面是牆
      return v < o.at[0] * q + o.at[2] * c - RT - 0.4 ? 9 : Math.max(0, Math.hypot(u, v) - 5) * 0.15;
    };
    return SIDES.reduce((m, k) => (cost(k) + Math.abs(k) * 0.25 < cost(m) + Math.abs(m) * 0.25 ? k : m));
  };
  const beside = (name, r, az = 0.5, el = 0.16) => { const o = typeof name === 'string' ? folk.list.find((o) => o.name === name) : name; if (rig.mode !== 'look') setMode('look'); setXray(o.bay !== undefined || !!o.tower); if (o.table !== undefined) outward(o); else rig.fly({ at: [o.pos.x, o.pos.y + 1.1, o.pos.z], r, az: o.base + az, el, tall: 1.2 }, calm); folk.greet(o, AIR.time.value); folk.say = null; return o; };
  const taste = () => { beside('阿嬤', 6.4, 1.75); snd('soup'); open('幫阿嬤試鹹淡', '她舀了一小匙，先吹兩下，才遞過來。', [['淡了一點', () => said(0)], ['剛剛好', () => said(1)], ['太鹹了！', () => said(2)]], '等一下再試'); const said = (i) => { diary.taste(i); diary.did('taste', '幫阿嬤試了鹹淡'); snd(i === 2 ? 'warm' : 'bowl'); open(['阿嬤加了一撮鹽', '阿嬤笑得眼睛都不見了', '阿嬤愣了一下，大笑'][i], ['「還好有問你。我舌頭老了，鹹淡要靠大家。」', '「這鍋就算你煮的。等一下端出去，我要跟大家說是你。」', '「哎呀，加水加水！小宇，去叫隔壁的人來，今天湯變多了！」'][i], [['跟她把湯端到長桌', eat]], '謝謝阿嬤'); }; };
  const sit = () => { beside('阿凱', 5.8, -0.6, 0.2); snd('table'); diary.did('sit', '在五樓的窗邊坐了一會兒'); const L = [['看窗外', '小晴把椅子挪開一點，讓你看得到。「那條河，以前是黑的。我阿公說的，我不太相信。」'], ['問他們今天做了什麼', '阿凱說他洗了三百個碗。小晴說她教一個孩子認了兩朵雲。兩個人都覺得自己賺到了。'], ['說說你從哪裡來', '他們問了好多問題：那裡的人，晚上都跟誰吃飯？']].map(([t, r]) => [t, () => { $('#card h2').textContent = t; $('#card p').textContent = r; $('#card p').hidden = false; snd('warm'); const o = folk.list.find((o) => o.name === (t === '看窗外' ? '小晴' : '阿凱')); folk.greet(o, AIR.time.value); folk.say = null; }]); open('阿凱把椅子拉開', '「坐啊。這張桌子四個人剛好，今天少一個。」', L, '謝謝，我再走走'); };

  // ---- 寄光信 ----
  const letter = (id) => { if (!id) return open('寄一封光信', '光從塔頂送出去，那座城收到了會亮一下，再把話送回來。', SISTERS.map((s) => [`給${s.name}`, () => letter(s.id)])); const s = SISTERS.find((q) => q.id === id); open(`寫給${s.name}`, s.line, ASK.map((t, i) => [t, () => send(s, i)])); };
  const id = (s) => s.id; const send = (s, i) => { const [x, , z] = s.at, az = Math.atan2(SPIRE.x - x, SPIRE.z - z); look({ at: [SPIRE.x + (x - SPIRE.x) * 0.1, 76, SPIRE.z + (z - SPIRE.z) * 0.1], r: 205, az: az + 0.16, el: 0.1, tall: 1.3 }); open('光信出發了', `「${ASK[i]}」`, [], '不等了'); snd('send'); diary.did(`letter${id(s)}`, `寄了一封光信到${s.name}`); on = () => (sisters.letter = null); const mine = serial, here = () => mine === serial && !card.hidden; sisters.send(s.id, (what) => { if (what === 'hit') { snd('far', s.id); if (here()) $('#card h2').textContent = `${s.name}收到了`; } else { snd('back', s.id); if (!here()) return hint(`${s.name}：${REPLY[s.id][i]}`, 9); open(`${s.name}的回信`, REPLY[s.id][i], [['再寫一封', () => letter()], [`搭船去${s.name}`, () => sail(SISTERS.indexOf(s) + 1)]], '收下'); } }); };
  const far = (s) => ({ at: [s.at[0], s.at[1] + s.tip * 0.42, s.at[2]], tall: 1.35, ...s.view });

  // ---- 鯨風船：在碼頭上船，繞城一圈，或搭去另一座城 ----
  const V3 = rig.pos.clone(), V3B = rig.pos.clone(), harbor = () => { look(PIERVIEW); open('搭鯨風船', '大約每一分鐘有一班靠岸。船上有花園，會慢慢游過去。到了可以下船走走。', [['繞城一圈', () => sail(0)], ...SISTERS.map((s, i) => [`去${s.name}`, () => sail(i + 1)]), ['坐露珠車，去林間小站', slide, true]], '先不要', 'ship'); };
  let trip = null; const aboard = (i) => () => ({ at: voyage.on(i, 0, voyage.deck + 2.5, 5, AIR.time.value, V3), yaw: voyage.yaws[i] });
  const sail = (i) => { shut(); swift(() => { voyage.depart(i, 7); voyage.ridden = i; voyage.update(AIR.time.value, 0); trip = { i, n: 0, from: voyage.now[i].n }; rig.board(aboard(i), { r: i ? 24 : 30, az: PI + 0.8, el: 0.24 }); hint(i ? `往${SISTERS[i - 1].name}，順風。碼頭上的人在跟你揮手` : '船順著風繞城一圈。拖曳看四周，拉近可以看背上的花園', 7); }, true); snd('board'); if (!i) diary.did('ring', '搭船繞了城一圈'); };
  // 要走了：有人追上來，託你帶一樣東西給長桌上的家人
  const chase = (o) => { // 追到你面前，面向你；說完再回去
    if (rig.mode !== 'walk') return () => {}; host.drop(); const act = o.act, dx = -Math.sin(rig.yaw), dz = -Math.cos(rig.yaw), x = rig.feet.x + dx * 3.1 - dz * 0.5, z = rig.feet.z + dz * 3.1 + dx * 0.5; /* 用 yaw：剛切到走路時 rig.dir 還是上一個鏡頭的方向 */ o.pos.set(x, floorAt(x, rig.feet.y + 0.6, z, 2), z); o.set = true; o.act = 'idle'; o.base = o.yaw = Math.atan2(rig.feet.x - x, rig.feet.z - z); rig.tilt(-0.12); return () => { o.act = act; o.set = false; }; };
  const homeward = (i) => {
    const id = SISTERS[i - 1].id, C = BRING[id]; if (diary.data.sent[id] || diary.data.carry[id]) return depart(i);
    if (back) { shut(); return swift(() => { off(); homeward(i); }, true); } /* 剛留下東西、還在看它：先站回地上，人才追得到你面前 */
    const o = folk.list.find((q) => q.name === C.from), home = chase(o), go = () => depart(i); o.hi = 7; o.hiAt = AIR.time.value; snd('warm');
    open(C.h, C.ask, [[C.yes, () => { diary.take(id); go(); }], ['這次不方便', go, true]], '再待一會兒'); seeOff = home;
  };
  // 送到了：長桌上的那個人，和一桌湊過來看的人
  const hand = (id = carry.pending[0]) => { if (!id) return eat(); const C = BRING[id], a = seatAt(C.seat); shut(); swift(() => { if (rig.aboard) { trip = null; voyage.ridden = -1; } rig.leave(); if (rig.mode !== 'look') rig.setMode('look'); setXray(false); const o = folk.cheer(C.to); rig.fly({ at: toWorld(Math.sin(a) * 5.3, Y + (innerWidth < innerHeight ? 1.5 : 1.25), Math.cos(a) * 5.3), r: 3.3, az: a + PI + YAW + 0.85, el: 0.3, tall: 1.15 }, true); diary.meet(o); diary.handed(id); carry.set(id, o); diary.did(`hand${id}`, `把${C.what}帶回長桌，交給${C.to}`); const next = carry.pending[0], n = Object.keys(diary.data.sent).length; open(`${C.to}收到了`, C.give + (n === 3 ? '桌上現在有三座城的東西了。' : ''), [next ? [`再把${BRING[next].what}拿給${BRING[next].to}`, () => hand(next)] : ['坐下來一起吃', eat]], '再看一下'); }, true); snd('hand', id); };
  const depart = (i) => { back = null; shut(); swift(() => { voyage.depart(i, 6, 1); voyage.ridden = i; voyage.update(AIR.time.value, 0); trip = { i, n: 2, from: voyage.now[i].n, here: true, turn: true }; rig.board(aboard(i), { r: 24, az: PI + 0.8, el: 0.24 }); hint('碼頭上的人一直揮手，揮到看不見為止', 7); }, true); snd('board'); };
  const slide = (up) => { up = up === true; shut(); swift(() => { const id = up ? vine.climb(AIR.time.value) : vine.board(AIR.time.value); vine.update(AIR.time.value); trip = { car: id, n: 0, up }; rig.board(() => ({ at: V3.copy(vine.pos[id]).setY(vine.pos[id].y + 0.7), yaw: vine.yaw[id] }), { r: 13, az: PI - 0.55, el: 0.3 }); hint(up ? '車子沿著藤往上爬，一路爬回城環的窗邊' : '從城環的窗邊出發，沿著藤一路滑進山裡', 7); }, true); snd('slip'); if (!up) diary.did('slide', '坐露珠車滑進山裡'); };
  // ---- 走路的山：先在遠處看它走，再坐上去 ----
  const follow = () => { shut(); setXray(false); swift(() => { hill.jump(183); trip = { hill: 1, from: AIR.time.value }; rig.board(() => ({ at: hill.on(0, 74, 12, V3), yaw: hill.yaw }), { r: innerWidth < innerHeight ? 290 : 215, az: 0.62, el: 0.03, max: 320 }); open('走路的山', '三百年前最熱的時候，隔壁的山谷只剩這座山頭還有樹。大家替牠裝上腳，讓牠自己去找沒有樹的地方。牠踩過的地方，會開花。', [['坐上去', mount]], '先看就好'); on = () => api.invite('坐上去', mount, 30, true, () => trip?.hill === 1); }, true); snd('hill', 1); };
  // 坐在山上：鏡頭跟著山走，但慢慢轉頭，一直看得到自己的城市（最多轉到側面，再過去會被山坡擋住）
  const homeSide = () => { const a = Math.atan2(SPIRE.x - hill.pos.x, SPIRE.z - hill.pos.z) - hill.yaw; return clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.45, 1.45); };
  const mount = () => { shut(); swift(() => {
    hill.jump(150); /* 太陽在前面，轉個彎就看得到自己的城市 */ trip = { hill: 2, from: AIR.time.value, n: 0 }; let side = homeSide(), was = AIR.time.value;
    rig.board(() => { const t = AIR.time.value, step = clamp(t - was, 0, 0.5) * 0.17; was = t; side += clamp(homeSide() - side, -step, step); return { at: hill.on(0.2, 94.9, 35.2, V3), yaw: hill.yaw + side }; }, { r: innerWidth < innerHeight ? 12 : 8.6, az: PI, el: 0.15 });
    hint('坐穩了。牠走得很慢，湯不會灑出來', 6); }, true); snd('hill', 1); diary.did('hill', '坐在一座走路的山上，看牠找地方種樹'); };
  const sow = () => { if (trip?.hill !== 2) return mount(); open('撒一把種子', '苗苗把一個小布袋放到你手上。「山走到哪裡，就撒到哪裡。你要撒哪一種？」', SOW.map(([t, r], k) => [t, () => { hill.sow(k); snd('sow'); diary.did('sow', '從走路的山上撒了一把種子'); trip.sown = true; for (const n of ['苗苗', '雲姨']) { const o = folk.list.find((q) => q.name === n); o.hi = 5; o.hiAt = AIR.time.value; } open(t, r, [], '繼續坐著'); }]), '先看風景'); };
  // 下船：站在碼頭上，面向那座城，可以自己走過去
  const ashore = (i) => swift(() => { const s = SISTERS[i - 1], c = AFAR.find((q) => q.id === s.id); trip = null; voyage.ridden = -1; rig.leave(); rig.setMode('walk', { at: fromAfar(c, ...c.end), yaw: c.ry, pitch: -0.1 }); host.meet(s.id); hint(ARRIVE[s.id][1], 9); }, true);
  const ends = (up) => { trip.done = true; swift(() => { trip = null; rig.leave(); if (up) { rig.setMode('walk', { at: toWorld(...DROP.at), yaw: DROP.yaw + YAW }); api.invite('坐下來一起吃', eat, 90, true); return hint('回到城裡了。飯快好了，聞得到嗎？', 6); } const c = AFAR.find((q) => q.id === 'grove'); rig.setMode('walk', { at: fromAfar(c, -8.6, 1.1, 5.4), yaw: -1.0 }); hint('林間小站到了。車會等你，不用趕', 7); }, true); };
  const land = () => { const q = trip && trip.i ? voyage.now[trip.i] : null; if (q && q.k === 1 && q.stop === 1) return ashore(trip.i); shut(); swift(() => { trip = null; voyage.ridden = -1; rig.leave(); rig.fly(CITY, true); }, true); };
  // 搭船的路上：看得到什麼、到了誰來接
  const tick = () => { if (grown && AIR.time.value > grown[0]) { const f = grown[1]; grown = null; f(); } if (!trip) return; if (!rig.aboard) { trip = null; voyage.ridden = -1; return; }
    if (trip.hill) { if (trip.hill === 2 && card.hidden && idle()) { const s = AIR.time.value - trip.from; if (!trip.n && s > 9) { trip.n = 1; if (!trip.sown) sow(); } else if (trip.n === 1 && s > 40) { trip.n = 2; hint('回頭看看牠踩過的地方', 7); } } return; }
    if (trip.car !== undefined) { if (trip.done) return; const f = vine.f[trip.car]; if (!trip.n && (trip.up ? f < 0.5 : f > 0.42)) { trip.n = 1; hint(trip.up ? '回頭看，那棵老樹還在跟你揮手' : '藤自己長氣根撐住，底下的路留給鹿走', 6); } if (trip.up ? f < 0.06 : f > 0.915) ends(trip.up); return; }
    const q = voyage.now[trip.i], l = voyage.lines[trip.i], s = SISTERS[trip.i - 1]; if (s && q.k === 0 && q.stop < 0) { const f = q.s / l.stops[1]; if (f > (trip.n ? 0.74 : 0.36) && trip.n < 2) hint(WAY[s.id][trip.n++], 8); if (f > 0.9 && !trip.turn) { trip.turn = true; rig.face(V3B.set(s.at[0], s.at[1] + 40, s.at[2])); } }
    if (s && q.k === 1 && q.stop < 0) { const f = (q.s - l.stops[1]) / (l.L - l.stops[1]), b = trip.b ?? 0; if (f > (b ? 0.55 : 0.12) && b < 2) { trip.b = b + 1; hint(b ? '看得到家了。最中間那張桌子，今天也幫你留了位子' : diary.data.carry[s.id] ? BRING[s.id].way : gifts.have[s.id] ? WAVE[s.id] : '碼頭上的人還在揮手，揮到看不見為止', 8); } if (f > 0.8 && !trip.back) { trip.back = true; rig.face(V3B.set(...toWorld(0, 24, 0))); } }
    if (s && q.k === 1 && q.stop === 1 && q.u > 0.8 && !trip.here) { trip.here = true; clear(); snd('far', s.id); diary.did(`sail${s.id}`, `去了${s.name}`); open(`到${s.name}了`, ARRIVE[s.id][0], [['下船走走', () => { shut(); ashore(trip.i); }]], '繼續坐，搭回家'); }
    if (q.n > trip.from && q.k === 0 && q.stop === 0 && q.u > 0.8 && !trip.home) { trip.home = true; clear(); snd('back', 'ice'); const p = carry.pending[0]; open('回到家了', p ? `碼頭上有人在等船。長桌那邊，${BRING[p].to}還不知道你帶了什麼回來。` : '碼頭上有人在等船，也有人在等你。', [...(p ? [[`把${BRING[p].what}拿給${BRING[p].to}`, () => hand(p)]] : []), ['下船', () => { shut(); swift(() => { trip = null; voyage.ridden = -1; rig.leave(); rig.fly(PIERVIEW, true); api.invite('一起看花合起來', dusk, 240, true); }, true); }]], '再坐一圈'); trip.from = q.n; trip.here = trip.home = trip.back = trip.turn = false; trip.n = trip.b = 0; } };

  // ---- 在別的城裡留下一點什麼：選一樣、看它長出來，再走回剛剛站的地方 ----
  let back = null, grown = null; const off = () => { const b = back; back = null; if (b) rig.setMode('walk', b); };
  const watch = (id, x, y, z, r, az, el, fast) => { const c = AFAR.find((q) => q.id === id); back = rig.mode === 'walk' ? { at: rig.feet.toArray(), yaw: rig.yaw } : null; if (rig.mode !== 'look') rig.setMode('look'); rig.fly({ at: fromAfar(c, x, y, z), r, az: c.ry + az, el, tall: 1.25, tallEl: el }, fast ?? calm); };
  // 走在遠方的城裡，那座城的固定時刻到了：退到看得見全景的地方，從頭看一次，再回到原來站的位置
  const together = (id, at, start) => { shut(); swift(() => {
    const i = SISTERS.findIndex((s) => s.id === id), [up, r, az, el] = SHOW[id], ry = sisters.list[i].G.rotation.y; back = rig.mode === 'walk' ? { at: rig.feet.toArray(), yaw: rig.yaw } : null; if (rig.mode !== 'look') rig.setMode('look');
    rig.fly({ at: [at.x, at.y + up, at.z], r: r * (innerWidth < innerHeight ? 1.2 : 1), az: (innerWidth < innerHeight && id === 'tide' ? -0.35 : 0) + (id === 'sand' ? Math.atan2(SISTERS[i].at[0] - at.x, SISTERS[i].at[2] - at.z) : ry) + az, el, tall: 1.1 }, true); if (id === 'sand') hill.jump(125); /* 走路的山不要擋在樹前面 */ start(); diary.did(`show${id}`, `和${SISTERS[i].name}的人一起看了${SHOW[id][4]}`);
    open('跟大家一起看', SHOW[id][5], [], '回到剛剛的地方'); on = off;
  }, true); };
  const leave = (id) => () => { const W = LEAVE[id], [y, r, az, el] = W.cam, [x, z] = GIFT[id], had = diary.data.gift[id] >= 0; watch(id, x, y, z, r, az, el); const grow = (k) => { const [name, text] = W.L[k]; gifts.give(id, k); diary.did(`gift${id}`, W.did); snd('plant'); open(name, '慢慢來，不急。', [], '不等了'); on = off; const mine = serial; grown = [AIR.time.value + 3.8, () => { if (mine !== serial || card.hidden) return; snd('warm'); open(name, text, [['搭船回家', () => homeward(SISTERS.findIndex((s) => s.id === id) + 1)]], '到處走走'); on = off; }]; };
    const ask = (k) => { if (id !== 'ice') return grow(k); $('#card h2').textContent = W.L[k][0]; open(W.L[k][0], '冬伯把它放進土裡。「靠近一點，跟它說句話。」', ['早安', '慢慢來', '外面有人在等你'].map((t) => [t, () => grow(k)])); on = off; };
    open(W.h, had ? `你上次留下的還在這裡。${W.p}` : W.p, W.L.map(([t], k) => [t, () => ask(k)])); on = off; };
  // ---- 林間小站：躺下來，看樹、聽森林 ----
  const lie = () => { shut(); swift(() => { watch('grove', MOSS[0], 10.5, MOSS[1], 9.7, 2.3, -1.25, true); rig.fly({ at: fromAfar(AFAR.find((q) => q.id === 'grove'), MOSS[0], 10.5, MOSS[1]), r: 9.7, az: 2.9, el: -1.3, tall: 1, tallEl: -1.3 }, calm, 24); diary.did('lie', '在林間小站躺了一會兒'); snd('rest', 21);
    reel([[0.6, '躺下來。苔是軟的，有一點涼。'], [5.4, '最遠的聲音是瀑布。近一點，是泉水。'], [10.4, '最近的，是你自己的呼吸。'], [15.4, '樹不急。你也不用急。']], 21, () => { open('風停了一下', '杉伯在你躺過的地方，輕輕放了一片葉子。「下次來，位子還是你的。」', [['坐露珠車回城裡', () => { back = null; slide(true); }]], '再走走'); on = off; }); }, true); };

  // ---- 黃昏：大家提著燈走上來，一起看花瓣合起來 ----
  const F = (phi, r, y) => [Math.sin(phi) * r, y, Math.cos(phi) * r], HIGH = TOP.y + TOP.h;
  const S = DUSKSPOT;
  const stroll = () => { shut(); swift(() => rig.setMode('walk', { at: toWorld(...F(S, TOP.R + 4.1, HIGH)), yaw: S + YAW - 0.25 }), true); };
  const dusk = () => { shut(); setXray(false); swift(() => { if (rig.mode !== 'look') rig.setMode('look'); rig.leave(); snd('hold', 8); setHour('dusk', true); town.t = 5; const D = DOORS[1]; rig.fly({ city: 1, at: F(D + 0.08, TOP.R - 0.2, HIGH + 1.9), r: 13, az: D + 1.2, el: 0.12, tall: 1.25 }, true); diary.did('dusk', '和大家一起看了花合起來');
    reel([[0.6, '天快黑了。大家提著燈，慢慢走上來。'], [5.5, '長桌那邊，米可拿起笛子。', () => snd('vesper', state.joined)], [9.5, '', () => { setHour('night', false, 15); rig.fly({ city: 1, at: F(S, TOP.R - 4, HIGH + 4.6), r: 19, az: S, el: -0.1, tall: 1.15 }, calm, 5); snd('fold'); }], [12, '聽。花瓣合起來的聲音，像有人輕輕闔上一本書。'], [17.5, '大家把燈舉高，讓遠方的人看見。', () => { town.up = 1; snd('night'); }], [22, state.joined ? '環接好了。這一次，他把最後一個音吹完了。' : '最後一個音還沒落下來。他說，等環接好那天。', () => rig.fly({ ...CITY, el: 0.12 }, calm, 6)], [28, '晚安。明天早上六點，它會再打開。']], 32, () => { town.up = 0; diary.data.lamp = 1; open('花合起來了', '小河把手上的燈遞給你。「這盞給你，晚上走路比較亮。」', [['提著燈，在環上走走', stroll], ['今天認識了誰', pages]], '再看一下'); }); }, true); };

  // ---- 今天認識了誰 ----
  const everyone = () => [...folk.list, ...crew.map((f) => f.o)], goTo = (o, known) => { if (!known && o.afar && o.afar !== 'grove') { const i = SISTERS.findIndex((q) => q.id === o.afar); return { text: `在${SISTERS[i].name}，要搭船過去才會遇到。`, label: `搭船去${SISTERS[i].name}`, run: () => sail(i + 1) }; } shut(); if (o.afar === 'grove' && !known) { slide(); return; } if (o.ship !== undefined) { harbor(); return; } if (o.hill) { follow(); return; } if (o.crew) look({ at: [o.pos.x, o.pos.y + 0.8, o.pos.z], r: 6, az: 0.4, el: 0.12 }); else { const r = o.bay !== undefined || o.tower ? 5.4 : 6; beside(o, r, clearSide(o, r)); } talk(o, true); };
  const book = makeBook({ $, show, renderer, diary, people: everyone, meet: goTo }), pages = () => { shut(); book.show(); snd('page'); }; $('#unread').onclick = () => shut();

  const api = { LIST: [['種一棵樹', plant], ['坐下來一起吃', eat], ['寄一封光信', () => letter()], ['搭鯨風船', harbor], ['去找走路的山', follow], ['一起看花合起來', dusk], ['今天認識了誰', pages]], plant, mine, taste, sit, dusk, stroll, pages, eat, letter, ride: harbor, sail, slide, land, tick, ashore, homeward, together, lie, follow, mount, sow, hand, goTo, get reading() { return book.open; }, get growing() { return !!grown; }, wake: leave('ice'), coral: leave('tide'), grass: leave('sand'), get trip() { return trip; }, far, shut: () => { back = null; shut(); }, get open() { return !card.hidden || book.open; }, esc() { if (book.open) shut(); else $('#leave').click(); }, TREES,
    gift(name) { const p = carry.pending.find((k) => BRING[k].to === name); return p ? { text: `把${BRING[p].what}拿給${name}`, run: () => hand(p) } : null; }, // now：排在別的按鈕前面；人還在那個地方才有效
    invite(text, run, sec, any = false, now = null) { invite = { text, any, now, run: () => { invite = null; run(); }, until: performance.now() + sec * 1000 }; },
    move() { host.update(); carry.update(); mate.update(!card.hidden); }, get host() { return host.who; }, get hosted() { return host.offer; }, get led() { return host.led; },
    get offer() { if (invite && (performance.now() > invite.until || (invite.now && !invite.now()))) invite = null; if (!invite) { const p = carry.pending[0]; if (p) return { text: `把${BRING[p].what}拿給${BRING[p].to}`, any: true, run: () => hand(p) }; } return invite; }, drop() { invite = null; } }; return api;
}
void clamp; void YAW;
