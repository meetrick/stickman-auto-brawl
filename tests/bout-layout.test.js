import test from 'node:test';
import assert from 'node:assert/strict';
import { createBout, normalizeBoutLayout } from '../bout-setup.js?v=20261205-discipline-weight';
import { MotionDirector, visualPose } from '../motion-director.js?v=20261205-discipline-weight';

test('the real diagonal preset is selectable and safe while the level preset keeps equal floor depth',()=>{
  for(const value of [null,'constructor','bad','LEVEL'])assert.equal(normalizeBoutLayout(value),'level');
  const w=createBout(['Judo','Kickboxing'],'diagonal'),level=createBout();
  assert.equal(w.fighters[1].y-w.fighters[0].y,70);assert.equal(w.fighters[1].x-w.fighters[0].x,60);
  assert.equal(w.fighters[1].facing,-1);assert.equal(level.fighters[0].y,level.fighters[1].y);
  assert.equal(w.showcase,false);assert.equal(w.stats.hits,0);assert.equal(w.teams.length,2);
});
test('real diagonal live bouts reproduce actual hits and results with or without the renderer',()=>{
  for(const styles of [['Boxing','Taekwondo'],['Judo','Kickboxing']]){
    const a=createBout(styles,'diagonal',72),b=createBout(styles,'diagonal',72),d=new MotionDirector();let first=null;
    while(!a.finished){a.update();b.update();d.observe(a);for(const f of a.fighters)d.poseFor(f,a.time);if(first==null&&a.stats.hits)first=a.time;}
    assert.ok(first<5);assert.ok(a.stats.hits>5);assert.equal(a.timedOut,false);assert.deepEqual(a.fighters,b.fighters);assert.deepEqual(a.standings,b.standings);assert.equal(a.rng(),b.rng());
  }
});
test('small depth headings add a bounded torso turn without altering the committed floor line',()=>{
  const w=createBout(),[f,t]=w.fighters;Object.assign(f,{x:500,y:400,cooldown:0});Object.assign(t,{x:550,y:412});
  f.startAttack('Punch',t);f.attack.elapsed=f.attack.contactAt;const before=structuredClone(f);
  const p=visualPose(f);assert.ok(Math.abs(p.torsoYaw)>0&&Math.abs(p.torsoYaw)<.11);assert.ok(Math.abs(p.front.tip[1])<1e-6);assert.ok(Math.abs(p.back.tip[1])<1e-6);
  assert.deepEqual(structuredClone(f),before);
});
