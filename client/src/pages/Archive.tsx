import { ArrowLeft, RefreshCw, Send } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import type { TimelineType, WorldArchive } from '../types';

const TAG: Record<TimelineType, string> = { fact: 'FACT', inference: 'INFERENCE', fiction: 'FICTION' };

function Corners() {
  return (
    <>
      <span className="corner tl" /><span className="corner tr" /><span className="corner bl" /><span className="corner br" />
    </>
  );
}

function Section({ code, title, children }: { code: string; title: string; children: ReactNode }) {
  return (
    <section className="panel dossier-section">
      <Corners />
      <h3><span className="code">{code}</span> {title}</h3>
      {children}
    </section>
  );
}

interface Props {
  world: WorldArchive; conditions: string[]; onBack: () => void;
  onContinue: (text: string) => void; onRegenerate: () => void;
}

export default function Archive({ world, conditions, onBack, onContinue, onRegenerate }: Props) {
  const [cond, setCond] = useState('');
  const clen = [...cond].length;
  const over = clen > 200;
  const c = world.civilization;
  const time = new Date(world.generated_at).toLocaleString('zh-CN', { hour12: false });
  return (
    <main className="page archive">
      <header className="dossier-head panel">
        <Corners />
        <div className="stamp">机密 · CONFIDENTIAL</div>
        <div className="file-no">FILE NO. {world.world_id}</div>
        <h1 className="glow">{world.world_name}</h1>
        <dl className="meta">
          <div><dt>世界编号</dt><dd>{world.world_id}</dd></div>
          <div><dt>生成时间</dt><dd>{time}</dd></div>
          <div><dt>模拟状态</dt><dd className="ok">● SIMULATION COMPLETE</dd></div>
          <div className="wide"><dt>初始假设</dt><dd>{world.hypothesis}</dd></div>
          <div className="wide">
            <dt>条件链</dt>
            <dd>
              <ol className="chain">
                {conditions.map((c, i) => <li key={i}><span className="idx">{i === 0 ? '初始' : `续推 ${i}`}</span> {c}</li>)}
              </ol>
            </dd>
          </div>
          <div className="wide"><dt>分歧点</dt><dd>{world.divergence_point}</dd></div>
        </dl>
      </header>

      <Section code="A" title="世界概述 / OVERVIEW"><p className="body">{world.overview}</p></Section>

      <Section code="B" title="历史时间线 / TIMELINE">
        <ol className="timeline">
          {world.timeline.map((t, i) => (
            <li key={i}>
              <div className="t-head">
                <span className="year">{t.year}</span>
                <span className={`tag ${t.type}`}>{TAG[t.type]}</span>
              </div>
              <p className="event">{t.event}</p>
              <p className="impact">影响：{t.impact}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section code="C" title="文明与社会 / CIVILIZATION">
        <div className="grid4">
          {([['科技 TECH', c.technology], ['社会 SOCIETY', c.society], ['文化 CULTURE', c.culture], ['经济 ECONOMY', c.economy]] as const).map(([k, v]) => (
            <div className="cell" key={k}><h4>{k}</h4><p>{v}</p></div>
          ))}
        </div>
      </Section>

      <Section code="D" title="普通人的生活 / DAILY LIFE"><p className="body paper">{world.daily_life}</p></Section>

      <Section code="E" title="平行世界新闻 / NEWS">
        <div className="news">
          {world.news.map((n, i) => (
            <article key={i}>
              <div className="date">{n.date}</div>
              <h4>{n.headline}</h4>
              <p>{n.content}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section code="F" title="未来预测 / FORECAST · +100Y"><p className="body">{world.future}</p></Section>

      <footer className="panel continue">
        <label className="label" htmlFor="cond">继续推演 / CONTINUE SIMULATION</label>
        <textarea
          id="cond" rows={2} value={cond} placeholder="在当前世界中增加一项新条件……"
          onChange={(e) => setCond(e.target.value)}
        />
        <div className="row">
          <span className={over ? 'count warn' : 'count'}>{clen}/200</span>
          <div className="actions">
            <button className="btn" onClick={onBack}><ArrowLeft size={16} /> 返回终端</button>
            <button className="btn" onClick={onRegenerate}><RefreshCw size={16} /> 重新生成</button>
            <button className="btn primary" disabled={!cond.trim() || over} onClick={() => onContinue(cond.trim())}><Send size={16} /> 继续推演</button>
          </div>
        </div>
      </footer>
    </main>
  );
}
