import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('D:/Claude/tools/shot/package.json');
const { chromium } = require('playwright-core');
const exe = process.env.USERPROFILE + '/AppData/Local/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-win64/chrome-headless-shell.exe';
const O = 'D:/Claude/parallel/output/p4/';
const KEY = 'parallel.history.v1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch({ executablePath: exe });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
const errs = [];
p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
p.on('pageerror', (e) => errs.push('PAGEERROR ' + e));
const W = Object.fromEntries(['t01', 't02', 't03', 't04', 't05'].map((id) => [id, JSON.parse(fs.readFileSync(O + id + '.json', 'utf8'))]));
const now = new Date().toISOString();
const hist = ['t05', 't04', 't03', 't02'].map((id) => ({ world_id: W[id].world_id, world_name: W[id].world_name, conditions: id === 't05' ? [W[id].hypothesis, '如果这个世界里出现了第一批人类，并开始与当地文明接触？'] : [W[id].hypothesis], data: W[id], created_at: now, updated_at: now }));
const out = { pages: {} };
const metrics = () => p.evaluate(() => {
  const vw = innerWidth; const bad = [];
  document.querySelectorAll('body *').forEach((e) => {
    const r = e.getBoundingClientRect();
    if (r.width > 0 && (r.right > vw + 1 || r.left < -1)) bad.push(e.tagName + '.' + e.className + ' ' + Math.round(r.left) + '-' + Math.round(r.right));
  });
  // 容器内文字溢出
  const clipped = [];
  document.querySelectorAll('.panel, .cell, article, li, .tag, .btn').forEach((e) => { if (e.scrollWidth > e.clientWidth + 2) clipped.push(e.tagName + '.' + e.className + ' sw=' + e.scrollWidth + ' cw=' + e.clientWidth); });
  return { scrollW: document.documentElement.scrollWidth, innerW: vw, hscroll: document.documentElement.scrollWidth > vw, offscreen: bad.slice(0, 8), clipped: clipped.slice(0, 8), scrollH: document.documentElement.scrollHeight };
});
await p.goto('http://localhost:5173');
await p.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [KEY, hist]);
await p.reload(); await p.waitForSelector('.history'); await sleep(3500);
await p.screenshot({ path: O + 'terminal.png' });
await p.screenshot({ path: O + 'terminal-full.png', fullPage: true });
out.pages.terminal = await metrics();
// 模拟页：桩一个延迟响应（不调真实模型）
await p.route('**/api/generate', async (r) => { await sleep(7000); r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: true, data: W.t03 }) }); });
await p.fill('#hyp', '如果人类可以永生？');
await p.click('.btn.primary');
await p.waitForSelector('.simulation'); await sleep(3000);
await p.screenshot({ path: O + 'simulation.png' });
out.pages.simulation = await metrics();
await p.waitForSelector('.archive', { timeout: 20000 });
await p.unroute('**/api/generate');
// 档案：逐个打开 5 个世界
for (const id of ['t01', 't02', 't03', 't04', 't05']) {
  await p.evaluate(([k, w, h]) => { localStorage.setItem(k, JSON.stringify([{ world_id: w.world_id, world_name: w.world_name, conditions: h, data: w, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }])); }, [KEY, W[id], id === 't05' ? [W[id].hypothesis, '如果这个世界里出现了第一批人类，并开始与当地文明接触？'] : [W[id].hypothesis]]);
  await p.reload(); await p.waitForSelector('.history'); await sleep(3500);
  await p.click('.h-open'); await p.waitForSelector('.archive'); await sleep(500);
  await p.screenshot({ path: O + `archive-${id}-top.png` });
  await p.screenshot({ path: O + `archive-${id}-full.png`, fullPage: true });
  const m = await metrics();
  m.tags = await p.$$eval('.timeline .tag', (l) => l.map((x) => x.textContent));
  m.news = (await p.$$('.news article')).length;
  out.pages['archive-' + id] = m;
}
out.consoleErrors = errs;
fs.writeFileSync(O + 'visual-metrics.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));
await b.close();
