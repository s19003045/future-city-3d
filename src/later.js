// 先讓人看到城市：還看不到的東西（房間裡面、遠方城裡的細節）晚一點再做
// later(f)：排隊，每一格畫面做一點；要用到的時候呼叫它，馬上做好。later(f, false)：不排隊，走近了才做
const line = [];
export const later = (make, queue = true) => {
  let value, done = false;
  const get = () => { if (!done) { done = true; const i = line.indexOf(get); if (i >= 0) line.splice(i, 1); value = make(); } return value; };
  get.done = () => done; if (queue) line.push(get); return get;
};
// 做幾毫秒就停，回傳還剩幾件
export const lateOn = (ms) => { const t = performance.now(); while (line.length && performance.now() - t < ms) line[0](); return line.length; };
export const finish = () => { while (line.length) line[0](); };
// 什麼都不做的積木：同一段程式只想要其中一半的時候用
export const mute = () => { const p = new Proxy({}, { get: (_, k) => (k === 'mt' ? 'toon' : k === 'at' ? (x, y, z, r, f) => { f(p); return p; } : () => p), set: () => true }); return p; };
