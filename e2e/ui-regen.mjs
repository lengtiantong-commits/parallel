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
let reqs = [];
p.on('request', (r) => r.url().includes('/api/') && reqs.push(r.url()));
let dlg = 'accept'; const out = { steps: {}, failuresSeen: [] };
p.on('dialog', (d) => { out.dialog = d.message(); dlg === 'accept' ? d.accept() : d.dismiss(); });
// 等待档案或错误；出现错误则记录并点重试（最多 3 次）
async function untilArchive(label) {
  for (let i = 0; i < 4; i++) {
    const r = await Promise.race([
      p.waitForSelector('.archive', { timeout: 150000 }).then(() => 'ok'),
      p.waitForSelector('.error-panel', { timeout: 150000 }).then(() => 'err'),
    ]);
    if (r === 'ok') return i;
    out.failuresSeen.push({ label, attempt: i + 1, text: (await p.$eval('.error-panel', (e) => e.innerText)).replace(/\s+/g, ' ') });
    await p.click('.error-panel .btn.primary');
  }
  throw new Error('still failing ' + label);
}
try {
  await p.goto('http://localhost:5173');
  await p.evaluate(() => localStorage.clear());
  await p.reload(); await p.waitForSelector('#hyp');
  await p.fill('#hyp', '如果人类可以永生？');
  await p.click('.btn.primary');
  const g = await untilArchive('generate');
  const id1 = await p.$eval('.archive .file-no', (e) => e.textContent);
  out.steps.generate = { uiRetries: g, id: id1 };
  // 重新生成：单独点一次
  reqs = [];
  await p.click('text=重新生成');
  await p.waitForSelector('.simulation', { timeout: 5000 });
  const r = await untilArchive('regenerate');
  const id2 = await p.$eval('.archive .file-no', (e) => e.textContent);
  const hist = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)).map((h) => ({ id: h.world_id, name: h.world_name, hyp: h.conditions[0] })), KEY);
  out.steps.regenerate = { uiRetries: r, requestsIncludingRetries: reqs.length, id1, id2, newWorld: id1 !== id2, historyCount: hist.length, hist, hypothesisSame: (await p.$eval('.archive dl', (e) => e.innerText)).includes('如果人类可以永生？') };
  await p.screenshot({ path: O + 'archive-after-regenerate.png', fullPage: true });
  // 清空全部
  await p.click('.continue .btn:not(.primary)');
  await p.waitForSelector('.history');
  dlg = 'dismiss'; await p.click('.history-head .btn'); await sleep(400);
  const afterCancel = (await p.$$('.history li')).length;
  dlg = 'accept'; await p.click('.history-head .btn'); await sleep(600);
  out.steps.clearAll = { dialog: out.dialog, afterCancel, afterConfirm: (await p.$$('.history li')).length, historySectionGone: !(await p.$('.history')), terminalOk: !!(await p.$('#hyp')), storage: await p.evaluate((k) => localStorage.getItem(k), KEY) };
  await p.screenshot({ path: O + 'terminal-after-clear.png' });
  await p.reload(); await sleep(1500);
  out.steps.clearAll.afterReloadTerminalOk = !!(await p.$('#hyp'));
} catch (e) { out.fatal = String(e); }
out.consoleErrors = errs;
out.hscroll = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
fs.writeFileSync(O + 'ui-regen-clear.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));
await b.close();
