import type { WorldArchive } from './types';

const API_BASE = 'http://localhost:3001';

async function post<T>(path: string, payload: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('无法连接服务器，请稍后重试');
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) throw new Error(json?.error ?? `服务器错误（${res.status}）`);
  return json.data as T;
}

export async function generateWorld(hypothesis: string): Promise<WorldArchive> {
  return post<WorldArchive>('/api/generate', { hypothesis });
}

export async function continueWorld(world: WorldArchive, condition: string): Promise<WorldArchive> {
  return post<WorldArchive>('/api/continue', { world, condition });
}
