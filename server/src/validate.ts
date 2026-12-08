export type TimelineType = 'fact' | 'inference' | 'fiction';
export interface WorldCore {
  world_name: string;
  divergence_point: string;
  overview: string;
  timeline: { year: string; event: string; impact: string; type: TimelineType }[];
  civilization: { technology: string; society: string; culture: string; economy: string };
  daily_life: string;
  news: { date: string; headline: string; content: string }[];
  future: string;
}

export function stripFences(raw: string): string {
  let s = raw.trim();
  const m = s.match(/^```[a-zA-Z]*\s*\n?([\s\S]*?)\n?```$/);
  if (m) s = m[1].trim();
  return s;
}

const isStr = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export interface ValidateOpts { minTimeline?: number; maxTimeline?: number }
export type ParseResult = { ok: true; data: WorldCore } | { ok: false; errors: string[] };

export function parseWorld(raw: string, opts: ValidateOpts = {}): ParseResult {
  const minT = opts.minTimeline ?? 4;
  const maxT = opts.maxTimeline ?? 5;
  let obj: unknown;
  try {
    obj = JSON.parse(stripFences(raw));
  } catch (e) {
    return { ok: false, errors: ['内容不是合法 JSON：' + (e as Error).message.slice(0, 100)] };
  }
  if (!isObj(obj)) return { ok: false, errors: ['顶层必须是 JSON 对象'] };
  const errs: string[] = [];
  for (const k of ['world_name', 'divergence_point', 'overview', 'daily_life', 'future'])
    if (!isStr(obj[k])) errs.push(`字段 ${k} 缺失或不是非空字符串`);
  if (isStr(obj.overview)) {
    const n = [...obj.overview].length;
    if (n < 100 || n > 400) errs.push(`overview 为 ${n} 字，应为 150–250 字`);
  }
  const tl = obj.timeline;
  if (!Array.isArray(tl)) errs.push('timeline 必须是数组');
  else {
    if (tl.length < minT || tl.length > maxT) errs.push(`timeline 有 ${tl.length} 条，应为 ${minT}–${maxT} 条`);
    tl.forEach((n, i) => {
      if (!isObj(n)) return errs.push(`timeline[${i}] 不是对象`);
      for (const k of ['year', 'event', 'impact']) if (!isStr(n[k])) errs.push(`timeline[${i}].${k} 缺失`);
      if (n.type !== 'fact' && n.type !== 'inference' && n.type !== 'fiction')
        errs.push(`timeline[${i}].type 非法（只能是 fact/inference/fiction）`);
    });
    if (!tl.some((n) => isObj(n) && n.type === 'fact')) errs.push('timeline 至少需要 1 个 fact 节点');
    if (!tl.some((n) => isObj(n) && n.type === 'inference')) errs.push('timeline 至少需要 1 个 inference 节点');
  }
  const c = obj.civilization;
  if (!isObj(c)) errs.push('civilization 必须是对象');
  else for (const k of ['technology', 'society', 'culture', 'economy']) if (!isStr(c[k])) errs.push(`civilization.${k} 缺失`);
  const nw = obj.news;
  if (!Array.isArray(nw)) errs.push('news 必须是数组');
  else {
    if (nw.length !== 3) errs.push(`news 有 ${nw.length} 条，必须恰好 3 条`);
    nw.forEach((n, i) => {
      if (!isObj(n)) return errs.push(`news[${i}] 不是对象`);
      for (const k of ['date', 'headline', 'content']) if (!isStr(n[k])) errs.push(`news[${i}].${k} 缺失`);
    });
  }
  if (errs.length) return { ok: false, errors: errs };
  const o = obj as Record<string, any>;
  return {
    ok: true,
    data: {
      world_name: o.world_name, divergence_point: o.divergence_point, overview: o.overview,
      timeline: o.timeline.map((n: any) => ({ year: n.year, event: n.event, impact: n.impact, type: n.type })),
      civilization: { technology: o.civilization.technology, society: o.civilization.society, culture: o.civilization.culture, economy: o.civilization.economy },
      daily_life: o.daily_life,
      news: o.news.map((n: any) => ({ date: n.date, headline: n.headline, content: n.content })),
      future: o.future,
    },
  };
}
