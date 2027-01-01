// 去哪裡、跟著看：全部是資料。view 是環視時的鏡頭（城市座標），walk 是走路時站的地方和面向
import { MOSS } from './grove.js';
import { GLADE } from './land.js';
import { AFAR, BAYS, MID, TOP, LOW, FLOOR, DECK, BAY, TBASE, PLINTH, TF, RT, GAP, TOWERS, FNAME, inBay, inTower, bayAt } from './plan.js';
const { sin, cos } = Math, P = 3 * BAY, ring = (r, phi, y) => [sin(phi) * r, y, cos(phi) * r], room = (i, x, y, z) => { const [a, b] = inBay(i, x, z); return [a, y, b]; }, tower = (k, x, y, z) => { const [a, b] = inTower(TOWERS[k], x, z); return [a, TBASE + PLINTH + y, b]; };
const v = (at, r, az, el, o = {}) => ({ at, r, az, el, city: 1, ...o });

export const PLACES = [
  { name: '種樹苗的岩台', view: { at: [0.3, 0.9, 0], r: 6.4, az: 0.2, el: 0.07 }, walk: { at: [1.4, 0, 3.2], yaw: 0.35 } },
  { name: '整座城市', view: v([0, 63, 0], 205, 0.12, 0.1, { tall: 1.5, tallEl: 0.17 }), walk: { at: [-1.2, 0, 4.6], yaw: 0.1 } },
  { name: '中央的長桌', view: v([0, DECK[2].y + 1.2, 0.6], 15.5, 0.02, 0.3, { tall: 1.3 }), walk: { city: 1, at: [1.1, DECK[2].y, 8.1], yaw: 0.14 } },
  { name: '屋頂街區', view: v(ring(47, 0.13, 63), 40, 0.42, 0.3), walk: { city: 1, at: ring(53.6, -0.02, 59), yaw: -0.9 } },
  { name: '居住塔', view: v(ring(RT, TOWERS[0].phi, 72.5), 42, TOWERS[0].phi + 0.3, 0.08), walk: { city: 1, at: tower(0, 0, -1, 8.7), yaw: TOWERS[0].phi } },
  { name: '和潮城共用的窗', view: v(tower(0, -2.1, 4 * TF + 1.2, 0.4), 4.1, TOWERS[0].phi + 0.08, 0.09, { tall: 1.2 }), walk: { city: 1, at: tower(0, -1.1, 4 * TF, 3.4), yaw: TOWERS[0].phi + 0.3 } },
  { name: '生態研究塔', view: v(ring(RT, TOWERS[2].phi, 72.5), 42, TOWERS[2].phi - 0.3, 0.08), walk: { city: 1, at: tower(2, 0, -1, 8.7), yaw: TOWERS[2].phi } },
  { name: '五層生活', view: v(ring(55, 0, 45.6), 31, 0.02, 0.03, { xray: 1 }), walk: { city: 1, at: room(0, -3.3, FLOOR[0], -7.2), yaw: Math.PI - 0.1 } },
  { name: '雨水站', view: v(ring(55, P, 43.6), 27, P, 0.04, { xray: 1 }), walk: { city: 1, at: room(3, 3.4, FLOOR[1], -3.4), yaw: P + Math.PI + 0.95 } },
  { name: '城市的心', view: v([0, 18.4, 3], 25, 0.2, 0.08), walk: { city: 1, at: [-1.5, DECK[1].y, 15.8], yaw: -0.06, pitch: 0.3 } },
  { name: '吊裝工地', view: v(ring(TOP.R + 4, GAP.a, 103), 58, GAP.a + 0.42, 0.02), walk: { city: 1, at: ring(TOP.R + 3, GAP.a + 0.42, TOP.y + TOP.h), yaw: GAP.a - Math.PI / 2 } },
  { name: '花園環', view: v(ring(LOW.R, 1.5, LOW.y + 4.4), 17, 1.5 - 1.2, 0.3), walk: { city: 1, at: ring(LOW.R, 1.42, LOW.y + LOW.h), yaw: 1.42 - Math.PI / 2 } },
  { name: '林間小站', view: { at: [GLADE.at[0] + 1, GLADE.at[1] + 4.2, GLADE.at[2] - 1], r: 23, az: -0.35, el: 0.16 }, walk: { at: [GLADE.at[0] + MOSS[0] - 1.6, GLADE.at[1], GLADE.at[2] + MOSS[1] + 6.2], yaw: -0.35 } },
];

const W = (x, y, z, r, az = 0, el = 0.06, o = {}) => v(room(3, x, y, z), r, P + az, el, { xray: 1, tall: 1.25, ...o });
const L = (x, y, z, r, az = 0, el = 0.06) => v(tower(2, x, y, z), r, TOWERS[2].phi + az, el, { xray: 1, tall: 1.25 });
export const TOURS = {
  water: { name: '一滴雨的路', ask: '跟著水走', steps: [
    ['雨落在屋頂', '雨水順著收陽光的葉片往下流，進到屋簷的天溝。濾網先把葉子攔下來。', v(room(3, -2, 57.6, 5.5), 19, P + 0.35, 0.42), 'rain'],
    ['沉澱槽', '水從落水管進來，先靜靜待著。沙子和碎葉會沉到底。', W(-6.2, FLOOR[1] + 1.6, 2, 11, -0.12)],
    ['濾水的仙人掌', '水一節一節穿過去，更細的東西就留在裡面。', W(-2, FLOOR[1] + 1.6, 2, 10, 0.12)],
    ['濕地', '水從階梯瀑布流進濕地，蘆葦的根和砂石把它洗乾淨。這一段最慢，也最重要。', W(-1.5, FLOOR[2] + 1.5, 2, 15, 0, 0.2)],
    ['儲水槽', '乾淨的水先存在這裡。不下雨的日子，整座城市就靠它。', W(-3.4, FLOOR[3] + 1.6, 2, 13, -0.1)],
    ['泵和閥門', '打開閥門，藍色的泵把水往上推。', W(4.2, FLOOR[3] + 1.6, 2, 11, 0.1)],
    ['滴在樹苗上', '繞了一圈，水回到四樓，一滴一滴澆在育苗架上。這些苗長大後，會種到山谷裡。', W(5.4, FLOOR[1] + 1.7, 2, 10.5, 0.1)],
  ] },
  tower: { name: '研究塔的藍色管線', ask: '跟著管線往上', steps: [
    ['二樓：蓄水機房', '城環送上來的水先進水槽，再由泵往上打。順著發光的管線看上去。', L(-1.6, TF + 1.5, 2, 11)],
    ['種子庫和監測室', '管線穿過三樓的種子庫、四樓的野生動物監測室。每一層都有開關。', L(-0.8, TF * 3, 2, 16)],
    ['實驗室和育苗室', '五樓做研究，六樓育苗。管線一路貼著後牆往上。', L(-0.8, TF * 5, 2, 15)],
    ['頂樓：玻璃溫室', '水沿著圓頂繞一圈，再滴下來。整棟樓的水，最後都到了這裡。', L(-0.6, TF * 6 + 2.2, 1.5, 13, 0.2, 0.12)],
  ] },
  hoist: { name: '裝上最後一段環', ask: '開始吊裝', steps: [
    ['吊起', '兩隻甲蟲船打開翅膀，用絲吊著最後一段城環，停在缺口外面。', v(ring(TOP.R + 4, GAP.a, 101), 50, GAP.a + 0.5, 0.04), 'h0'],
    ['對準', '慢慢靠進缺口。三支定位銷要先對上對面的孔。', v(ring(TOP.R + 2, GAP.a - GAP.half - 0.03, 93), 24, GAP.a - 0.2, 0.12), 'h1'],
    ['接合', '卡榫扣緊，青色的密封圈壓平，水電管接通。', v(ring(TOP.R + 2, GAP.a - GAP.half, 92.5), 17, GAP.a + 0.25, 0.1), 'h2'],
    ['接好了', '上層環合起來了，甲蟲船飛走了。現在可以從木棧道走過去。', v(ring(TOP.R, GAP.a, 95), 46, GAP.a + 0.6, 0.36), 'h2'],
  ] },
  core: { name: '城市的心', ask: '看它張開', steps: [
    ['抓住岩盤的根', '四支塔柱的根往下抓進岩盤，站得穩，也順便把地底的熱帶上來。', v(ring(28.4, Math.PI / 4, 4), 21, 1.1, 0.24), 'c0'],
    ['一顆活的種子', '城市的正中間種著一顆種子。白天，花瓣和葉片把陽光送過來；晚上，它向地底借一點熱。用過的水放涼了，再還給河。', v([0, 17.6, 3], 25, 0.16, 0.1), 'c0'],
    ['萼片張開', '六片萼張開了。看它一呼一吸：光從根裡吸上來，順著枝條，送到每一個人家裡。', v([5, 17.8, 2], 25, 0.1, 0.07), 'c1'],
    ['花園平台', '種子的正上方是一座花園，圍著光擺了一張長桌。城市最中間的位子，留給一起吃飯的人。', v([0, 30, 0], 27, -0.04, 0.4), 'c0'],
  ] },
};

// 現在在哪裡（城市座標）
export function where(a, y, b, hut) {
  const r = Math.hypot(a, b), phi = Math.atan2(a, b); if (r > 78) return hut < 9 ? '種樹苗的岩台' : hut < 26 ? '觀測站' : '山谷';
  if (y > TOP.y - 6 && r > 38) return Math.abs(phi - GAP.a) < 0.36 ? '吊裝工地' : '上層環'; if (y > TBASE - 0.6 && y < TBASE + 28 && r > 30) { const t = TOWERS.find((t) => Math.hypot(a - sin(t.phi) * RT, b - cos(t.phi) * RT) < 7.4); if (t) return `${t.kind === 'lab' ? '生態研究塔' : '居住塔'} ${Math.min(7, Math.max(1, Math.floor((y - TBASE - PLINTH) / TF) + 1))} 樓`; return '屋頂街區'; }
  if (y > MID.y - MID.h - 1 && y < TBASE && r > 32 && r < 63) { if (y > 56.8) return '城環屋頂'; const f = FLOOR.reduce((q, h, i) => (h <= y + 0.8 && h > FLOOR[q] ? i : q), 4); return bayAt(phi) === 3 && f > 0 && f < 4 ? `雨水站 ${5 - f} 樓` : `城環 ${5 - f} 樓　${BAYS[bayAt(phi)][0] === 'core' ? '樓梯間' : FNAME[f]}`; }
  if (y > LOW.y - 4 && y < MID.y - 12 && r > 32) return '花園環'; if (r < 14 && y > DECK[2].y - 2 && y < 36) return '中央的長桌'; if (r < 19 && y > 9) return y < 27 ? '城市的心' : '主塔'; return r < 40 ? '主塔地面' : '城市';
}
