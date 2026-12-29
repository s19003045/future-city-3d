import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// 單一檔案裡，程式佔了大半。把它搬到頁面最後面，網路慢的時候才會先看到標題，不是一片白
const last = { name: 'script-last', enforce: 'post', generateBundle(_, bundle) { const f = bundle['index.html'], h = String(f.source), a = h.indexOf('<script type="module"'), end = '</script>', b = h.indexOf(end, a) + end.length, z = h.lastIndexOf('</body>'); if (a > 0 && b > a && z > b) f.source = h.slice(0, a) + h.slice(b, z) + h.slice(a, b) + '\n' + h.slice(z); } };

// 打包成單一 HTML，雙擊就能開，不需要伺服器
export default defineConfig({
  plugins: [viteSingleFile(), last],
  build: { target: 'es2020', chunkSizeWarningLimit: 2000 },
});
