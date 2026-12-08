import { createRequire } from 'node:module';
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
const require = createRequire('D:/Claude/tools/shot/package.json');
const { chromium } = require('playwright-core');
const exe = process.env.USERPROFILE + '/AppData/Local/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-win64/chrome-headless-shell.exe';
const O = 'D:/Claude/parallel/output/p4/';
const KEY = 'parallel.history.v1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function killPort() {
  try {
    const o = execSync('netstat -ano -p tcp', { encoding: 'utf8' });
    const pids = new Set(o.split('\n').filter((l) => /:3001\s.*LISTENING/.test(l)).map((l) => l.trim().split(/\s+/).pop()));
    for (const pid of pids) try { execSync(`taskkill /PID ${pid} /T /F`, { stdio: 'ignore' }); } catch {}
  } catch {}
}
async function startServer(tag, env = {}) {
  killPort(); await sleep(1500);
  const log = fs.openSync(O + `server-${tag}.log`, 'w');
  spawn('cmd', ['/c', 'npm start'], { cwd: 'D:/Claude/parallel/server', env: { ...process.env, ...env }, stdio: ['ignore', log, log] });
  for (let i = 0; i < 40; i++) { try { const r = await fetch('http://localhost:3001/api/health'); if (r.ok) return; } catch {} await sleep(500); }
  throw new Error('server did not start');
}
const out = { steps: {} };
const b = await chromium.launch({ executablePath: exe });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
const errs = [];
p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
p.on('pageerror', (e) => errs.push('PAGEERROR ' + e));
let reqs = [];
p.on('request', (r) => r.url().includes('/api/') && reqs.push(r.method() + ' ' + r.url()));
let dlg = 'accept';
p.on('dialog', (d) => { out.lastDialog = d.message(); dlg === 'accept' ? d.accept() : d.dismiss(); });
const errText = async () => (await p.$eval('.error-panel', (e) => e.innerText)).replace(/\s+/g, ' ');
const save = () => fs.writeFileSync(O + 'ui-boundary.json', JSON.stringify(out, null, 1));
try {
await p.goto('http://localhost:5173');
await p.evaluate(() => localStorage.clear());
await p.reload();
await p.waitForSelector('#hyp');

// 1 空输入
await p.fill('#hyp', '     ');
out.steps.empty = { buttonDisabled: await p.$eval('.btn.primary', (b) => b.disabled) };
reqs = [];
await p.press('#hyp', 'Enter');
await p.evaluate(() => { const b = document.querySelector('.btn.primary'); b.disabled = false; b.click(); });
await sleep(800);
out.steps.empty.requestsSent = reqs.length; out.steps.empty.viewStillTerminal = !!(await p.$('#hyp'));
// 2 超长
await p.fill('#hyp', '长'.repeat(201));
out.steps.over = { counter: await p.$eval('.count', (e) => e.textContent), counterClass: await p.$eval('.count', (e) => e.className), buttonDisabled: await p.$eval('.btn.primary', (b) => b.disabled) };
reqs = [];
await p.press('#hyp', 'Enter');
await p.click('.btn.primary', { force: true, timeout: 2000 }).catch(() => {});
await sleep(800);
out.steps.over.requestsSent = reqs.length; out.steps.over.viewStillTerminal = !!(await p.$('#hyp'));
// 前端错误展示路径：用桩返回服务端真实的 400 文案（真实服务端 400 已由直接 HTTP 请求验证）
await p.fill('#hyp', '桩测试');
await p.route('**/api/generate', (r) => r.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: false, error: '假设不能超过 200 字' }) }));
await p.click('.btn.primary');
await p.waitForSelector('.error-panel', { timeout: 10000 });
out.steps.over.stubbed400Display = await errText();
await p.screenshot({ path: O + 'err-400-display.png' });
await p.unroute('**/api/generate');
await p.click('.error-panel .btn:not(.primary)');
save();

// 3 断 API
await p.fill('#hyp', '如果恐龙没有灭绝？');
await startServer('down', { NODE_OPTIONS: '--import=file:///D:/Claude/tools/p4/fail-fetch.mjs', FAIL_MODE: 'down' });
await p.click('.btn.primary');
await p.waitForSelector('.error-panel', { timeout: 30000 });
out.steps.down502 = { error: await errText(), retryBtn: !!(await p.$('.error-panel .btn.primary')), stageFailMark: await p.$eval('.stages li.failed .mark', (e) => e.textContent).catch(() => null) };
await p.screenshot({ path: O + 'err-api-down.png' });
await startServer('hang', { NODE_OPTIONS: '--import=file:///D:/Claude/tools/p4/fail-fetch.mjs', FAIL_MODE: 'hang', LLM_TIMEOUT_MS: '3000' });
await p.click('.error-panel .btn.primary');
await sleep(5000);
await p.waitForSelector('.error-panel', { timeout: 30000 });
out.steps.timeout504 = { error: await errText() };
killPort(); await sleep(1500);
await p.click('.error-panel .btn.primary');
await sleep(2500);
out.steps.serverOff = { error: await errText() };
await p.screenshot({ path: O + 'err-server-off.png' });
save();
await startServer('main');
reqs = [];
await p.click('.error-panel .btn.primary');
await p.waitForSelector('.archive', { timeout: 150000 });
out.steps.retryAfterRestore = { ok: true, generateRequests: reqs.filter((r) => r.includes('generate')).length, world: await p.$eval('.archive h1', (e) => e.textContent) };
save();

// 4 连点
await p.click('.continue .btn:not(.primary)');
await p.waitForSelector('#hyp');
await p.fill('#hyp', '如果地球没有月亮？');
reqs = [];
await p.evaluate(() => { const b = document.querySelector('.btn.primary'); b.click(); b.click(); b.click(); });
await p.waitForSelector('.archive', { timeout: 150000 });
await sleep(500);
const hist1 = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)).map((h) => h.world_id), KEY);
out.steps.multiClick = { generateRequests: reqs.filter((r) => r.includes('generate')).length, historyIds: hist1 };
const before = await p.evaluate(() => document.querySelector('.archive').innerText);
const bid = await p.$eval('.archive .file-no', (e) => e.textContent);
save();

// 5 刷新保留 + 重开一致
await p.click('.continue .btn:not(.primary)');
await p.waitForSelector('.history');
await p.reload();
await p.waitForSelector('.history');
await sleep(3500);
const items = await p.$$eval('.history li .h-name', (l) => l.map((x) => x.textContent));
const hist2 = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)).map((h) => h.world_id), KEY);
const idx = hist2.findIndex((id) => bid.includes(id));
await (await p.$$('.h-open'))[idx].click();
await p.waitForSelector('.archive');
const after = await p.evaluate(() => document.querySelector('.archive').innerText);
out.steps.refresh = { historyBefore: hist1.length, historyAfterReload: items.length, names: items, sameAfterReopen: before === after, len: [before.length, after.length] };
save();

// 6 重新生成
reqs = [];
await p.click('text=重新生成');
await p.waitForSelector('.simulation', { timeout: 5000 });
await p.waitForSelector('.archive', { timeout: 150000 });
await sleep(500);
const newId = await p.$eval('.archive .file-no', (e) => e.textContent);
const hist3 = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)).map((h) => ({ id: h.world_id, hyp: h.conditions[0] })), KEY);
out.steps.regenerate = { requests: reqs.filter((r) => r.includes('generate')).length, oldId: bid, newId, differs: !bid.includes(newId.replace('FILE NO. ', '')), historyCount: hist3.length, hist3 };
save();

// 7 清空全部
await p.click('.continue .btn:not(.primary)');
await p.waitForSelector('.history');
dlg = 'dismiss';
await p.click('.history-head .btn');
await sleep(400);
const afterCancel = (await p.$$('.history li')).length;
dlg = 'accept';
await p.click('.history-head .btn');
await sleep(600);
out.steps.clearAll = {
  dialog: out.lastDialog, afterCancel, afterConfirm: (await p.$$('.history li')).length, historySectionGone: !(await p.$('.history')),
  terminalOk: !!(await p.$('#hyp')), storage: await p.evaluate((k) => localStorage.getItem(k), KEY),
};
await p.screenshot({ path: O + 'terminal-after-clear.png' });
await p.reload(); await sleep(1500);
out.steps.clearAll.afterReloadTerminalOk = !!(await p.$('#hyp'));
} catch (e) { out.fatal = String(e); }
out.consoleErrors = errs;
out.hscroll = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
save();
console.log(JSON.stringify(out, null, 1));
await b.close();
