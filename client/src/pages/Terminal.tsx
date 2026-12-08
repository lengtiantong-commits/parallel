import { useEffect, useState } from 'react';
import { Dices, Play, Terminal as TermIcon, Trash2 } from 'lucide-react';
import type { HistoryItem } from '../history';

const EXAMPLES = ['如果恐龙没有灭绝？', '如果人类可以永生？', '如果地球没有月亮？', '如果人类从未发明电力？', '如果互联网从未诞生？'];

const WELCOME = ['欢迎进入平行世界研究所。', '每一个不同的选择，都可能创造一个不同的世界。', '请输入你的世界假设。'];

function useTypewriter(lines: string[], speed = 28) {
  const total = lines.join('\n').length;
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= total) return;
    const t = setTimeout(() => setN((v) => v + 1), speed);
    return () => clearTimeout(t);
  }, [n, total, speed]);
  let left = n;
  const out = lines.map((l) => {
    const part = l.slice(0, Math.max(0, left));
    left -= l.length + 1;
    return part;
  });
  const active = Math.min(lines.length - 1, Math.max(0, out.findIndex((p, i) => p.length < lines[i].length)));
  return { out, active: out.every((p, i) => p.length === lines[i].length) ? lines.length - 1 : active };
}

interface Props {
  value: string; onChange: (v: string) => void; onSubmit: () => void;
  history: HistoryItem[]; onOpen: (i: HistoryItem) => void; onDelete: (id: string) => void; onClear: () => void;
}

export default function Terminal({ value, onChange, onSubmit, history, onOpen, onDelete, onClear }: Props) {
  const { out, active } = useTypewriter(WELCOME);
  const random = () => onChange(EXAMPLES[Math.floor(Math.random() * EXAMPLES.length)]);
  const len = [...value].length;
  const over = len > 200;

  return (
    <main className="page terminal">
      <header className="brand">
        <div className="logo glow" aria-label="PARALLEL">PARALLEL<span className="logo-mark">║</span></div>
        <h1 className="glow">PARALLEL RESEARCH INSTITUTE</h1>
        <h2>UNIVERSE SIMULATION TERMINAL</h2>
      </header>

      <div className="status-line">
        <span><i className="dot" /> SYSTEM ONLINE</span>
        <span>SIM-CORE: READY</span>
        <span>DIMENSIONS INDEXED: ∞</span>
        <span>CLEARANCE: LEVEL 4</span>
      </div>

      <section className="panel welcome">
        {out.map((l, i) => (
          <p key={i} className={i === 0 ? 'glow' : ''}>
            {l}
            {i === active && <span className="cursor" />}
          </p>
        ))}
      </section>

      <section className="panel input-panel">
        <label htmlFor="hyp" className="label"><TermIcon size={14} /> WORLD HYPOTHESIS &gt;</label>
        <textarea
          id="hyp"
          value={value}
          rows={3}
          placeholder="如果……？"
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              if (value.trim() && !over) onSubmit();
            }
          }}
        />
        <div className="row">
          <span className={over ? 'count warn' : 'count'}>{len}/200</span>
          <div className="actions">
            <button className="btn" onClick={random}><Dices size={16} /> 随机假设</button>
            <button className="btn primary" disabled={!value.trim() || over} onClick={onSubmit}><Play size={16} /> 开始模拟</button>
          </div>
        </div>
      </section>

      <section className="examples">
        <div className="label">推荐示例 / SAMPLE HYPOTHESES</div>
        <ul>
          {EXAMPLES.map((e) => (
            <li key={e}><button className="example" onClick={() => onChange(e)}>&gt; {e}</button></li>
          ))}
        </ul>
      </section>

      {history.length > 0 && (
        <section className="panel history">
          <div className="history-head">
            <div className="label">研究档案 / HISTORY（{history.length}/20）</div>
            <button className="btn small" onClick={() => { if (confirm('清空全部历史记录？')) onClear(); }}><Trash2 size={14} /> 清空全部</button>
          </div>
          <ul>
            {history.map((h) => (
              <li key={h.world_id}>
                <button className="h-open" onClick={() => onOpen(h)}>
                  <span className="h-name">{h.world_name}</span>
                  <span className="h-meta">{h.world_id} · 更新 {new Date(h.updated_at).toLocaleString('zh-CN', { hour12: false })}</span>
                  <span className="h-hyp">&gt; {h.conditions[0]}{h.conditions.length > 1 ? `（+${h.conditions.length - 1} 次续推）` : ''}</span>
                </button>
                <button className="btn small" aria-label={`删除 ${h.world_name}`} onClick={() => onDelete(h.world_id)}><Trash2 size={14} /></button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
