import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../app.js?v=20261201-discipline-motion';
import { readyOnLine } from '../combat-line.js?v=20261201-discipline-motion';
import { STYLE_NAMES } from '../styles.js?v=20261201-discipline-motion';
import { MotionDirector } from '../motion-director.js?v=20261201-discipline-motion';
function duel(style, offset) {
  const w=new Match(12,2,{styles:[style,style],personalities:['Aggressive','Aggressive']}),[f,t]=w.fighters;
  Object.assign(f,{x:500,y:360,cooldown:0});Object.assign(t,{x:500+offset[0],y:360+offset[1],cooldown:0});return w;
}
test('all five disciplines engage diagonal, mirrored and vertical final duels without a turn queue',()=>{
  for(const style of STYLE_NAMES)for(const offset of [[60,60],[-60,60],[0,80],[60,-60]]){
    const w=duel(style,offset);let firstAttack=null;
    for(let tick=0;tick<720&&!w.stats.hits;tick++){
      w.update();if(firstAttack==null&&w.fighters.some(f=>f.attack))firstAttack=w.time;
      for(const f of w.fighters)if(f.attack?.line)assert.ok(Math.abs(f.attack.line.dy/f.attack.line.dx)<=.220001);
    }
    assert.ok(firstAttack<3,`${style}/${offset} first attack ${firstAttack}`);
    assert.ok(w.stats.hits>0,`${style}/${offset} must make contact within six seconds`);
    assert.ok(w.fighters.every(f=>f.z===0||f.collateralActive||f.landing>0));
  }
});
test('wall-edge goals stay within bounds and inside a reachable side sector',()=>{
  const w=new Match(12,6,{styles:Array(6).fill('Judo')});
  w.fighters.forEach((f,i)=>{f.x=100+(i%2)*30;f.y=245+Math.floor(i/2)*40;});w.navigation.plan(w);
  assert.equal(w.navigation.plans.size,6);
  for(const plan of w.navigation.plans.values()){
    const t=w.fighters[plan.targetId];assert.ok(readyOnLine(plan.goal,t));assert.ok(Math.hypot(plan.goal.x-t.x,plan.goal.y-t.y)<55);
    assert.ok(plan.goal.x>=100&&plan.goal.y>=245);
  }
});
test('small target jitter retains the reserved side and lane instead of orbiting to another slot',()=>{
  const w=new Match(12,2);w.navigation.plan(w);
  const before=[...w.navigation.plans].sort((a,b)=>a[0]-b[0]).map(([id,p])=>[id,p.side,p.lane]);
  w.time=.21;w.fighters[1].y+=.5;w.navigation.plan(w);
  assert.deepEqual([...w.navigation.plans].sort((a,b)=>a[0]-b[0]).map(([id,p])=>[id,p.side,p.lane]),before);
});
test('a nearly aligned counter or combo steps briefly without discarding its opportunity',()=>{
  for(const counter of [true,false]){
    const w=duel('Boxing',[50,24]),[f,t]=w.fighters;t.readyAt=100;
    if(counter){f.counterTargetId=t.id;f.counterUntil=.7;}else{f.followUp='Kick';f.followUpUntil=.65;}
    f.think(1/120,w);assert.equal(f.intent,'align');assert.equal(f.attack,null);
    if(counter)assert.equal(f.counterTargetId,t.id);else assert.equal(f.followUp,'Kick');
    for(let i=0;i<60&&!f.attack;i++)w.update();
    assert.ok(f.attack);assert.equal(f.attack.name,counter?'Punch':'Kick');assert.equal(f.intent,counter?'counter':'combo');
  }
});
test('seeded crowd contact events satisfy their captured corridors and rendering cannot alter outcomes',()=>{
  for(const count of [6,12,24]){
    const options={names:Array.from({length:count},(_,i)=>`TEAM ${i%3}`)},a=new Match(72,count,options),b=new Match(72,count,options),d=new MotionDirector();let contacts=0;
    while(!a.finished){
      a.update();b.update();d.observe(a);for(const f of a.fighters)d.poseFor(f,a.time);
      for(const e of a.events)if(e.type==='hit'&&e.time===a.time&&e.floorLine){
        contacts++;const l=e.floorLine,x=e.x-l.x,y=e.y-l.y,along=x*l.dx+y*l.dy,lateral=-x*l.dy+y*l.dx;
        assert.ok(Math.abs(lateral)<=l.halfWidth+1e-8);assert.ok(along>=-l.back-1e-8&&along<=l.reach+1e-8);
      }
    }
    assert.ok(contacts>10);assert.deepEqual(a.fighters,b.fighters);assert.deepEqual(a.teamStandings,b.teamStandings);assert.equal(a.rng(),b.rng());
  }
});
