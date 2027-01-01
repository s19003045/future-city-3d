// 畫質自己調：慢了就少畫一點；順了一陣子，再一級一級畫回來。畫回來又慢，就退回去、下次等久一倍再試。
// 降了也沒變快（螢幕本來就比較慢），就還原，休息一分鐘再看；休息的時候突然慢很多，馬上再降。
// 這裡不碰畫面：只吃每一格花了幾秒，用 set 通知要改成第幾級（0 最細）
export function makePace({ last = 3, set }) {
  const took = [];
  let lv = 0, acc = 0, rounds = 0, slow = 0, good = 0;
  let was = 0, climbed = false, need = 14, rest = 0, stuck = 0, held = false;
  const to = (n) => { lv = n; slow = good = 0; set(n); };
  return {
    ms: 0, get level() { return lv; }, get resting() { return rest > 0; },
    hold(n) { held = true; to(n); }, // 量速度、拍照的時候固定不動
    push(dt, seen = true) {
      took.push(dt); acc += dt;
      if (acc < 0.8 || took.length < 8) return;
      took.sort((a, b) => a - b);
      const ms = (this.ms = took[Math.floor(took.length * 0.65)] * 1000), sec = acc; // 三成五以上的格子都慢才算慢，偶爾卡一下不算
      acc = took.length = 0;
      if (held || rounds++ < 3 || !seen) return;
      rest = Math.max(0, rest - sec);
      if (rest && ms > stuck * 1.35 && ms > 24) rest = was = 0;
      slow = ms > 18.5 && ms < 900 ? slow + 1 : 0; // 視窗被蓋住時瀏覽器只給每秒一格，那不是慢
      if (slow >= 2 && lv < last && !rest) {
        // was 是上一次降級前的時間。中間順過，就表示那次有用，不拿來比
        if (was && ms < 22 && ms > was * 0.95) { rest = 60; stuck = ms; was = 0; climbed = false; return to(lv - 1); }
        if (climbed) need = Math.min(need * 2, 224);
        was = ms; climbed = false; return to(lv + 1);
      }
      if (ms < 17.4) { was = 0; if (lv > 0 && ++good > need) { climbed = true; to(lv - 1); } } else good = 0;
    },
  };
}
