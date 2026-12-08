import fs from 'node:fs';
import path from 'node:path';
const env = fs.readFileSync('D:/Claude/parallel/server/.env', 'utf8');
const key = (env.match(/^DEEPSEEK_API_KEY=(.*)$/m)?.[1] ?? '').trim();
console.log('key present:', key.length > 0, 'length:', key.length);
const roots = ['D:/Claude/parallel', 'D:/Claude/tools/p4', 'D:/Claude/tools/shot'];
const skipDir = new Set(['node_modules']);
const skipFile = (f) => /[\\/]server[\\/]\.env$/.test(f);
let scanned = 0; const hits = [];
const re = /sk-[A-Za-z0-9]{16,}/g;
function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, e.name);
    if (e.isDirectory()) { if (!skipDir.has(e.name)) walk(f); continue; }
    const norm = f.replace(/\\/g, '/');
    if (skipFile(norm)) continue;
    let buf; try { buf = fs.readFileSync(f); } catch { continue; }
    if (buf.length > 20e6) continue;
    scanned++;
    const s = buf.toString('latin1');
    if (key && s.includes(key)) hits.push({ file: norm, kind: 'EXACT-KEY' });
    const m = s.match(re); if (m) hits.push({ file: norm, kind: 'sk- pattern', n: m.length });
    if (/Authorization['"]?\s*[:=]\s*['"]Bearer\s+[A-Za-z0-9]{20,}/.test(s)) hits.push({ file: norm, kind: 'hardcoded bearer' });
  }
}
for (const r of roots) walk(r);
console.log('files scanned:', scanned);
console.log('hits:', JSON.stringify(hits, null, 1));
// 前端源码/产物里是否出现 DEEPSEEK / deepseek 关键字、环境变量引用
for (const d of ['D:/Claude/parallel/client/src', 'D:/Claude/parallel/client/dist']) {
  const found = [];
  (function w(x) { for (const e of fs.readdirSync(x, { withFileTypes: true })) { const f = path.join(x, e.name); if (e.isDirectory()) w(f); else if (/\.(js|ts|tsx|css|html)$/.test(e.name)) { const s = fs.readFileSync(f, 'utf8'); if (/deepseek|api[_-]?key|import\.meta\.env|process\.env/i.test(s)) found.push(path.basename(f)); } } })(d);
  console.log(d, 'mentions deepseek/apikey/env:', found);
}
