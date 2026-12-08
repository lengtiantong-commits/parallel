import fs from 'node:fs';
const O = 'D:/Claude/parallel/output/p4/';
const post = async (path, body) => {
  const t0 = Date.now();
  const r = await fetch('http://localhost:3001' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json();
  return { status: r.status, sec: ((Date.now() - t0) / 1000).toFixed(1), j };
};
const Q = [['t01','如果恐龙没有灭绝？'],['t02','如果人类从未发明电？'],['t03','如果人类可以永生？'],['t04','如果地球没有月亮？']];
const sum = [];
let t01;
for (const [id, h] of Q) {
  const r = await post('/api/generate', { hypothesis: h });
  console.log(id, r.status, r.sec);
  if (!r.j.ok) { sum.push({ id, status: r.status, err: r.j.error }); continue; }
  fs.writeFileSync(O + id + '.json', JSON.stringify(r.j.data, null, 1));
  if (id === 't01') t01 = r.j.data;
  sum.push({ id, sec: r.sec });
}
if (t01) {
  const r = await post('/api/continue', { world: t01, condition: '如果这个世界里出现了第一批人类，并开始与当地文明接触？' });
  console.log('t05', r.status, r.sec);
  if (r.j.ok) fs.writeFileSync(O + 't05.json', JSON.stringify(r.j.data, null, 1));
  sum.push({ id: 't05', status: r.status, sec: r.sec, err: r.j.error });
}
fs.writeFileSync(O + 'matrix-summary.json', JSON.stringify(sum, null, 1));
