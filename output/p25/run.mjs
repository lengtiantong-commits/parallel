import fs from 'fs';
const post=async(u,b)=>(await fetch('http://localhost:3001'+u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)})).text();
const hs=["如果恐龙没有灭绝？","如果人类从未发明电？","如果人类可以永生？","如果地球没有月亮？"];
for(let i=0;i<4;i++){const t=await post('/api/generate',{hypothesis:hs[i]});fs.writeFileSync(`t0${i+1}.json`,t);console.log(i+1,t.length);}
const w=JSON.parse(fs.readFileSync('t01.json','utf8')).data;
fs.writeFileSync('t05-continue.json',await post('/api/continue',{world:w,condition:"如果人类与恐龙建立了文明？"}));
