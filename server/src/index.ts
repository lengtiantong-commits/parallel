import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { BadOutputError, EngineConfigError, LLMTimeoutError, LLMUpstreamError, runEngine } from './llm.js';
import { CONTINUE_PROMPT, GENERATE_PROMPT, continueUserMessage, generateUserMessage } from './prompt.js';
import type { WorldCore } from './validate.js';

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json({ limit: '64kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

const NO_KEY = '引擎未配置：请在 server/.env 中填入 DEEPSEEK_API_KEY';
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

function fail(res: express.Response, e: unknown) {
  if (e instanceof EngineConfigError) return res.status(503).json({ ok: false, error: NO_KEY });
  if (e instanceof LLMTimeoutError) return res.status(504).json({ ok: false, error: '模型响应超时，请重试' });
  if (e instanceof LLMUpstreamError) return res.status(502).json({ ok: false, error: '模型服务暂时不可用，请重试' });
  if (e instanceof BadOutputError) return res.status(502).json({ ok: false, error: '模型返回内容异常，请重试' });
  console.error('[server] unexpected error:', (e as Error)?.message);
  return res.status(500).json({ ok: false, error: '服务器内部错误' });
}

app.post('/api/generate', async (req, res) => {
  const hypothesis = str(req.body?.hypothesis);
  if (!hypothesis) return void res.status(400).json({ ok: false, error: '假设不能为空' });
  if ([...hypothesis].length > 200) return void res.status(400).json({ ok: false, error: '假设不能超过 200 字' });
  if (!process.env.DEEPSEEK_API_KEY?.trim()) return void res.status(503).json({ ok: false, error: NO_KEY });
  try {
    const { data, retries } = await runEngine([
      { role: 'system', content: GENERATE_PROMPT },
      { role: 'user', content: generateUserMessage(hypothesis) },
    ]);
    console.log(`[generate] ok retries=${retries}`);
    res.json({
      ok: true,
      data: { world_id: 'UNI-' + String(Math.floor(Math.random() * 9000) + 1000), hypothesis, generated_at: new Date().toISOString(), ...data },
    });
  } catch (e) {
    fail(res, e);
  }
});

app.post('/api/continue', async (req, res) => {
  const world = req.body?.world;
  const condition = str(req.body?.condition);
  if (!world || typeof world !== 'object' || Array.isArray(world) || typeof world.world_id !== 'string' || typeof world.world_name !== 'string' || !Array.isArray(world.timeline))
    return void res.status(400).json({ ok: false, error: '既有世界档案无效' });
  if (!condition) return void res.status(400).json({ ok: false, error: '新条件不能为空' });
  if ([...condition].length > 200) return void res.status(400).json({ ok: false, error: '新条件不能超过 200 字' });
  if (!process.env.DEEPSEEK_API_KEY?.trim()) return void res.status(503).json({ ok: false, error: NO_KEY });
  const old = world.timeline as WorldCore['timeline'];
  const { world_id, hypothesis, generated_at, ...core } = world;
  try {
    const { data, retries } = await runEngine(
      [
        { role: 'system', content: CONTINUE_PROMPT },
        { role: 'user', content: continueUserMessage(JSON.stringify(core), condition) },
      ],
      {
        minTimeline: old.length + 1,
        maxTimeline: Math.max(8, old.length + 3),
        extraCheck: (w) => {
          const errs: string[] = [];
          if (w.world_name !== world.world_name) errs.push('world_name 被改动，必须原样保留');
          if (w.divergence_point !== world.divergence_point) errs.push('divergence_point 被改动，必须原样保留');
          old.forEach((n, i) => {
            const m = w.timeline[i];
            if (!m || m.year !== n.year || m.event !== n.event || m.impact !== n.impact || m.type !== n.type)
              errs.push(`既有 timeline[${i}] 被改写，必须原文保留`);
          });
          return errs;
        },
      },
    );
    console.log(`[continue] ok retries=${retries}`);
    res.json({ ok: true, data: { world_id, hypothesis, generated_at: new Date().toISOString(), ...data } });
  } catch (e) {
    fail(res, e);
  }
});

app.listen(PORT, () => console.log(`[parallel-server] http://localhost:${PORT}`));
