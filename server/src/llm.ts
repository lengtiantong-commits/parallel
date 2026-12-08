import fs from 'node:fs';
import path from 'node:path';
import { parseWorld, type ValidateOpts, type WorldCore } from './validate.js';

export class EngineConfigError extends Error {}
export class LLMTimeoutError extends Error {}
export class LLMUpstreamError extends Error {}
export class BadOutputError extends Error {}

export type Msg = { role: 'system' | 'user' | 'assistant'; content: string };
type FetchLike = (url: string, init: any) => Promise<any>;

const URL_ = 'https://api.deepseek.com/chat/completions';
const LOG_DIR = path.resolve(process.cwd(), 'logs');

// 调试日志：只存截断后的模型响应，绝不写入密钥或请求头
export function debugLog(tag: string, text: string) {
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    fs.appendFileSync(path.join(LOG_DIR, 'debug.log'), `[${new Date().toISOString()}] ${tag}\n${text.slice(0, 4000)}\n---\n`);
  } catch { /* ignore */ }
}

export async function callLLM(messages: Msg[], fetchImpl: FetchLike = fetch as any): Promise<string> {
  const key = process.env.DEEPSEEK_API_KEY?.trim();
  if (!key) throw new EngineConfigError('引擎未配置');
  const timeoutMs = Number(process.env.LLM_TIMEOUT_MS) || 120000;
  const ac = new AbortController();
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, rej) => {
    timer = setTimeout(() => { ac.abort(); rej(new LLMTimeoutError(`模型响应超时（${timeoutMs}ms）`)); }, timeoutMs);
  });
  const work = (async () => {
    let res: any;
    try {
      res = await fetchImpl(URL_, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({ model: 'deepseek-chat', messages, response_format: { type: 'json_object' }, temperature: 0.8 }),
        signal: ac.signal,
      });
    } catch (e) {
      if ((e as Error).name === 'AbortError') throw new LLMTimeoutError('模型响应超时');
      throw new LLMUpstreamError('无法连接模型服务');
    }
    if (!res.ok) {
      console.error('[llm] upstream status', res.status);
      throw new LLMUpstreamError(`模型服务返回 ${res.status}`);
    }
    const j = await res.json();
    const content = j?.choices?.[0]?.message?.content;
    if (typeof content !== 'string') throw new LLMUpstreamError('模型响应缺少内容');
    return content;
  })();
  work.catch(() => {});
  try {
    return await Promise.race([work, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

// 调用 + 解析校验；失败则把错误摘要附给模型重试一次
export async function runEngine(
  messages: Msg[],
  opts: ValidateOpts & { extraCheck?: (w: WorldCore) => string[]; call?: (m: Msg[]) => Promise<string> } = {},
): Promise<{ data: WorldCore; retries: number; raw: string }> {
  const call = opts.call ?? ((m: Msg[]) => callLLM(m));
  let msgs = messages;
  let lastErrors: string[] = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await call(msgs);
    const r = parseWorld(raw, opts);
    let errors = r.ok ? [] : r.errors;
    if (r.ok && opts.extraCheck) errors = opts.extraCheck(r.data);
    if (r.ok && !errors.length) return { data: r.data, retries: attempt, raw };
    lastErrors = errors;
    debugLog(`bad output attempt ${attempt + 1}: ${errors.join('; ')}`, raw);
    msgs = [...messages, { role: 'assistant', content: raw.slice(0, 6000) }, { role: 'user', content: `你上一次的输出未通过校验：${errors.join('；')}。请修正后重新输出完整的 JSON 对象，不要任何其他文字。` }];
  }
  throw new BadOutputError(lastErrors.join('; '));
}
