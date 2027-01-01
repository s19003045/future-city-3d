// 聲音：環境音和音效在瀏覽器裡現場合成，背景音樂是 public/music 裡的三首歌。第一次點畫面以後才開始，可以關，會記住
// 前半是樂器和音效（makeKit），後半決定現在在哪裡、該聽到什麼（makeSound）
import { clamp } from './kit.js';
import { SPIRE, height, river } from './land.js';
import { afarAt, MID, TOP, GAP, DECK, BAY, toWorld } from './plan.js';

function makeKit(ctx, o = {}) {
  let key = 0; const hz = (m) => 440 * 2 ** ((m + key - 69) / 12), N = ctx.sampleRate, slide = ctx.createConstantSource(); slide.offset.value = 0; slide.start(0); /* 一直響著的低音也跟著轉調 */ const drone = (s) => { slide.connect(s.detune); return s; }, tune = (k) => { if (k === key) return; key = k; slide.offset.setTargetAtTime(k * 100, ctx.currentTime, 0.15); };
  let sd = o.seed ?? 7; const R = (a = 1, b) => { sd = (sd * 16807) % 2147483647; const u = sd / 2147483647; return b === undefined ? u * a : a + u * (b - a); };
  const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, F = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.automationRate = b.Q.automationRate = 'k-rate'; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; };
  // 匯流排
  const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.004; lim.release.value = 0.18; const out = G(1, lim); lim.connect(ctx.destination);
  const eq = F('peaking', 1100, 0.65, out); eq.gain.value = 3; const bus = { music: G(1, eq), sfx: G(1, out), inn: G(1, out) }; bus.open = F('lowpass', 20000, 0.5, out); bus.amb = G(1, bus.open); // open：進屋時關到 900 Hz
  // 一顆殘響，大家共用
  const ir = ctx.createBuffer(2, N * (o.tail ?? 2.2), N); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < d.length; i++) { const u = i / d.length; lp += (R(-1, 1) - lp) * (0.75 - 0.6 * u); d[i] = i < 900 ? 0 : lp * (1 - u) ** 2.6; } } const rev = ctx.createConvolver(); rev.buffer = ir; rev.connect(G(0.55, out)); const wet = (v, from) => from.connect(G(v, rev));
  // 一份粉紅雜訊，頭尾接起來聽不出來
  const len = N * 6, pink = ctx.createBuffer(2, len, N); for (let c = 0; c < 2; c++) { const d = pink.getChannelData(c), x = N >> 1, t = new Float32Array(len + x); let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < t.length; i++) { const w = R(-1, 1); b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; t[i] = (b0 + b1 + b2 + w * 0.1848) * 0.16; } for (let i = 0; i < len; i++) { const k = Math.min(1, i / x); d[i] = i < x ? t[i] * Math.sqrt(k) + t[len + i] * Math.sqrt(1 - k) : t[i]; } }
  const noise = (to, rate = 1, t = 0, dur) => { const s = ctx.createBufferSource(); s.buffer = pink; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(t, R(5)); if (dur) s.stop(t + dur); return s; };
  const lfo = (f, amt, param) => { const l = ctx.createOscillator(); l.frequency.value = f; l.connect(G(amt)).connect(param); l.start(0); return l; };
  const env = (t, a, v, d) => { v = Math.max(v, 1e-6); const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(v * 0.001, t + a + d); g.gain.setValueAtTime(0, t + a + d + 0.01); return g; };
  const tone = (type, f, t, a, v, d, to) => { const s = ctx.createOscillator(), g = env(t, a, v, d); s.type = type; s.frequency.setValueAtTime(f, t); s.connect(g).connect(to); s.start(t); s.stop(t + a + d + 0.05); return s; };
  const pan = (p, to) => { const s = ctx.createStereoPanner(); s.pan.value = p; s.connect(to); return s; };

  // ---- 樂器 ----
  const I = {
    chord(ms, t, d, v, to) { const f = F('lowpass', 620, 0.4, to), g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 2.4); g.gain.setValueAtTime(v, t + d - 0.6); g.gain.linearRampToValueAtTime(0, t + d + 2.6); g.connect(f); f.frequency.setValueAtTime(480, t); f.frequency.linearRampToValueAtTime(980, t + d * 0.5); f.frequency.linearRampToValueAtTime(520, t + d + 2); const L = pan(-0.45, g), Q = pan(0.45, g); for (const m of ms) for (const [ty, c, k, w] of [['triangle', -5, 1.35, L], ['triangle', 5, 1.35, Q], ['sawtooth', 2, 0.22, g]]) { const s = ctx.createOscillator(); s.type = ty; s.frequency.value = hz(m); s.detune.value = c; s.connect(G(k, w)); s.start(t); s.stop(t + d + 2.7); } },
    pad(m, t, d, v, to) { I.chord([m], t, d, v, to); },
    wood(m, t, v, to) { const f = hz(m); tone('sine', f, t, 0.003, v, 1.1 * (330 / f) ** 0.4, to); tone('sine', f * 3.98, t, 0.002, v * 0.22, 0.22, to); tone('sine', f * 9.9, t, 0.001, v * 0.07, 0.05, to); },
    glass(m, t, v, to) { const f = hz(m), c = ctx.createOscillator(), w = ctx.createOscillator(), i = env(t, 0.002, f * 1.1, 0.9), g = env(t, 0.004, v, 2.8); c.frequency.value = f; w.frequency.value = f * 3.5; w.connect(i).connect(c.frequency); c.connect(g).connect(to); for (const s of [c, w]) { s.start(t); s.stop(t + 3); } },
    reed(m, t, d, v, to) { const f = hz(m), g = ctx.createGain(), l = ctx.createOscillator(), dep = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.13); g.gain.setTargetAtTime(v * 0.75, t + 0.13, 0.4); g.gain.setTargetAtTime(0, t + d, 0.12); g.connect(to); l.frequency.value = 4.6; dep.gain.setValueAtTime(0, t + 0.35); dep.gain.linearRampToValueAtTime(7, t + 0.9); l.connect(dep); for (const [ty, k, r] of [['triangle', 1, 1], ['sine', 0.18, 2]]) { const s = ctx.createOscillator(); s.type = ty; s.frequency.value = f * r; dep.connect(s.detune); s.connect(G(k, g)); s.start(t); s.stop(t + d + 0.9); } l.start(t); l.stop(t + d + 0.9); const bp = F('bandpass', f, 7, G(0.55, g)); noise(bp, 1, t, d + 0.8); },
    bass(m, t, d, v, to) { const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.5); g.gain.setTargetAtTime(0, t + d, 0.5); g.connect(to); for (const [r, k] of [[1, 1], [2, 0.45], [3, 0.16]]) { const s = ctx.createOscillator(); s.frequency.value = hz(m) * r; s.connect(G(k, g)); s.start(t); s.stop(t + d + 3); } },
  };
  // ---- 音樂：白天 D 利底亞、夜晚 B 多利安，用的是同一組音（A 大調的七個音），換的只有根音 ----
  const DAY = [[38, 57, 62, 64, 66], [38, 59, 64, 68, 71], [42, 57, 61, 64, 69], [35, 57, 61, 62, 66], [38, 57, 61, 64, 66], [40, 59, 64, 66, 68], [37, 57, 61, 64, 69], [38, 57, 62, 64, 69]], NIGHT = [[35, 57, 61, 62, 66], [35, 56, 59, 61, 64], [35, 57, 59, 61, 64], [42, 57, 61, 64, 66], [38, 57, 61, 64, 66], [40, 56, 59, 64, 66], [42, 59, 61, 66, 68], [35, 59, 61, 64, 66]];
  const DAY2 = [[45, 57, 61, 64, 69], [40, 59, 64, 68, 71], [42, 57, 61, 66, 69], [38, 57, 62, 66, 69], [35, 59, 62, 66, 69], [42, 61, 64, 66, 69], [38, 57, 62, 64, 68], [40, 59, 64, 66, 71]], NIGHT2 = [[42, 57, 61, 64, 66], [35, 59, 62, 66, 69], [38, 57, 62, 64, 69], [37, 56, 61, 64, 68], [35, 57, 62, 64, 66], [40, 59, 62, 66, 68], [42, 57, 61, 64, 69], [35, 59, 61, 66, 69]];
  // 主題「種子」：A4 B4 D5 F#5 E5。平常停在 E（懸著），接上最後一段環那天才落到 D
  const SEED = [[69, 0, 1], [71, 1, 1], [74, 2, 2], [78, 4, 1.5], [76, 5.5, 2.5]], SEED2 = [[69, 0, 1.5], [74, 1.5, 0.5], [73, 2, 1], [71, 3, 1], [69, 4, 1.5], [76, 5.5, 2.5]], SEED3 = [[66, 0, 2], [69, 2, 1], [71, 3, 1], [78, 4, 2], [76, 6, 2]];
  // nth：第幾首。單數首不吹主題，只留一次輕輕的變奏；兩組和弦輪流。mix 是每種樂器的音量，走到哪裡就跟著變
  function song(t0, { night = 0, layer = {}, to = bus.music, home = false, nth = 0 } = {}) { const beat = 60 / (night ? 54 : 66), bar = beat * 4, C = [night ? NIGHT : DAY, night ? NIGHT2 : DAY2][nth % 3 === 1 ? 1 : 0], V = {}, L = { pad: 1, bass: 1, wood: night ? 0.35 : 1, glass: night ? 1 : 0.4, reed: 1, ...layer }, m = G(1, to); wet(0.32, m); for (const k in L) V[k] = G(L[k], m); const west = pan(-0.25, V.wood), east = pan(0.35, V.glass), scale = [57, 59, 62, 64, 66, 69, 71, 74, 76, 78];
    C.forEach(([b, ...p], i) => { const t = t0 + i * 2 * bar, d = 2 * bar; I.chord(p, t, d, 0.03, V.pad); I.bass(b, t, d, 0.075, V.bass);
      // 木琴：在和弦音裡慢慢走，每小節 2–4 個音，第 4、8 個和弦留白
      if (i % 4 !== 3) { let k = 4 + Math.floor(R(3)); for (let e = 0; e < 16; e++) { if (R() > (e % 4 === 0 ? 0.6 : e % 2 === 0 ? 0.34 : 0.14)) continue; k = Math.max(1, Math.min(9, k + Math.floor(R(-2, 3)))); I.wood(scale[k], t + (e / 2) * beat + R(-0.012, 0.012), 0.075 + R(0.03), west); } }
      if (i % 2 === 1) for (let j = 0; j < 3; j++) I.glass(p[(j * 2) % 4] + 24, t + (1 + j * 1.5) * beat, 0.016, east); });
    const sing = (S, at, v) => S.forEach(([n, b, d]) => I.reed(n, t0 + at * 2 * bar + b * beat, d * beat * 0.92, v, V.reed)); if (nth % 2) sing(SEED3, 5, 0.034); else { sing(SEED, 2, 0.05); sing(nth % 4 ? SEED2 : SEED, 5, 0.05); if (home) I.reed(74, t0 + 7 * 2 * bar, 5 * beat, 0.05, V.reed); } return { d: 16 * bar, V }; }

  // ---- 環境底聲（一直響的）：回傳音量旋鈕 ----
  const bed = { // 每個都已經把濾波後的大小調到差不多，g 是建議的相對增益
    wind(g, to = bus.amb) { const v = G(g, to), f = F('lowpass', 420, 0.6, v), hp = F('highpass', 90, 0.5, f); noise(hp, 0.7); lfo(0.07, g * 0.35, v.gain); lfo(0.11, 150, f.frequency); return v; },
    leaves(g, to = bus.amb) { const v = G(g, to), f = F('bandpass', 3400, 0.5, v); noise(f, 1.1); lfo(0.09, g * 0.5, v.gain); lfo(0.23, g * 0.22, v.gain); return v; },
    river(g, to = bus.amb) { const v = G(g, to); for (const [f, q, r, l] of [[520, 0.9, 1, 0.31], [1250, 1.4, 0.83, 0.47], [2300, 1.1, 1.13, 0.73]]) { const h = G(0.6, v), b = F('bandpass', f, q, h); noise(b, r); lfo(l, 0.2, h.gain); lfo(l * 3.3, f * 0.12, b.frequency); } return v; },
    falls(g, to = bus.amb) { const v = G(g, to), a = F('lowpass', 1500, 0.3, v), h = F('highpass', 110, 0.4, a); noise(h, 0.9); lfo(0.4, g * 0.06, v.gain); return v; },
    beam(g, to = bus.amb) { const v = G(g, to); for (const [m, k, d] of [[38, 1, 0], [38, 0.8, 5], [45, 0.5, -3], [50, 0.42, 3], [57, 0.16, 0], [62, 0.07, 4]]) { const s = drone(ctx.createOscillator()); s.frequency.value = hz(m); s.detune.value = d; s.connect(G(k * 0.25, v)); s.start(0); } lfo(0.27, g * 0.18, v.gain); return v; },
    room(g, to = bus.inn) { const v = G(g, to), f = F('lowpass', 260, 0.4, v); noise(f, 0.6); const s = drone(ctx.createOscillator()); s.frequency.value = hz(50); s.connect(G(0.012, v)); s.start(0); return v; },
    cricket(g, to = bus.amb) { const v = G(g, to); for (const [f, r, p] of [[4350, 14.5, -0.6], [4720, 13.1, 0.55], [3980, 15.7, 0.1]]) { const s = ctx.createOscillator(), a = G(0, pan(p, v)), sl = G(0.5, a); s.frequency.value = f; s.connect(sl); const q = ctx.createOscillator(); q.type = 'sine'; q.frequency.value = r; q.connect(G(0.5)).connect(a.gain); a.gain.value = 0.5; lfo(0.21 + p * 0.07, 0.5, sl.gain); s.start(0); q.start(0); } return v; },
    // 花瓣互相摩擦：絨布的聲音，跟著開合的快慢出現
    velvet(g, to = bus.amb) { const v = G(g, to), f = F('bandpass', 760, 0.7, v), h = F('highpass', 260, 0.4, f); noise(h, 0.8); lfo(0.9, g * 0.35, v.gain); lfo(0.31, 260, f.frequency); return v; },
    // 屋裡的細水
    trickle(g, to = bus.inn) { const v = G(g, to); for (const [f, l, p] of [[1500, 1.9, -0.5], [2350, 2.7, 0.4], [3300, 3.7, 0]]) { const h = G(0.5, pan(p, v)), b = F('bandpass', f, 6, h); noise(b, 0.9); lfo(l, 0.4, h.gain); lfo(l * 0.37, f * 0.2, b.frequency); } return v; },
    // 大東西慢慢移動：外罩滑開、吊著的那一段環
    gear(g, to = bus.amb) { const v = G(g, to), f = F('lowpass', 210, 0.8, v); noise(f, 0.5); for (const [m, k] of [[38, 0.16], [45, 0.12], [50, 0.1], [57, 0.06]]) { const s = drone(ctx.createOscillator()); s.type = 'triangle'; s.frequency.value = hz(m); s.connect(G(k, v)); s.start(0); } lfo(3.1, g * 0.12, v.gain); return v; },
    // 露珠車貼著藤滑下去
    glide(g, to = bus.amb) { const v = G(g, to), f = F('bandpass', 620, 1.1, v); noise(f, 0.9); lfo(0.4, 220, f.frequency); const s = drone(ctx.createOscillator()); s.frequency.value = hz(62); lfo(0.4, 6, s.frequency); s.connect(G(0.05, v)); s.start(0); return v; },
    // 三座城各有各的空氣：冰藏城是高高的風，潮城是一陣一陣的浪，砂光城是乾乾的風
    gale(g, to = bus.amb) { const v = G(g, to); for (const [f, q, l, p] of [[610, 5, 0.083, -0.5], [930, 7, 0.061, 0.5]]) { const h = G(0.6, pan(p, v)), b = F('bandpass', f, q, h); noise(b, 0.9); lfo(l, 0.45, h.gain); lfo(l * 1.7, f * 0.16, b.frequency); } return v; },
    surf(g, to = bus.amb) { const v = G(g, to); for (const [f, l, p] of [[620, 0.11, -0.45], [980, 0.083, 0.45]]) { const h = G(0.5, pan(p, v)), b = F('lowpass', f, 0.4, h); noise(b, 0.85); lfo(l, 0.42, h.gain); lfo(l, f * 0.4, b.frequency); const s = G(0.16, h), c = F('bandpass', 2900, 0.55, s); noise(c, 1); lfo(l, 0.14, s.gain); /* 浪尖打碎的沙沙聲 */ } return v; },
    dry(g, to = bus.amb) { const v = G(g, to), h = G(0.6, v), b = F('bandpass', 760, 0.9, h); noise(b, 0.75); lfo(0.097, 0.34, h.gain); lfo(0.053, 240, b.frequency); const s = G(0.25, v), c = F('highpass', 4200, 0.5, s); noise(c, 1.2); lfo(0.131, 0.2, s.gain); return v; },
    rain(g, to = bus.amb) { const v = G(g, to), a = F('highpass', 900, 0.4, v), b = F('lowpass', 7500, 0.4, a); noise(b, 1.25); lfo(0.17, g * 0.12, v.gain); return v; },
  };
  // ---- 一次一聲的 ----
  const one = {
    bird(t, g, to = bus.amb, base = 2900) { const n = 2 + Math.floor(R(4)); let u = t; for (let i = 0; i < n; i++) { const d = R(0.06, 0.15), f = base * R(0.85, 1.25), s = tone('sine', f, u, 0.012, g * R(0.6, 1), d, to); s.frequency.exponentialRampToValueAtTime(f * R(0.75, 1.4), u + d); u += d + R(0.04, 0.12); } return u - t; },
    // 遠處的貓頭鷹；黃昏回家的鳥，一群一群越飛越低
    owl(t, g, to = bus.amb) { for (const [d, f, l] of [[0, 392, 0.22], [0.42, 370, 0.7]]) { const e = env(t + d, 0.07, g, l); e.connect(to); wet(0.8, e); const s = ctx.createOscillator(); s.frequency.setValueAtTime(f, t + d); s.frequency.linearRampToValueAtTime(f * 0.93, t + d + l); s.connect(e); s.start(t + d); s.stop(t + d + l + 0.2); } },
    // 遠處有人說話：聽得出是人、聽不出在說什麼。兩個共鳴點決定是哪個母音，音高決定是大人還是小孩
    babble(t, g, to = bus.amb, kid = false) { const n = 2 + Math.floor(R(5)), base = kid ? R(250, 330) : R() > 0.5 ? R(105, 140) : R(180, 225); let u = t; for (let i = 0; i < n; i++) { const d = R(0.09, 0.2), [a, c] = [[700, 1150], [480, 1750], [330, 2050], [520, 900], [600, 1400]][Math.floor(R(5))], k = kid ? 1.2 : 1, e = ctx.createGain(), s = ctx.createOscillator(), f = base * R(0.9, 1.14) * (i === n - 1 ? 0.9 : 1); e.gain.setValueAtTime(0, u); e.gain.linearRampToValueAtTime(g * R(0.6, 1), u + d * 0.3); e.gain.linearRampToValueAtTime(0, u + d); e.connect(to); s.type = 'sawtooth'; s.frequency.setValueAtTime(f * 1.05, u); s.frequency.linearRampToValueAtTime(f * 0.95, u + d); for (const [q, w, z] of [[a * k, 1, 6], [c * k, 0.45, 9]]) s.connect(F('bandpass', q, z, G(w, e))); s.start(u); s.stop(u + d + 0.02); u += d + R(0.015, 0.07); } return u - t; },
    giggle(t, g, to = bus.amb) { const f = R(420, 560); for (let i = 0; i < 5; i++) { const u = t + i * 0.115, e = env(u, 0.015, g * (1 - i * 0.14), 0.07), s = ctx.createOscillator(); s.type = 'triangle'; s.frequency.setValueAtTime(f * (1.16 - i * 0.05), u); s.frequency.linearRampToValueAtTime(f * (0.98 - i * 0.05), u + 0.08); s.connect(F('bandpass', 980, 1.1, e)); e.connect(to); s.start(u); s.stop(u + 0.12); } },
    gull(t, g, to = bus.amb) { for (let i = 0; i < 2 + Math.floor(R(3)); i++) { const u = t + i * R(0.34, 0.42), e = env(u, 0.04, g * (1 - i * 0.16), 0.26), s = ctx.createOscillator(); s.type = 'triangle'; s.frequency.setValueAtTime(820, u); s.frequency.linearRampToValueAtTime(1180, u + 0.08); s.frequency.exponentialRampToValueAtTime(690, u + 0.3); s.connect(e).connect(to); wet(0.3, e); s.start(u); s.stop(u + 0.4); } },
    drum(t, g, to = bus.amb) { for (const [d, k] of [[0, 1], [0.36, 0.5], [0.54, 0.7], [0.9, 0.45]]) { tone('sine', 168, t + d, 0.004, g * k, 0.2, to).frequency.exponentialRampToValueAtTime(92, t + d + 0.12); const e = env(t + d, 0.002, g * k * 0.3, 0.04); noise(F('bandpass', 1400, 1, e), 1, t + d, 0.07); e.connect(to); } },
    flock(t, g, to = bus.amb) { const P = pan(R(-0.8, 0.8), to), e = P.pan.value; P.pan.linearRampToValueAtTime(-e, t + 4); for (let i = 0; i < 9; i++) one.bird(t + R(0, 3.4), g * R(0.4, 1), P, 2300 - i * 60); },
    drop(t, g, to = bus.inn, m) { const f = hz(m ?? [74, 76, 78, 81, 83, 86][Math.floor(R(6))]), s = tone('sine', f * 0.72, t, 0.002, g, 0.16, to); s.frequency.exponentialRampToValueAtTime(f, t + 0.045); },
    step(t, g, kind, to = bus.sfx) { const [f, q, d, th] = { grass: [2600, 0.6, 0.11, 0.25], wood: [420, 1.6, 0.09, 1], stone: [1300, 0.9, 0.055, 0.5], deck: [760, 3, 0.12, 0.7], snow: [3100, 0.8, 0.1, 0.12], sand: [1050, 0.5, 0.2, 0.1] }[kind], e = env(t, 0.004, g, d); noise(F('bandpass', f * R(0.9, 1.1), q, e), 1, t, d + 0.1); e.connect(to); tone('sine', (kind === 'deck' ? 190 : 95) * R(0.94, 1.06), t, 0.003, g * 0.5 * th, 0.08, to).frequency.exponentialRampToValueAtTime(60, t + 0.08);
      if (kind === 'snow') { const c = env(t + 0.07, 0.02, g * 0.9, 0.12); noise(F('bandpass', 1500 * R(0.9, 1.1), 3.2, c), 1, t + 0.07, 0.2); c.connect(to); } /* 雪：先踩破，再嘎吱壓實 */ if (kind === 'wood') tone('triangle', 640 * R(0.92, 1.08), t, 0.002, g * 0.3, 0.06, to); },
    tick(t, g, to = bus.sfx) { tone('sine', hz(81), t, 0.002, g, 0.07, to); tone('sine', hz(81) * 2.76, t, 0.001, g * 0.25, 0.03, to); },
    pair(t, g, up, to = bus.sfx) { const [a, b] = up ? [74, 81] : [81, 74]; I.wood(a, t, g, to); I.wood(b, t + 0.085, g * 0.85, to); },
    whoosh(t, d, g, to = bus.sfx) { const e = ctx.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + d * 0.45); e.gain.linearRampToValueAtTime(0, t + d); const b = F('bandpass', 260, 0.8, e); b.frequency.setValueAtTime(240, t); b.frequency.exponentialRampToValueAtTime(1100, t + d * 0.45); b.frequency.exponentialRampToValueAtTime(300, t + d); noise(b, 1, t, d); e.connect(to); },
    lens(t, g, to = bus.sfx) { [62, 69, 74, 76, 81].forEach((m, i) => I.glass(m, t + i * 0.05, g * (1 - i * 0.12), to)); },
    latch(t, g, to = bus.sfx) { for (const [dt, k] of [[0, 0.7], [0.11, 1]]) { const e = env(t + dt, 0.001, g * k, 0.05); noise(F('bandpass', 2100, 2.2, e), 1.3, t + dt, 0.1); e.connect(to); for (const [f, v, d] of [[147, 0.9, 0.5], [392, 0.4, 0.35], [871, 0.22, 0.3], [1510, 0.1, 0.18]]) tone('sine', f, t + dt, 0.001, g * k * v, d, to); } const e = env(t + 0.3, 0.05, g * 0.35, 0.9); noise(F('bandpass', 3000, 0.6, e), 1, t + 0.3, 1.1); e.connect(to); /* 密封圈洩氣 */ },
    train(t, g, to = bus.amb) { const e = ctx.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + 3); e.gain.linearRampToValueAtTime(0, t + 7); const b = F('bandpass', 340, 0.7, e); noise(b, 0.8, t, 7); const s = ctx.createOscillator(); s.type = 'triangle'; s.frequency.setValueAtTime(hz(50), t); s.frequency.linearRampToValueAtTime(hz(50) * 0.94, t + 7); s.connect(G(0.16, e)); s.start(t); s.stop(t + 7); e.connect(to); },
    whale(t, g, to = bus.amb) { const f0 = R(92, 124), d = R(2.6, 3.8), e = ctx.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + 0.5); e.gain.setValueAtTime(g, t + d * 0.6); e.gain.linearRampToValueAtTime(0, t + d); e.connect(to); wet(0.8, e); const l = ctx.createOscillator(), dep = G(3); l.frequency.value = 5.2; l.connect(dep); l.start(t); l.stop(t + d); for (const [r, k] of [[1, 1], [2, 0.34], [3, 0.12]]) { const s = ctx.createOscillator(); s.frequency.setValueAtTime(f0 * r, t); s.frequency.exponentialRampToValueAtTime(f0 * r * 1.62, t + d * 0.42); s.frequency.exponentialRampToValueAtTime(f0 * r * 0.84, t + d); dep.connect(s.detune); s.connect(G(k, e)); s.start(t); s.stop(t + d + 0.05); } },
    clink(t, g, to = bus.amb) { const f = R(1700, 2900); tone('sine', f, t, 0.001, g, 0.22, to); tone('sine', f * 2.71, t, 0.001, g * 0.4, 0.09, to); },
    // 走路的山踩下一步：很低的一聲，再來是樹葉抖一抖
    tread(t, g, to = bus.amb) {
      tone('sine', 74, t, 0.02, g * 0.4, 0.9, to).frequency.exponentialRampToValueAtTime(30, t + 0.7); // 低音少一點，才不會把歌壓下去
      const e = env(t, 0.02, g * 0.5, 0.42); noise(F('bandpass', 290, 0.8, e), 1.2, t, 0.7); e.connect(to); // 土和木頭的聲音，手機喇叭也聽得到
      for (const [f, d] of [[228, 0.06], [311, 0.2]]) tone('triangle', f, t + d, 0.03, g * 0.1, 0.34, to).frequency.exponentialRampToValueAtTime(f * 0.8, t + d + 0.3);
      one.whoosh(t + 0.25, 1.9, g * 0.3, to); },
    // 山自己的聲音：像很慢的號角
    moan(t, g, to = bus.sfx) { const e = ctx.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + 1.1); e.gain.setValueAtTime(g, t + 2.6); e.gain.linearRampToValueAtTime(0, t + 5); e.connect(to); wet(0.8, e); for (const [f, k] of [[hz(38), 1], [hz(45), 0.55], [hz(50), 0.3], [hz(57), 0.1]]) { const s = ctx.createOscillator(), a = G(k, e); s.type = 'triangle'; s.frequency.setValueAtTime(f * 0.94, t); s.frequency.linearRampToValueAtTime(f, t + 1.4); s.connect(a); s.start(t); s.stop(t + 5.1); } },
    // 一群人一起「哇」
    wow(t, g, to = bus.amb) {
      for (let i = 0; i < 7; i++) {
        const u = t + R(0, 0.3), d = R(0.8, 1.3), kid = i % 3 === 0, f = kid ? R(290, 360) : R(130, 230), e = ctx.createGain(), s = ctx.createOscillator();
        e.gain.setValueAtTime(0, u); e.gain.linearRampToValueAtTime(g * R(0.6, 1), u + d * 0.35); e.gain.linearRampToValueAtTime(0, u + d); e.connect(to);
        s.type = 'sawtooth'; s.frequency.setValueAtTime(f * 0.88, u); s.frequency.linearRampToValueAtTime(f * 1.22, u + d * 0.4); s.frequency.linearRampToValueAtTime(f * 0.92, u + d);
        for (const [q, w] of [[kid ? 900 : 760, 1], [kid ? 1400 : 1180, 0.5]]) s.connect(F('bandpass', q, 5, G(w, e)));
        s.start(u); s.stop(u + d + 0.05);
      }
    },
    // 翻一頁紙
    page(t, g, to = bus.sfx) { for (const [dt, f, d] of [[0, 2600, 0.16], [0.14, 3600, 0.1]]) { const e = env(t + dt, 0.03, g, d); noise(F('bandpass', f, 0.7, e), 1, t + dt, d + 0.1); e.connect(to); } },
    pat(t, g, to = bus.amb) { const e = env(t, 0.004, g, 0.1); noise(F('lowpass', 520, 0.7, e), 0.8, t, 0.2); e.connect(to); tone('sine', 110, t, 0.003, g * 0.5, 0.09, to).frequency.exponentialRampToValueAtTime(62, t + 0.09); },
  };
  return { ctx, tune, bus, out, bed, one, I, song, wet, G, F, R, hz, pan, lim };
}

const HOIST = toWorld(Math.sin(GAP.a) * TOP.R, TOP.y, Math.cos(GAP.a) * TOP.R), FALLS = [[-58, -20, -418, 90], ...[1.5, 13.42, 6.5, 10.5].map((i) => [...toWorld(Math.sin(i * BAY) * 66, 12, Math.cos(i * BAY) * 66), 24])], PAIR = { ice: [81, 85], sand: [74, 78], tide: [69, 73], home: [62, 74] };
const KEY = 'future-city-sound';

// 背景音樂：白天、黃昏、夜晚各一首錄好的歌（用 Suno 做的），放完停一下再放。開了聲音才載入，邊放邊載
// 檔案拿不到就回報 bad，改由程式即時彈奏（makeKit 的 song）
const BLANK = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=', LIFT = { day: 127.5 }; // 白天那首在這一秒升半音
function makeTape(kit, ended) {
  const el = new Audio(), bad = new Set(), mark = {}, T = { el, bad, id: null, v: 0, to: 0, sec: 1, on: false }; el.preload = 'auto'; let g = null, last = 0;
  // 直接點開檔案（file:）時，瀏覽器不准把音檔接進混音器，只能調它自己的音量
  if (location.protocol !== 'file:') { g = kit.G(0, kit.out); kit.ctx.createMediaElementSource(el).connect(g); }
  const over = (sec) => { if (!T.on) return; T.on = false; T.v = 0; ended(sec); }, go = () => el.play().catch((e) => { if (e.name === 'NotAllowedError') over(1); else if (e.name !== 'AbortError') fail(); }), fail = () => { if (!T.on) return; bad.add(T.id); over(0.5); };
  el.onended = () => { mark[T.id] = 0; over(kit.R(12, 20)); }; el.onloadedmetadata = () => { if (T.on && mark[T.id] > 8 && mark[T.id] < el.duration - 25) el.currentTime = mark[T.id]; }; /* 回到同一個時段，從上次停的地方接著放 */ el.onerror = fail;
  T.bless = () => { if (T.on) return; el.src = BLANK; el.play().catch(() => {}); }; // 手機要在手指碰到畫面的當下先播過一次，之後才准自己換歌
  T.play = (id, sec = 1.5) => { T.id = id; T.on = true; T.v = 0; T.to = 1; T.sec = sec; el.src = `music/${id}.mp3`; go(); };
  T.node = g; T.mute = () => { if (!g) el.volume = 0; };
  T.fade = (sec) => { T.to = 0; T.sec = sec; };
  T.hold = (v) => { if (!T.on) return; if (v) el.pause(); else go(); };
  T.update = (t, level) => { const dt = Math.min(0.5, Math.max(0, t - last)); last = t; if (!T.on) { kit.tune(0); return; } T.v = T.to > T.v ? Math.min(1, T.v + dt / T.sec) : Math.max(T.to, T.v - dt / T.sec); const v = T.v * T.v * level; if (g) g.gain.setTargetAtTime(v, t, 0.06); else el.volume = clamp(v); kit.tune(el.currentTime >= (LIFT[T.id] ?? 1e9) ? 1 : 0); if (!T.to && !T.v) { mark[T.id] = el.currentTime; el.pause(); T.on = false; } };
  return T;
}

export function makeSound({ hill, chat, camera, rig, hour, night, joined, inside, spot, voyage, sisters, raining, button, spire, car }) {
  let on = true, kit = null, ctl = null, tape = null, part = null, sg = null, mix = null, nth = 0, last = null, docked = [], nextSong = 0, songEnd = 0, quiet = 0, wasNight = 0, wasEve = false, wasJoined = false, foot = 0, frame = 0, known = [], duck = false, born = -1e9, rest = 0, crowd = 0, hushed = 0; const wait = {}, stat = { cues: {}, songs: 0, lv: {} }, p = camera.position; try { on = localStorage.getItem(KEY) !== '0'; } catch { on = true; }
  const paint = () => { button.setAttribute('aria-pressed', on && !!kit); button.querySelector('span').textContent = !on ? '聲音關' : kit ? '聲音開' : '開聲音'; }; paint();
  const now = () => kit.ctx.currentTime, count = (n) => (stat.cues[n] = (stat.cues[n] ?? 0) + 1);
  const start = () => { if (!on || kit) return; const AC = window.AudioContext ?? window.webkitAudioContext; if (!AC) return; const ctx = new AC({ latencyHint: 'playback' }); kit = makeKit(ctx, { seed: 1 + Math.floor(Math.random() * 9999), tail: matchMedia('(pointer: coarse)').matches ? 1.1 : 2.2 }); const { bus, bed, G, out } = kit; out.gain.setValueAtTime(0, 0); out.gain.linearRampToValueAtTime(1, ctx.currentTime + 2.5); bus.music.gain.value = 0.5; ctl = {}; for (const [n, g, inn] of [['wind', 0.07], ['leaves', 0.062], ['river', 0.1], ['falls', 0.066], ['beam', 0.09], ['cricket', 0.023], ['rain', 0.05], ['room', 0.07, 1], ['velvet', 0.24], ['trickle', 0.085, 1], ['gear', 0.13], ['glide', 0.1], ['gale', 0.09], ['surf', 0.1], ['dry', 0.085]]) { const to = inn ? bus.inn : bus.amb, w = /falls|river|beam|gear/.test(n) ? kit.pan(0, to) : null; ctl[n] = G(0, w ?? to); ctl[n].side = w; bed[n](g, ctl[n]); } nextSong = ctx.currentTime + 6; tape = makeTape(kit, (sec) => { songEnd = now(); nextSong = Math.max(songEnd + sec, quiet); }); tape.bless(); part = hour(); wasNight = night() > 0.5 ? 1 : 0; wasJoined = joined(); ctx.resume?.(); born = performance.now(); paint(); };
  const wake = () => { start(); if (kit && on && kit.ctx.state !== 'running') kit.ctx.resume(); }; for (const e of ['pointerup', 'touchend', 'keydown']) addEventListener(e, wake);
  document.addEventListener('visibilitychange', () => { if (!kit) return; tape.hold(document.hidden || !on); if (document.hidden) kit.ctx.suspend(); else if (on) kit.ctx.resume(); });
  const set = (v) => { if (!v && performance.now() - born < 700) return; /* 第一下就按到開關：剛打開，不要又關掉 */ on = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* 不能記就算了 */ } paint(); if (!v && kit) { const t = now(), g = kit.out.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, 0.12); tape.mute(); setTimeout(() => { if (on) return; kit.ctx.suspend(); tape.hold(true); }, 600); } else if (v) { if (!kit) start(); else { tape.hold(false); kit.ctx.resume(); const t = now(); kit.out.gain.cancelScheduledValues(t); kit.out.gain.setTargetAtTime(1, t, 0.4); } } }; button.onclick = () => set(!on);
  const live = () => kit && on && kit.ctx.state === 'running', still = (t, sec) => { if (sg) { sg.gain.setTargetAtTime(0, t, sec / 2.5); sg = null; } if (tape.on) tape.fade(sec); songEnd = t + sec; }; // 音樂收掉
  const pan3 = (x, z) => { const a = x - p.x, b = z - p.z, m = Math.hypot(a, b) || 1; return clamp((a * -rig.dir.z + b * rig.dir.x) / m, -1, 1) * 0.8; };
  const motif = (o) => { let h = 7; for (const c of o.name) h = (h * 31 + c.codePointAt(0)) >>> 0; const S = [62, 64, 66, 69, 71, 74, 76]; return { n: [S[h % 7], S[(h >> 5) % 7], S[(h >> 9) % 7]], v: /girl|boy/.test(o.look ?? '') ? 'glass' : /elder|granny|river/.test(o.look ?? '') ? 'reed' : 'wood' }; };
  const sing = (m, t, g, to) => m.n.forEach((n, i) => { const u = t + i * 0.19; if (m.v === 'reed') kit.I.reed(n, u, 0.3, g * 0.5, to); else kit.I[m.v](m.v === 'glass' ? n + 12 : n, u, g * (m.v === 'glass' ? 0.4 : 1), to); });
  const quietFor = (t, sec) => (hushed = t + sec); // 歌退後幾秒，讓小聲的東西聽得到
  const CUE = {
    tick: (t) => kit.one.tick(t, 0.1), map: (t, v) => kit.one.pair(t, 0.12, v), mode: (t, m) => kit.I.wood({ look: 74, walk: 66, fly: 81 }[m] ?? 74, t, 0.14, kit.bus.sfx), no: (t) => { kit.I.wood(62, t, 0.12, kit.bus.sfx); kit.I.wood(62, t + 0.12, 0.1, kit.bus.sfx); }, lens: (t) => kit.one.lens(t, 0.05), whoosh: (t, d) => kit.one.whoosh(t, d ?? 1.7, 0.1), step: (t, k) => kit.one.step(t, 0.26, k),
    // 跟遠處的小小人打招呼：兩個音，再加他回的一小句
    hi: (t, o) => { const w = kit.pan(pan3(o.x, o.z), kit.bus.sfx), n = [62, 64, 66, 69, 71][(o.v ?? 0) % 5]; kit.I.wood(n + 12, t, 0.1, w); kit.I.wood(n + 19, t + 0.11, 0.08, w); if ((o.s ?? 1) < 0.85) kit.one.giggle(t + 0.25, 0.13, w); else kit.one.babble(t + 0.25, 0.3, w, false); },
    say: (t, o) => { const m = motif(o); sing(m, t, 0.13, kit.bus.sfx); if (!known.some((k) => k.name === o.name)) known = [...known.slice(-11), { name: o.name, ...m }]; },
    // 開場四句，一句一個主題音
    seed: (t, i) => { if (!tape.on && !sg) nextSong = Math.max(nextSong, t + (i === 3 ? 6 : 9)); /* 開場的四個音先說完，再放音樂 */ const [n, d] = [[69, 1.5], [71, 1.5], [74, 2], [78, 2.4]][i] ?? [76, 3]; const m = kit.G(1, kit.bus.sfx); kit.wet(0.5, m); kit.I.reed(n, t, d, 0.045, m); kit.I.wood(n - 12, t, 0.063, m); kit.I.glass(n + 12, t + 0.1, 0.013, m); if (i === 3) { kit.I.reed(76, t + 2.5, 3, 0.038, m); kit.I.chord([50, 57, 62, 66], t + 2.3, 3, 0.02, m); } },
    lift: (t, v) => { [62, 66, 69, 74, 78].forEach((n, i) => kit.I.wood(v < 0 ? 140 - n : n, t + i * 0.13, 0.07, kit.bus.sfx)); kit.one.whoosh(t, 1.3, 0.05); },
    slip: (t) => { kit.one.drop(t, 0.12, kit.bus.sfx, 74); kit.one.whoosh(t + 0.2, 2.6, 0.08); [81, 78, 74, 69, 66, 62].forEach((n, i) => kit.I.glass(n, t + 0.3 + i * 0.16, 0.03, kit.bus.sfx)); },
    // 船靠上碼頭：軟軟地碰一下，再叫一聲
    dock: (t, o) => { const w = kit.pan(o.side, kit.bus.sfx); kit.one.pat(t, 0.2 * o.g, w); kit.one.pat(t + 0.3, 0.12 * o.g, w); PAIR[o.id].forEach((n, i) => kit.I.wood(n, t + 0.7 + i * 0.22, 0.12 * o.g, w)); kit.one.whale(t + 1.3, 0.05 * o.g, w); },
    plant: (t) => { for (let i = 0; i < 4; i++) kit.one.pat(t + i * 0.42, 0.16, kit.bus.sfx); [62, 66, 69, 74, 78].forEach((n, i) => kit.I.wood(n, t + 1.7 + i * 0.22, 0.12, kit.bus.sfx)); },
    table: (t) => { for (let i = 0; i < 7; i++) kit.one.clink(t + 0.3 + i * 0.31 + Math.random() * 0.2, 0.05, kit.bus.sfx); kit.I.chord([57, 62, 66, 69], t, 4, 0.03, kit.bus.sfx); }, soup: (t) => [0, 0.16, 0.3].forEach((d) => kit.one.drop(t + d, 0.1, kit.bus.sfx)), bowl: (t) => { kit.one.clink(t, 0.09, kit.bus.sfx); kit.one.clink(t + 0.18, 0.07, kit.bus.sfx); }, warm: (t) => { kit.I.chord([62, 66, 69, 74], t, 2.4, 0.04, kit.bus.sfx); kit.I.glass(86, t + 0.3, 0.03, kit.bus.sfx); },
    send: (t) => { [62, 69, 74, 78, 81, 86].forEach((n, i) => kit.I.glass(n, t + i * 0.13, 0.05, kit.bus.sfx)); kit.one.whoosh(t + 0.5, 3, 0.09); }, far: (t, id) => call(t, id, 0.09), back: (t, id) => { call(t, id, 0.06); [86, 81, 78, 74].forEach((n, i) => kit.I.glass(n, t + 0.5 + i * 0.13, 0.045, kit.bus.sfx)); }, board: (t) => { kit.one.whale(t + 0.3, 0.07, kit.bus.sfx); [50, 57, 62].forEach((n, i) => kit.I.wood(n, t + i * 0.2, 0.12, kit.bus.sfx)); },
    // 走路的山、撒種子、三座城的固定時刻
    tread: (t, o) => kit.one.tread(t, o.g, kit.pan(o.side, kit.bus.amb)), hill: (t, g) => kit.one.moan(t + 0.2, 0.1 * g), sow: (t) => { kit.one.whoosh(t, 2.2, 0.06); [69, 74, 76, 81, 78, 86].forEach((n, i) => kit.I.wood(n, t + 0.25 + i * 0.17, 0.08, kit.bus.sfx)); },
    marvel: (t, o) => { const w = kit.pan(o.side, kit.bus.amb), g = o.g * (o.id === 'sand' ? 2.3 : 1); /* 走環境音軌，在屋子裡聽起來就會悶悶的 */ if (o.near) kit.one.wow(t + { ice: 8.3, tide: 2.6, sand: 10 }[o.id], 0.05 * o.near, kit.bus.amb); kit.wet(0.7, w); if (o.id === 'ice') { [62, 66, 69, 74, 78, 81, 86, 90, 93, 98].forEach((n, i) => kit.I.glass(n, t + 0.6 + i * 0.72, 0.06 * g, w)); kit.I.chord([74, 78, 81, 86], t + 8.2, 7, 0.035 * g, w); } else if (o.id === 'tide') { kit.one.whale(t + 0.2, 0.12 * g, w); kit.one.whoosh(t + 0.6, 2.4, 0.16 * g, w); kit.one.whale(t + 4.6, 0.08 * g, w); for (let i = 0; i < 4; i++) kit.one.whoosh(t + 10.6 + i * 0.5, 2.6, (0.2 - i * 0.03) * g, w); for (const d of [10.7, 11.5]) kit.one.pat(t + d, 0.5 * g, w); } else { for (let i = 0; i < 5; i++) kit.one.whoosh(t + i * 1.7, 3.2, 0.07 * g, w); for (let i = 0; i < 9; i++) kit.one.drum(t + 1 + i * 0.9, 0.06 * g, w); [62, 69, 74, 76, 81].forEach((n, i) => kit.I.wood(n, t + 9.2 + i * 0.34, 0.12 * g, w)); } },
    // 小冊翻開；東西交到手上：雪罐的蓋子、貝殼裡的浪、掰開的麵餅
    page: (t) => kit.one.page(t, 0.11),
    hand: (t, id) => {
      const b = kit.bus.sfx;
      if (id === 'ice') { kit.one.pat(t + 0.2, 0.2, b); kit.I.wood(69, t + 0.24, 0.1, b); [86, 93].forEach((n, i) => kit.I.glass(n, t + 0.7 + i * 0.5, 0.05, b)); }
      else if (id === 'tide') { quietFor(t, 4); kit.one.whoosh(t + 0.3, 2.2, 0.11, b); kit.one.whoosh(t + 1.9, 2.4, 0.08, b); }
      else { kit.one.page(t + 0.2, 0.16, b); kit.one.clink(t + 0.34, 0.03, b); kit.one.giggle(t + 0.8, 0.08, b); }
      const d = { ice: 1.8, tide: 3.4, sand: 1.5 }[id] ?? 0; kit.I.chord([62, 66, 69, 74], t + d, 2.6, 0.04, b); kit.I.glass(86, t + d + 0.3, 0.03, b);
    },
    // 最後一段環接上：喀、喀、密封圈洩氣，主題第一次落到家
    joined: (t) => { kit.one.latch(t, 0.22); const m = kit.G(1, kit.bus.music); kit.wet(0.4, m); [[69, 0, 0.9], [71, 0.9, 0.9], [74, 1.8, 1.8], [78, 3.6, 1.3], [76, 4.9, 1.2], [74, 6.1, 4]].forEach(([n, b, d]) => { kit.I.reed(n, t + 0.9 + b, d * 0.92, 0.09, m); kit.I.wood(n - 12, t + 0.9 + b, 0.12, m); }); kit.I.chord([50, 57, 62, 66, 69], t + 7, 5, 0.06, m); [74, 78, 81, 86].forEach((n, i) => kit.I.glass(n + 12, t + 7.3 + i * 0.16, 0.03, m)); },
    // 黃昏的笛聲：吹三個音就停下來，把安靜留給花瓣；花合好了再吹完。環還沒接好，最後一個音就懸著
    hold: (t, sec) => { still(t, 2); nextSong = quiet = t + sec; }, rest: (t, sec) => { still(t, 2); nextSong = quiet = rest = t + sec; }, vesper: (t, whole) => { still(t, 1.5); nextSong = quiet = t + 26; songEnd = t + 20; const m = kit.G(1, kit.bus.music); kit.wet(0.5, m); [[69, 0, 1.2], [71, 1.2, 1], [74, 2.2, 1.9], [69, 12.2, 1.2], [74, 13.4, 1.4], [76, 14.8, whole ? 1.8 : 5.4], ...(whole ? [[74, 16.6, 5]] : [])].forEach(([n, b, d]) => kit.I.reed(n, t + 0.3 + b, d * 0.96, 0.085, m)); kit.I.chord([50, 57, 62, 66], t + 0.2, 3.6, 0.03, m); kit.I.chord(whole ? [50, 57, 62, 66, 69] : [45, 52, 57, 61, 64], t + 12.2, 9, 0.03, m); },
    fold: (t) => { for (let i = 0; i < 7; i++) kit.one.whoosh(t + i * 1.9, 3.4, 0.07); [50, 57, 62].forEach((n, i) => kit.I.wood(n, t + 12.6 + i * 0.05, 0.08, kit.bus.sfx)); },
    dusk: (t) => kit.one.flock(t, 0.05), night: (t) => [62, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 93].forEach((n, i) => kit.I.glass(n, t + i * 0.28, 0.026, kit.bus.sfx)), dawn: (t) => { [69, 74, 78, 81].forEach((n, i) => kit.I.wood(n, t + i * 0.3, 0.09, kit.bus.sfx)); for (let i = 0; i < 5; i++) kit.one.bird(t + 1 + i * 0.7, 0.05); },
  };
  const call = (t, id, g) => { const w = kit.G(1, kit.bus.sfx); kit.wet(0.9, w); PAIR[id].forEach((n, i) => (id === 'sand' ? kit.I.wood(n, t + i * 0.5, g * 1.6, w) : kit.I.glass(n, t + i * 0.5, g, w))); };
  const cue = (n, a) => { count(n); if (live()) CUE[n](now() + 0.01, a); };
  sisters.onlight = (s, i) => { count('light'); if (!live() || now() < rest) return; /* 越遠越小聲；躺著聽森林的時候不吵 */ const q = s ? s.at : [SPIRE.x, SPIRE.y, SPIRE.z], d = Math.hypot(p.x - q[0], p.y - q[1], p.z - q[2]), k = 0.35 + 0.65 / (1 + (d / 420) ** 2); call(now(), s?.id ?? 'home', (s ? 0.026 : 0.034) * k); void i; };
  // 走路的山：每踩一步，離得近才聽得到；固定時刻：越遠越輕
  const away = (q, ref) => 1 / (1 + (Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) / ref) ** 2); hill.onstep = (f) => { const g = 0.55 * away(f, 130) * (live() && now() < rest ? 0.4 : 1); if (g > 0.012) cue('tread', { g, side: pan3(f.x, f.z) }); }; const showtime = (id, s) => { if (live() && (now() < rest || now() < quiet)) return; /* 躺著聽森林、黃昏聽花瓣的時候不吵 */ cue('marvel', { id, near: clamp((330 - Math.hypot(p.x - s.s.at[0], p.z - s.s.at[2])) / 120), g: 0.3 + 0.7 * away(s.at, 420), side: pan3(s.at.x, s.at.z) * 0.8 }); };
  const every = (k, a, b, f) => { const t = now(); if (wait[k] === undefined) wait[k] = t + kit.R(a, b) * 0.6; if (t < wait[k]) return; wait[k] = t + kit.R(a, b); f(t); };
  const at = new Float32Array(3), peak = p.clone();
  return { stat, cue, set, showtime, get on() { return on; }, get kit() { return kit; }, get tape() { return tape; }, duck(v) { duck = v; },
    update() {
      const steps = Math.floor(rig.bob / (2 * Math.PI)); if (steps !== foot) { foot = steps; if (rig.mode === 'walk' && rig.speed > 0.5) { const f = rig.feet, y = f.y - SPIRE.y; const land = afarAt(f.x, f.z)?.id; cue('step', land ? { ice: f.y > 133 ? 'wood' : 'snow', tide: 'deck', sand: f.y > 90.5 ? 'wood' : 'sand', grove: 'grass' }[land] : Math.abs(f.y - height(f.x, f.z)) < 0.12 ? 'grass' : Math.abs(y - TOP.y - TOP.h) < 1 || Math.abs(y - DECK[2].y) < 1 || f.y > -6 && y < 56 ? 'wood' : Math.abs(y - MID.y - MID.h) < 1.2 || y < 4 ? 'stone' : 'deck'); } }
      if (frame++ % 8 || !live()) return; const t = now(), n = night(), look = rig.mode === 'look', far = look ? Math.max(1, rig.span / 20) : 1, inn = inside(), ground = p.y - height(p.x, p.z), low = clamp(1 - ground / 46) * (look ? clamp(1.25 - rig.span / 160, 0.25, 1) : 1), d3 = (x, y, z, ref) => { const d = Math.hypot(p.x - x, p.y - y, p.z - z) / far; return 1 / (1 + (d / ref) ** 2); };
      const valley = clamp((440 - Math.hypot(p.x - SPIRE.x, p.z - SPIRE.z)) / 140); /* 到了遠方的城市，就聽不到山谷的水聲和樹葉 */ const air = (id) => { const s = sisters.list.find((q) => q.id === id).at; return clamp((430 - Math.hypot(p.x - s[0], p.z - s[2])) / 150); }, eve = clamp(1 - Math.abs(n - 0.42) / 0.34), hush = 1 - 0.5 * n * n, near = (P) => P.reduce((b, f) => { const v = d3(...f); return v > b[0] ? [v, f] : b; }, [0, P[0]]), fall = near(FALLS), riv = river(p.x, p.z)[0];
      // 正在動的東西：花瓣、外罩、吊著的環
      const st = [spire.bloom.flower.fold.value, spire.core.st.k, spire.rings.st.k], mv = st.map((v, i) => (last ? clamp(Math.abs(v - last.v[i]) / Math.max(t - last.t, 0.05) / [0.06, 0.12, 0.05][i]) : 0)); last = { v: st, t };
      const petal = d3(SPIRE.x, clamp(p.y, SPIRE.y + TOP.y, SPIRE.y + TOP.y + 60), SPIRE.z, 74), wetRoom = /雨水|濕地|水處理/.test(spot()) && inn;
      const top = hill.on(0.2, 95, 30, peak), ride = clamp((80 - Math.hypot(p.x - top.x, p.y - top.y, p.z - top.z)) / 40); // 人在走路的山上：身邊就有樹、鳥、瀑布
      const lying = t < rest, L = { velvet: mv[0] * petal, trickle: Math.max(wetRoom ? 1 : 0, valley * d3(52, -35, -330, 7) * (lying ? 3.2 : 1)), gear: Math.max(mv[1] * d3(SPIRE.x, SPIRE.y + 20, SPIRE.z, 40), mv[2] * d3(...HOIST, 46)), glide: car() ? 1 : 0, wind: (0.4 + 0.6 * clamp(ground / 70) + (rig.aboard ? 0.4 : 0)) * (1 - 0.45 * eve) * (lying ? 0.4 : 1) * (rig.aboard ? 1 : 0.3 + 0.7 * valley) * (1 - 0.64 * ride), leaves: Math.max(valley * low, ride * 0.6) * (1 - n * 0.5) * (lying ? 0.35 : 1), gale: air('ice') * 2.4, surf: air('tide'), dry: air('sand'), river: valley * (() => { const d = Math.hypot(riv, p.y + 58) / far; return hush / (1 + (d / 24) ** 2); })(), falls: Math.max(valley * fall[0] * hush, ride * 0.22), beam: d3(SPIRE.x, clamp(p.y, SPIRE.y + 14, 60), SPIRE.z, 22), cricket: (valley + 0.5 * air('sand')) * (0.25 + 0.75 * low) * n * n * (inn ? 0.5 : 1), rain: raining() ? 1 : 0, room: inn ? 1 : 0 }; for (const k in L) { stat.lv[k] = +L[k].toFixed(2); ctl[k].gain.setTargetAtTime(L[k], t, k === 'velvet' || k === 'gear' ? 0.25 : 0.5); }
      const side = (k, x, z, w) => ctl[k].side.pan.setTargetAtTime(pan3(x, z) * w, t, 0.3); side('falls', fall[1][0], fall[1][2], 1); side('river', p.x - riv, p.z, 0.8); side('beam', SPIRE.x, SPIRE.z, 0.7); side('gear', ...(mv[1] > mv[2] ? [SPIRE.x, SPIRE.z] : [HOIST[0], HOIST[2]]), 0.8);
      // 船靠岸
      voyage.now.forEach((q, i) => { if (docked[i] === undefined) docked[i] = q.stop; else if (q.stop !== docked[i]) { docked[i] = q.stop; if (q.stop < 0) return; const k = voyage.dockOf(i, q.stop), e = voyage.mats[i].elements, g = d3(e[12], e[13], e[14], 80); if (g > 0.12) cue('dock', { g, id: ['home', 'ice', 'tide', 'sand'][k] ?? 'home', side: pan3(e[12], e[14]) }); } });
      kit.bus.open.frequency.setTargetAtTime(inn ? 900 : 20000, t, 0.25); kit.bus.amb.gain.setTargetAtTime(inn ? 0.42 : 1, t, 0.25); kit.bus.music.gain.setTargetAtTime(duck ? 0.32 : 0.5, t, 0.3);
      if (eve > 0.4) every('flock', 9, 17, (t) => kit.one.flock(t, 0.035)); if (n > 0.8 && !inn) every('owl', 16, 34, (t) => kit.one.owl(t, 0.035, kit.pan(kit.R(-0.8, 0.8), kit.bus.amb)));
      if (n < 0.3 && (low * valley > 0.2 || ride > 0.5)) every('bird', 2.6, 7, (t) => kit.one.bird(t, 0.05 * Math.max(low, ride * 0.8), kit.pan(kit.R(-0.8, 0.8), kit.bus.amb), kit.R() > 0.5 ? 2900 : 2100)); if (Math.hypot(p.x, p.z) < 16 && ground < 14) every('pat', 2, 4.4, (t) => { kit.one.pat(t, 0.1, kit.pan(pan3(0, 0), kit.bus.amb)); kit.one.pat(t + 0.42, 0.08, kit.pan(pan3(0, 0), kit.bus.amb)); });
      if (/雨水|濕地|水處理/.test(spot())) every('drop', 0.4, 1.7, (t) => kit.one.drop(t, 0.1, kit.pan(kit.R(-0.6, 0.6), kit.bus.inn))); if (inn && /餐廳/.test(spot())) every('dish', 0.9, 2.8, (t) => kit.one.clink(t, 0.045, kit.pan(kit.R(-0.6, 0.6), kit.bus.inn))); if (/長桌/.test(spot())) every('clink', 0.6, 2.4, (t) => kit.one.clink(t, 0.03, kit.pan(kit.R(-0.7, 0.7), kit.bus.amb)));
      // 附近有人：聽得到他們在說話，人越多越熱鬧，小孩會笑
      if (frame % 16 === 1) { const c = chat.voices(); stat.lv.voices = +c.n.toFixed(2); crowd = c.n; if (c.n > 0.04) { const w = () => kit.pan(clamp(pan3(c.x, c.z) + kit.R(-0.35, 0.35), -1, 1), inn ? kit.bus.inn : kit.bus.amb), g = (0.035 + 0.05 * c.n) * (inn ? 2 : 3.2), k = 1 / (0.35 + c.n); every('voice', 0.5 * k, 1.5 * k, (t) => { count('voice'); kit.one.babble(t, g * kit.R(0.5, 1) * (duck ? 0.4 : 1), w(), kit.R() > 0.68); }); every('giggle', 7 * k, 15 * k, (t) => kit.one.giggle(t, g * 0.7, w())); } }
      if (lying) every('breath', 4.3, 4.8, (t) => { count('breath'); kit.one.whoosh(t, 1.9, 0.07, kit.bus.amb); kit.one.whoosh(t + 2.1, 2, 0.045, kit.bus.amb); });
      if (L.gale > 0.2) every('chime', 2.2, 6, (t) => { const m = [81, 86, 88, 90, 93][Math.floor(kit.R(5))], w = kit.pan(kit.R(-0.7, 0.7), kit.bus.amb); kit.I.glass(m, t, 0.02, w); if (kit.R() > 0.5) kit.I.glass(m + 5, t + 0.24, 0.013, w); });
      if (L.surf > 0.2 && n < 0.6) every('gull', 6, 15, (t) => kit.one.gull(t, 0.034 * L.surf, kit.pan(kit.R(-0.8, 0.8), kit.bus.amb)));
      if (L.dry > 0.2) { every('drum', 4.5, 9, (t) => kit.one.drum(t, 0.05 * L.dry, kit.pan(0.3, kit.bus.amb))); every('bell', 5, 12, (t) => [74, 78, 81].forEach((m, i) => kit.I.wood(m + 12, t + i * 0.16, 0.022 * L.dry, kit.pan(-0.4, kit.bus.amb)))); }
      every('whale', 40, 70, (t) => { let m = 0, x = 0, z = 0; voyage.mats.forEach((q) => { const e = q.elements; at.set([e[12], e[13], e[14]]); const g = d3(at[0], at[1], at[2], 90); if (g > m) { m = g; x = at[0]; z = at[2]; } }); if (m > 0.08) { count('whale'); kit.one.whale(t, 0.045 * m, kit.pan(pan3(x, z), kit.bus.amb)); } });
      // 認識的人，會在音樂的空檔裡用他的三個音跟你打招呼
      if (known.length && t > songEnd - 1) every('hello', 9, 18, (t) => sing(known[Math.floor(kit.R(known.length))], t, 0.05, kit.bus.music));
      const E = eve > 0.6; if (E !== wasEve) { wasEve = E; if (E && !wasNight) cue('dusk'); }
      const N = n > 0.5 ? 1 : 0; if (N !== wasNight) { wasNight = N; if (!N || t > quiet) cue(N ? 'night' : 'dawn'); /* 大家一起聽花合起來的時候，星星晚一點才響 */ } if (joined() && !wasJoined) { cue('joined'); still(t, 1.5); nextSong = t + 24; songEnd = t + 14; } wasJoined = joined();
      // 樂器的份量跟著地方走，一首曲子裡走到哪裡就變到哪裡
      const s = spot(), base = { pad: 1, bass: 1, wood: N ? 0.35 : 1, glass: N ? 1 : 0.4, reed: 1 }, layer = { ...base, ...(rig.aboard ? { pad: 1.2, reed: 1.2, wood: 0.7 } : /長桌|餐廳|居住/.test(s) ? { wood: 1.15, reed: 0.7 } : /雨水|濕地|水處理/.test(s) ? { glass: 1, pad: 0.7 } : /城市的心|主塔/.test(s) ? { bass: 1.3, wood: 0.4, reed: 0.5 } : /岩台|觀測|山谷/.test(s) ? { pad: 0.7, glass: 0.3 } : {}) };
      // 換時段：這一首收掉，隔一口氣換下一首
      if (part !== hour()) { part = hour(); still(t, 2.4); nextSong = Math.max(t + 3, quiet); }
      tape.update(t, (duck ? 0.26 : 0.4) * (1 - 0.3 * clamp(crowd * 1.6)) * (valley < 0.05 && !rig.aboard ? 0.63 : 1) * (t < hushed ? 0.4 : 1)); /* 人多的地方、遠方的城：歌退後一點 */ stat.tape = tape.on ? tape.id : null;
      if (mix) for (const k in mix) mix[k].gain.setTargetAtTime(layer[k], t, 1.6);
      if (t > nextSong && !tape.on) { nextSong = Infinity; songEnd = Infinity; if (!tape.bad.has(part)) { stat.songs++; tape.play(part, rest && t - rest < 4 ? 8 : 1.5); /* 剛躺完：慢慢回來 */ return; } sg = kit.G(1, kit.bus.music); const { d, V } = kit.song(t + 0.1, { night: N, layer, to: sg, home: joined(), nth: nth++ }); mix = V; stat.songs++; songEnd = t + d; nextSong = t + d + kit.R(26, 48); }
    } };
}
