import { useCallback, useRef, useState } from 'react';
import { continueWorld, generateWorld } from './api';
import { clearHistory, loadHistory, removeHistory, upsertHistory } from './history';
import type { HistoryItem } from './history';
import type { WorldArchive } from './types';
import Terminal from './pages/Terminal';
import Simulation from './pages/Simulation';
import Archive from './pages/Archive';

type View = 'terminal' | 'simulating' | 'archive';
type Task = { kind: 'generate' | 'continue'; text: string };

export default function App() {
  const [view, setView] = useState<View>('terminal');
  const [hypothesis, setHypothesis] = useState('');
  const [world, setWorld] = useState<WorldArchive | null>(null);
  const [conditions, setConditions] = useState<string[]>([]);
  const [task, setTask] = useState<Task | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(() => loadHistory());
  const busy = useRef(false);

  const run = useCallback(async (t: Task) => {
    if (busy.current) return; // 防重复提交
    busy.current = true;
    setError(null);
    setTask(t);
    setView('simulating');
    try {
      if (t.kind === 'generate') {
        const data = await generateWorld(t.text);
        const chain = [data.hypothesis || t.text];
        setWorld(data);
        setConditions(chain);
        setHistory(upsertHistory(data, chain));
      } else {
        if (!world) throw new Error('当前没有可续推的世界');
        const data = await continueWorld(world, t.text);
        const chain = [...conditions, t.text];
        setWorld(data);
        setConditions(chain);
        setHistory(upsertHistory(data, chain));
      }
      setView('archive');
    } catch (e) {
      setError(e instanceof Error ? e.message : '未知错误');
    } finally {
      busy.current = false;
    }
  }, [world, conditions]);

  const submit = () => {
    const t = hypothesis.trim();
    if (t) run({ kind: 'generate', text: t });
  };

  const open = (item: HistoryItem) => {
    setWorld(item.data);
    setConditions(item.conditions);
    setView('archive');
  };

  // 失败返回：续推失败回到原档案，否则回终端
  const back = () => {
    setError(null);
    setView(task?.kind === 'continue' && world ? 'archive' : 'terminal');
  };

  return (
    <div className="screen">
      <div className="scanlines" aria-hidden />
      {view === 'terminal' && (
        <Terminal
          value={hypothesis}
          onChange={setHypothesis}
          onSubmit={submit}
          history={history}
          onOpen={open}
          onDelete={(id) => setHistory(removeHistory(id))}
          onClear={() => setHistory(clearHistory())}
        />
      )}
      {view === 'simulating' && (
        <Simulation
          hypothesis={task?.kind === 'continue' ? `${conditions[0] ?? ''} ＋ ${task.text}` : (task?.text ?? '')}
          error={error}
          onRetry={() => task && run(task)}
          onBack={back}
        />
      )}
      {view === 'archive' && world && (
        <Archive
          world={world}
          conditions={conditions}
          onBack={() => setView('terminal')}
          onContinue={(text) => run({ kind: 'continue', text })}
          onRegenerate={() => run({ kind: 'generate', text: world.hypothesis })}
        />
      )}
    </div>
  );
}
