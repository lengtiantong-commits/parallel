// 测试用预加载：仅拦截发往 api.deepseek.com 的 fetch，不改任何项目文件
const orig = globalThis.fetch;
const mode = process.env.FAIL_MODE || 'down';
globalThis.fetch = (url, init) => {
  if (String(url).includes('api.deepseek.com')) {
    if (mode === 'hang') return new Promise((_, rej) => init?.signal?.addEventListener('abort', () => { const e = new Error('aborted'); e.name = 'AbortError'; rej(e); }));
    return Promise.reject(new TypeError('fetch failed'));
  }
  return orig(url, init);
};
