// 全部檢查一次：每一組各開一個瀏覽器，同時最多跑幾組。有一組沒過就回報失敗
//   npm run check          先建置再檢查
//   node scripts/check.mjs deed sound     只跑其中幾組
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
const ALL = ['music', 'look', 'walk', 'fly', 'talk', 'tour', 'page', 'deed', 'sail', 'ice', 'tide', 'sand', 'grove', 'warm', 'sound', 'hill', 'press'], todo = process.argv.length > 2 ? process.argv.slice(2) : [...ALL], N = Math.max(1, Math.min(4, Math.floor(cpus().length / 3)));
let bad = 0, passed = 0; const t0 = Date.now();
const one = (part) => new Promise((ok) => { let out = ''; const c = spawn(process.execPath, [new URL('./try.mjs', import.meta.url).pathname, part]); for (const s of [c.stdout, c.stderr]) s.on('data', (d) => (out += d)); c.on('close', (code) => { const L = out.split('\n'), no = [...new Set(L.filter((l) => l.startsWith('✗')))], yes = L.filter((l) => l.startsWith('✓')).length; passed += yes; if (code || no.length) bad++; console.log(`${code || no.length ? '✗' : '✓'} ${part}：通過 ${yes} 項${no.length ? `\n   ${no.join('\n   ')}` : code ? `（結束碼 ${code}）` : ''}`); ok(); }); });
await Promise.all(Array.from({ length: N }, async () => { while (todo.length) await one(todo.shift()); }));
console.log(`${bad ? `有 ${bad} 組沒過` : '全部通過'}，共 ${passed} 項，${Math.round((Date.now() - t0) / 1000)} 秒`); process.exit(bad ? 1 : 0);
