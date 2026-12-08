import fs from 'node:fs';
const O='D:/Claude/parallel/output/p4/';
for (const id of ['t01','t02','t03','t04','t05']) {
  const w=JSON.parse(fs.readFileSync(O+id+'.json','utf8'));
  const c={fact:0,inference:0,fiction:0}; w.timeline.forEach(t=>c[t.type]++);
  console.log(id,w.world_id,w.world_name,'ov',[...w.overview].length,'tl',w.timeline.length,JSON.stringify(c),'news',w.news.length);
}
const a=JSON.parse(fs.readFileSync(O+'t01.json','utf8')),b=JSON.parse(fs.readFileSync(O+'t05.json','utf8'));
console.log('name',a.world_name===b.world_name,'div',a.divergence_point===b.divergence_point,'id',a.world_id===b.world_id,'hyp',a.hypothesis===b.hypothesis);
console.log('old tl kept',a.timeline.every((n,i)=>JSON.stringify(n)===JSON.stringify(b.timeline[i])),a.timeline.length,'->',b.timeline.length);
