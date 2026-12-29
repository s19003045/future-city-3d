// 量真實速度：在有顯示卡的瀏覽器打開應用，把整份貼進主控台。印出每個地方一格要幾毫秒
// 連續畫 40 格、最後才等顯示卡一次，和平常 CPU、顯示卡同時工作的情況一樣。視窗被蓋住也量得準
(async () => {
  const gl = app.renderer.getContext(), px = new Uint8Array(4), wait = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }, out = {};
  const flow = async (n = 40) => { for (let i = 0; i < 40; i++) app.tick(0.05, false); app.fresh = true; for (let i = 0; i < 4; i++) app.tick(0.016); wait(); const a = performance.now(); for (let i = 0; i < n; i++) { app.tick(0.016); gl.flush(); } wait(); const v = (performance.now() - a) / n; await new Promise((r) => setTimeout(r, 0)); return +v.toFixed(1); };
  app.still = true; app.level = 0; for (const p of app.PLACES) { app.view({ place: p.name }); out[`看 ${p.name}`] = await flow(); }
  for (const { name, walk: w } of app.PLACES) { app.setXray(false, true); app.rig.setMode('walk', { at: w.city ? app.toWorld(...w.at) : [w.at[0], app.height(w.at[0], w.at[2]), w.at[2]], yaw: w.yaw + (w.city ? app.YAW : 0), pitch: w.pitch }); out[`走 ${name}`] = await flow(); }
  app.still = false; console.table(out); return (window.speed = out);
})();
