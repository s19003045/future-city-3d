// 遠一點的小小人：點他一下，他會轉過來揮手、回你一句話。也負責算「附近有多少人在說話」
import { AIR, V, clamp } from './kit.js';

const LINES = {
  day: ['你也來轉圈圈！手給我！', '噓，故事正說到鯨魚開口。', '手慢慢抬高，像葉子張開。對，就是這樣。', '幫我挑一把豆子？等一下大家一起煮。', '你先跑，我數到十！', '今天風好軟。', '我奶奶說，會跟陌生人打招呼的城市才是好城市。', '等一下要不要一起曬太陽？', '我叫小苗。你呢？', '你看，那朵雲跟著你走。', '我剛學會唱河的歌，要聽嗎？', '椅子還有，過來坐。'],
  dusk: ['噓……要合起來了。', '站過來一點，這裡看得最清楚。', '你的燈呢？我這盞分你一半光。', '我每天都來。每天都不一樣。', '聽，花瓣碰到一起了。', '今天辛苦了。晚安。', '我們把燈舉高，潮城的人就看得到。', '他睡著了。沒關係，我抱著他看。'],
  port: ['船來了！我看到尾巴了！', '我姊姊在那艘船上，我們一年沒見了。', '路上小心。麵餅記得趁熱吃。', '你是剛到，還是要出發？', '抱久一點，等一下又要半年。', '帶了三罐海鹽，一家送一罐。', '我每班船都來接。總有人沒人接嘛。', '風是順的，今天會到得早。'],
  twin: ['聽得到嗎？我們這邊海風好大！', '湯還熱著。你們那邊今天煮什麼？', '盤子放過來一點，這樣就像坐在同一邊。', '弟弟每天都說：窗戶那邊的人來了沒？', '這道是海葡萄。你聞得到嗎？……好吧，下次搭船來吃。', '這扇窗是兩棵樹一起長的，一棵在你家，一棵在我家。'],
  ice: ['進來暖一下，爐子上有湯。', '慢慢走，雪會幫你記得腳印。', '今天零下十八度，算暖和了。', '昨晚我們唱歌給種子聽，它們好像動了一下。', '你們那邊的山是綠的？整年都是？', '我們這裡的門，從來不上鎖，會凍住。', '極光出來的時候，大家會敲鍋子叫醒鄰居。', '雪和是我同學！她在那邊有沒有好好吃飯？'],
  tide: ['退潮了，一起去撿海帶！', '腳底涼涼的對不對？地板會呼吸。', '昨晚房子漲高了兩公尺，我都沒發現。', '珊瑚也會睡覺，晚上要小聲。', '那隻海龜住這裡比我還久。', '喝一口椰子水，再走。', '海不是我們的，我們只是住在這裡的鄰居。', '海生有沒有跟你說，他會暈船？'],
  sand: ['先喝水！這裡第一件事就是喝水。', '你踩的這一步，五十年前還是沙。', '今年的草長到那塊石頭了，明年要過去。', '下雨那天你一定要來，全城一起跳舞。', '玻璃是沙做的，沙是山做的，山很大方。', '晚上來屋頂，星星多到會掉進湯裡。', '這頂頭巾是我媽媽織的，太陽曬不透。', '麵餅剛出爐，拿一塊，不用錢。這裡什麼都不用錢。'],
}, NIGHT = { ice: '極光快出來了，你抬頭等一下。', tide: '海裡也有星星，你低頭看。', sand: '沙子還暖暖的，躺下來看星星。' };

export function makeChat({ camera, rig, folk, town, port, sisters, wall }) {
  const p = V(), q = V(), el = document.querySelector('#chat'), used = {}; let who = null, left = 0;
  const groups = () => [['day', town.day], ['dusk', town.dusk], ['port', port.people], ['port', port.hosts], ['twin', town.twin], ...sisters.list.map((s) => [s.id, s.folk.list])];
  const each = (far, f) => { for (const [k, L] of groups()) for (const o of L) { if (!o.show && o.show !== undefined || o.x === undefined) continue; const d = Math.hypot(o.x - camera.position.x, o.y - camera.position.y, o.z - camera.position.z); if (d < far) f(o, k, d); } };
  const head = (o, h = 1) => p.set(o.x, o.y + 1.95 * (o.s ?? 1) * h * (o.sit ? 0.75 : 1), o.z);
  const api = {
    get who() { return who; },
    // 手指點到誰：看視線離身體多近，前面有東西擋住就不算
    pick(ray, x, y) { let best = null, m = 1e9; each(95, (o, k, d) => { head(o, 0.55); const t = q.copy(p).sub(ray.origin).dot(ray.direction); if (t < 0.5) return; const e = q.copy(ray.origin).addScaledVector(ray.direction, t).distanceTo(p); if (e < Math.max(0.8, d * 0.022) && t + e * 6 < m) { m = t + e * 6; best = [o, k]; } }); if (!best) return null; const w = wall(x, y); return w && camera.position.distanceTo(w) < camera.position.distanceTo(head(best[0], 0.55)) - 4 ? null : best; },
    // 走路時，面前有沒有人可以打招呼
    near() { let best = null, m = 3.2; each(5, (o, k, d) => { const a = o.x - camera.position.x, b = o.z - camera.position.z, l = Math.hypot(a, b) || 1; if ((a * rig.dir.x + b * rig.dir.z) / l > 0.5 && d - (k === 'twin' ? 1.8 : 0) < m && !(o.hey > 0)) { m = d; best = [o, k]; } }); return best; },
    greet([o, k]) { const L = LINES[k], dark = AIR.night.value > 0.6, n = (used[k] = (used[k] ?? (o.v ?? 0)) + 1); o.hey = 4.6; who = o; left = 4.6; el.textContent = dark && NIGHT[k] && n % 3 === 0 ? NIGHT[k] : L[n % L.length]; el.hidden = false; api.place(); return el.textContent; },
    hush() { who = null; el.hidden = true; },
    place() { if (!who) return; head(who, 1.12).project(camera); const w = el.offsetWidth, h = el.offsetHeight, x = (p.x * 0.5 + 0.5) * innerWidth, y = (0.5 - p.y * 0.5) * innerHeight; if (p.z > 1 || x < -30 || x > innerWidth + 30 || y < 0 || y > innerHeight + 40) return api.hush(); const X = clamp(x - w / 2, 10, innerWidth - w - 10); el.style.transform = `translate(${X.toFixed(1)}px, ${clamp(y - h - 12, 64, innerHeight - h - 90).toFixed(1)}px)`; el.style.setProperty('--tip', `${clamp(x - X, 18, w - 18)}px`); },
    update(dt) { if (!who) return; if ((left -= dt) <= 0) return api.hush(); api.place(); },
    // 附近的人聲有多熱鬧（0 到 1）、從哪個方向來、是哪一群人
    voices() { let n = 0, x = 0, z = 0, top = 0, kind = ''; const far = rig.mode === 'look' ? Math.max(1, rig.span / 26) : 1, hear = (o, k, d) => { const w = 1 / (1 + (d / far / 9) ** 2); n += w; x += o.x * w; z += o.z * w; if (w > top) { top = w; kind = k; } }; each(70 * far, hear); for (const o of folk.list) if (o.vis && o.d < 70 * far) hear(o.pos, 'folk', o.d); /* 有名字的居民也在說話 */ return { n: clamp(n / 14), x: n ? x / n : 0, z: n ? z / n : 0, kind }; },
  };
  return api;
}
