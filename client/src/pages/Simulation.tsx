import { useEffect, useState } from 'react';
import { AlertTriangle, RotateCw, ArrowLeft } from 'lucide-react';

const STAGES = ['正在分析初始假设。', '正在推演历史发展。', '正在构建社会结构。', '正在生成世界档案。'];

interface Props { hypothesis: string; error: string | null; onRetry: () => void; onBack: () => void }

export default function Simulation({ hypothesis, error, onRetry, onBack }: Props) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    if (error) return;
    setStage(0);
    const t = setInterval(() => setStage((s) => Math.min(s + 1, STAGES.length - 1)), 1800);
    return () => clearInterval(t);
  }, [error]);

  return (
    <main className="page simulation">
      <h1 className="glow">SIMULATION IN PROGRESS</h1>
      <p className="hyp">假设 &gt; {hypothesis}</p>

      <section className="panel">
        <ol className="stages">
          {STAGES.map((s, i) => {
            const st = error && i === stage ? 'failed' : i < stage ? 'done' : i === stage ? 'active' : 'wait';
            return (
              <li key={s} className={st}>
                <span className="mark">{st === 'done' ? '[ OK ]' : st === 'active' ? '[ .. ]' : st === 'failed' ? '[FAIL]' : '[    ]'}</span>
                <span>{`${i + 1}. ${s}`}</span>
                {st === 'active' && <span className="cursor" />}
              </li>
            );
          })}
        </ol>
        {!error && <div className="progress" role="progressbar" aria-label="模拟进行中"><div className="bar" /></div>}
        {!error && <p className="muted">STATUS: {STAGES[stage]} 请勿重复提交。</p>}
      </section>

      {error && (
        <section className="panel error-panel" role="alert">
          <p className="err-title"><AlertTriangle size={16} /> 模拟失败 / SIMULATION FAILED</p>
          <p className="muted">{error}</p>
          <div className="actions">
            <button className="btn" onClick={onBack}><ArrowLeft size={16} /> 返回终端</button>
            <button className="btn primary" onClick={onRetry}><RotateCw size={16} /> 重试</button>
          </div>
        </section>
      )}
    </main>
  );
}
