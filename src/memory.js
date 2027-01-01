// 城裡的人記得你：你種的樹、吃過的飯、寄過的信、去過的城。只存在這台裝置的瀏覽器裡，不會送出去
const KEY = 'future-city-diary', START = Date.now();
let D = {}; try { D = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { D = {}; } if (typeof D !== 'object' || Array.isArray(D)) D = {};
const num = (o) => Object.fromEntries(Object.entries(typeof o === 'object' && o ? o : {}).filter(([k, v]) => typeof v === 'number' && k.length < 20).slice(0, 200));
const pick3 = (o) => Object.fromEntries(['ice', 'tide', 'sand'].filter((k) => o?.[k]).map((k) => [k, 1])); // 捎東西：正在帶的、已經送到的
D = { visits: (Number(D.visits) || 0) + 1, met: num(D.met), did: num(D.did), taste: Number.isInteger(D.taste) ? D.taste : -1, lamp: D.lamp ? 1 : 0, carry: pick3(D.carry), sent: pick3(D.sent), gift: Object.fromEntries(['ice', 'tide', 'sand'].filter((k) => [0, 1, 2].includes(D.gift?.[k])).map((k) => [k, D.gift[k]])) }; const before = { met: { ...D.met }, did: { ...D.did }, taste: D.taste };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { /* 不能記就算了 */ } }; save();
const today = { met: [], did: [] }, said = new Set(), CITY = { ice: '冰藏城', tide: '潮城', sand: '砂光城' };

// 每個人記得的事不一樣：先說最近的。tree 是你種的最後一棵
const MINE = {
  小禾: (d, t) => t && `「${t.n}」${t.cm} 公分了。${t.old ? '你不在的時候，我們輪流幫它澆水。' : '我會天天去看它，你放心。'}`,
  小河: (d, t) => t && `「${t.n}」是你種的對不對？我每天上學前，都去跟它說早安。`,
  大山: (d, t) => t && `小鹿今天在「${t.n}」旁邊睡了一覺。牠好像很喜歡那裡。`,
  春婆婆: (d) => d.eat && '你來啦。碗在老地方，今天的湯我多放了薑。',
  阿嬤: (d, t, m) => m.taste >= 0 && ['你上次說淡了一點，我今天多放一撮鹽。來，再試試。', '上次你說剛剛好，我就照那個味道煮。大家都說好喝。', '你上次喝到皺眉頭，我笑了一整天。今天不鹹了，真的。'][m.taste],
  阿凱: (d) => d.sit && '老位子幫你留著。小晴還在問，上次那個人什麼時候再來。',
  海生: (d, t, m) => (m.sent.tide ? '貝殼我每天睡前都聽一次。謝謝你，替我把家裡的浪帶來。' : m.gift.tide >= 0 ? '你在育苗池種了一株珊瑚對不對？我太太每天幫你看它，又長高了。' : d.sailtide ? '聽說你去過潮城了！孩子們說，那天是你先跟他們揮手的。' : d.lettertide && '你寄到潮城的那封光信，我太太唸給全城的人聽了。'),
  沙蘭: (d, t, m) => (m.sent.sand ? '我照著那塊麵餅的味道，自己烤了一次。還差一點點。你下次來，再幫我試。' : m.gift.sand >= 0 ? '婆婆說，你那一塊草地今年長得最好。她沒有偏心，她說的是真的。' : d.sailsand ? '你去過我家了！那塊麵餅是我弟弟烤的，他一直問你喜不喜歡。' : d.lettersand && '砂光城收到你的信那天，大家都跑到屋頂上看光。'),
  雪和: (d, t, m) => (m.sent.ice ? '那罐雪還在桌上，一點都沒有化。我想家的時候，就看它一眼。' : m.gift.ice >= 0 ? '你叫醒的那朵花，全城的人都去看過了。爸爸還跟它講了三個故事。' : d.sailice ? '你在冰藏城喝的南瓜湯，種子就是從這座山谷去的。' : d.letterice && '你的信我們刻在冰上了。那面牆，一百年都不會化。'),
  阿川: (d) => d.eat && '你上次在桌上說的事，我真的去告訴河了。那天它流得特別慢。',
  阿瀾: (d) => (d.sailice || d.sailtide || d.sailsand || d.ring) && '上次你坐在靠花園那一邊，對不對？位子我記得。',
  米可: (d) => d.dusk && '那天花合起來的時候，你也在。你站得很安靜，我聽得出來。',
  沙耶: (d, t, m) => m.sent.sand && '我姊姊吃到了？焦的那塊她有沒有先搶走？哈哈，我就知道。',
  冬伯: (d, t, m) => (m.sent.ice ? '她收到了？有沒有說什麼？……沒有說話，就是很高興。謝謝你。' : m.gift.ice >= 0 && '你回來了。你叫醒的那朵還開著，我每天跟它說你的事。'),
  汐月: (d, t, m) => (m.sent.tide ? '那天晚上，他把燈舉得比平常還高。我就知道，你把貝殼拿給他了。' : m.gift.tide >= 0 && '你的珊瑚在那裡，你看，已經有小魚住進去了。'),
  拉哈婆婆: (d, t, m) => m.gift.sand >= 0 && '你那塊草地，我沒有讓別人踩。你自己去踩踩看，軟的。',
  杉伯: (d) => d.lie && '又來躺一下？苔還留著你的形狀。',
  顧奶奶: (d, t, m) => m.visits > 1 && '你又回來了。門沒鎖，椅子也還在。',
  苗苗: (d) => d.sow && '你上次撒的種子，有三顆發芽了！我們走回去的時候，我數過的。',
  松爺爺: (d) => d.slide && '你坐過露珠車了？我第一次坐的時候，也一路笑到山裡。',
};
const PASS = [
  (d, t) => t && `你就是種「${t.n}」的人吧？整條走廊都在說。`, (d) => (d.lettertide || d.letterice || d.lettersand) && '昨天那道光是你寄的嗎？我們全家都跑到窗邊看。',
  (d) => d.dusk && '那天晚上你也提著燈，對不對？我站在你後面。', (d) => d.eat && '聽春婆婆說，黃椅子昨天有人坐了。是你啊。',
];
const AGAIN = ['又見面了！上次跟你說完話，我高興了一整天。', '你又停下來了。會停下來聽人說話的人，我都記得。', '我跟我媽媽說過你。她說，下次請你來家裡吃飯。', '嘿，是你！我剛剛還在想，今天會不會遇到你。'];

export const diary = {
  data: D, today, before, start: START,
  did(k, text) { D.did[k] = (D.did[k] ?? 0) + 1; if (text && !today.did.includes(text)) today.did.push(text); save(); },
  take(id) { D.carry[id] = 1; save(); }, handed(id) { delete D.carry[id]; D.sent[id] = 1; save(); },
  gave(id, k) { D.gift[id] = k; save(); },
  taste(i) { D.taste = i; save(); },
  meet(o) { const k = o.name; if (!today.met.includes(o)) { today.met.push(o); D.met[k] = (D.met[k] ?? 0) + 1; save(); } },
  // 這個人看到你，會先說的那一句（每個人一次造訪只說一次）；沒有就回傳空的
  line(o, tree) { if (said.has(o)) return ''; const d = D.did, own = MINE[o.name]?.(d, tree, D); let s = own || ''; const old = before.met[o.name] > 0; if (!s && !MINE[o.name] && o.way) for (let i = 0; i < PASS.length && !s; i++) s = PASS[(i + (o.i ?? 0)) % PASS.length](d, tree) || ''; if (!s && old) s = AGAIN[(o.i ?? o.name.length) % AGAIN.length]; if (s) said.add(o); return s; },
  // 日記上的一句話
  text() { const n = today.met.length, L = today.did; return [n ? `你停下來，跟 ${n} 個人說了話。` : '還沒有跟誰說話。走近一個人，他會先跟你打招呼。', L.length ? `你還${L.join('、')}。` : ''].join(''); }, CITY,
};
