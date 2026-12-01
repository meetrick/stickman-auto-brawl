import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Match as After } from '../app.js';
if (!process.argv[2]) throw new Error('Usage: node scripts/compare-directional.mjs /path/to/archived-baseline');
const { Match: Before } = await import(pathToFileURL(resolve(process.argv[2], 'app.js')).href);
const rows=[];
for(const count of [2,6,12,24])for(const seed of [1,12,72,987])for(const [version,Match]of [['before',Before],['after',After]]){
 const w=new Match(seed,count,count===2?{styles:['Boxing','Taekwondo'],personalities:['Aggressive','Aggressive']}:{});
 if(count===2){Object.assign(w.fighters[0],{x:500,y:360,cooldown:0});Object.assign(w.fighters[1],{x:560,y:420,cooldown:0});}
 let first=null,deep=0,hits=0,overlap=0,pairs=0,ticks=0;
 while(!w.finished){w.update();if(first==null&&w.stats.hits)first=w.time;
  for(const e of w.events)if(e.type==='hit'&&e.time===w.time){hits++;if(Math.abs(e.y-w.fighters[e.source].y)>36)deep++;}
  if(++ticks%24===0){const f=w.fighters.filter(f=>f.alive&&f.heldBy==null&&f.z===0);for(let i=0;i<f.length;i++)for(let j=i+1;j<f.length;j++){pairs++;if(Math.hypot(f[i].x-f[j].x,f[i].y-f[j].y)<24)overlap++;}}
 }
 rows.push({count,seed,version,firstHit:first,time:w.time,hits,deep,overlap,pairs,timedOut:w.timedOut});
}
const summary=[];
for(const count of [2,6,12,24])for(const version of ['before','after']){
 const data=rows.filter(r=>r.count===count&&r.version===version),avg=k=>data.reduce((s,r)=>s+r[k],0)/data.length;
 summary.push({count,version,firstHit:+avg('firstHit').toFixed(2),duration:+avg('time').toFixed(1),hits:+avg('hits').toFixed(1),deep:data.reduce((s,r)=>s+r.deep,0),overlapPct:+(100*data.reduce((s,r)=>s+r.overlap,0)/data.reduce((s,r)=>s+r.pairs,0)).toFixed(2),timeouts:data.filter(r=>r.timedOut).length});
}

console.log(JSON.stringify({summary,rows},null,2));
