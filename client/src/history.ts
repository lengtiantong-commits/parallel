import type { WorldArchive } from './types';

export interface HistoryItem {
  world_id: string;
  world_name: string;
  conditions: string[]; // 初始假设 + 历次续推条件
  data: WorldArchive;
  created_at: string;
  updated_at: string;
}

const KEY = 'parallel.history.v1';
const MAX = 20;

function valid(x: unknown): x is HistoryItem {
  const i = x as HistoryItem;
  return !!i && typeof i === 'object' && typeof i.world_id === 'string' && typeof i.world_name === 'string'
    && Array.isArray(i.conditions) && i.conditions.length > 0 && i.conditions.every((c) => typeof c === 'string')
    && typeof i.created_at === 'string' && typeof i.updated_at === 'string'
    && !!i.data && typeof i.data === 'object' && typeof i.data.world_id === 'string'
    && typeof i.data.overview === 'string' && typeof i.data.daily_life === 'string' && typeof i.data.future === 'string'
    && Array.isArray(i.data.timeline) && Array.isArray(i.data.news)
    && !!i.data.civilization && typeof i.data.civilization === 'object';
}

export function loadHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter(valid).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  } catch {
    return [];
  }
}

function save(items: HistoryItem[]): HistoryItem[] {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch (e) {
    console.warn('[history] 存储失败', e);
  }
  return items;
}

export function upsertHistory(data: WorldArchive, conditions: string[]): HistoryItem[] {
  const now = new Date().toISOString();
  const list = loadHistory();
  const old = list.find((i) => i.world_id === data.world_id);
  const item: HistoryItem = {
    world_id: data.world_id, world_name: data.world_name, conditions, data,
    created_at: old?.created_at ?? now, updated_at: now,
  };
  const next = [item, ...list.filter((i) => i.world_id !== data.world_id)].slice(0, MAX);
  return save(next);
}

export function removeHistory(id: string): HistoryItem[] {
  return save(loadHistory().filter((i) => i.world_id !== id));
}

export function clearHistory(): HistoryItem[] {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  return [];
}
