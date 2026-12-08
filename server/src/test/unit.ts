import assert from 'node:assert/strict';
import { parseWorld } from '../validate.js';
import { callLLM, runEngine, LLMTimeoutError, BadOutputError } from '../llm.js';

const world = () => ({
  world_name: '测试世界',
  divergence_point: '某年某地发生分歧',
  overview: '这是一个用于测试的世界概述。'.repeat(14),
  timeline: [
    { year: 'A', event: 'e', impact: 'i', type: 'fact' },
    { year: 'B', event: 'e', impact: 'i', type: 'inference' },
    { year: 'C', event: 'e', impact: 'i', type: 'fiction' },
    { year: 'D', event: 'e', impact: 'i', type: 'inference' },
  ],
  civilization: { technology: 't', society: 's', culture: 'c', economy: 'e' },
  daily_life: 'd',
  news: [1, 2, 3].map((n) => ({ date: 'd' + n, headline: 'h', content: 'c' })),
  future: 'f',
});
let pass = 0;
const t = async (name: string, fn: () => void | Promise<void>) => { await fn(); pass++; console.log('PASS', name); };

await t('合法 JSON 接受', () => assert.ok(parseWorld(JSON.stringify(world())).ok));
await t('带围栏接受', () => assert.ok(parseWorld('```json\n' + JSON.stringify(world()) + '\n```').ok));
await t('字段缺失拒绝', () => { const w: any = world(); delete w.future; assert.ok(!parseWorld(JSON.stringify(w)).ok); });
await t('civilization 子字段缺失拒绝', () => { const w: any = world(); delete w.civilization.economy; assert.ok(!parseWorld(JSON.stringify(w)).ok); });
await t('type 非法拒绝', () => { const w: any = world(); w.timeline[0].type = 'real'; assert.ok(!parseWorld(JSON.stringify(w)).ok); });
await t('news 只有 2 条拒绝', () => { const w: any = world(); w.news.pop(); assert.ok(!parseWorld(JSON.stringify(w)).ok); });
await t('timeline 3 条拒绝', () => { const w: any = world(); w.timeline.pop(); assert.ok(!parseWorld(JSON.stringify(w)).ok); });
await t('缺 fact 拒绝', () => { const w: any = world(); w.timeline[0].type = 'fiction'; assert.ok(!parseWorld(JSON.stringify(w)).ok); });
await t('overview 过短拒绝', () => { const w: any = world(); w.overview = '太短'; assert.ok(!parseWorld(JSON.stringify(w)).ok); });
await t('截断坏 JSON 拒绝', () => assert.ok(!parseWorld(JSON.stringify(world()).slice(0, 200)).ok));
await t('非对象拒绝', () => assert.ok(!parseWorld('[1,2]').ok));

process.env.DEEPSEEK_API_KEY = 'test-key-not-real';
await t('超时：永不 resolve 的 stub fetch 抛 LLMTimeoutError', async () => {
  process.env.LLM_TIMEOUT_MS = '300';
  const t0 = Date.now();
  await assert.rejects(callLLM([], () => new Promise(() => {})), (e) => e instanceof LLMTimeoutError);
  const dt = Date.now() - t0;
  assert.ok(dt >= 280 && dt < 1500, 'elapsed ' + dt);
});

const msgs = [{ role: 'user' as const, content: 'x' }];
await t('runEngine：首次坏、重试好 → retries=1', async () => {
  const outs = ['not json', JSON.stringify(world())];
  const r = await runEngine(msgs, { call: async () => outs.shift()! });
  assert.equal(r.retries, 1);
});
await t('runEngine：两次都坏 → BadOutputError', async () => {
  await assert.rejects(runEngine(msgs, { call: async () => '{' }), (e) => e instanceof BadOutputError);
});
console.log(`\n${pass} passed`);
