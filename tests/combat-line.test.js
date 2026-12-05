import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../app.js?v=20261205-discipline-weight';
import { strikeContains, readyOnLine } from '../combat-line.js?v=20261205-discipline-weight';
import { alignContact } from '../exchange-motion.js?v=20261205-discipline-weight';
import { visualPose } from '../motion-director.js?v=20261205-discipline-weight';
function scene(name='Punch') {
  const w=new Match(12,2,{styles:['Boxing','Taekwondo']}),[f,t]=w.fighters;
  Object.assign(f,{x:500,y:400,cooldown:0,readyAt:100});Object.assign(t,{x:550,y:400,readyAt:100,facing:-1});
  assert.ok(f.startAttack(name,t));return {w,f,t};
}
test('a shallow committed attack accepts its corridor and rejects the old broad half-plane before RNG',()=>{
  const {w,f,t}=scene();const direction={dx:f.attack.dx,dy:f.attack.dy};t.y=445;
  assert.equal(strikeContains(f,t),false);w.rng=()=>{throw Error('a miss consumed crit RNG');};
  assert.equal(f.hit(t,w,'Punch'),false);assert.equal(t.hp,t.maxHp);
  f.updateAttack(.11,w);assert.equal(w.stats.hits,0);assert.equal(f.attack.resolved,false);
  assert.deepEqual({dx:f.attack.dx,dy:f.attack.dy},direction);
});
test('near shallow diagonals align but vertical approaches cannot be treated as ready',()=>{
  const {f,t}=scene();t.y=412;f.attack=null;f.cooldown=0;f.startAttack('Punch',t);
  assert.equal(readyOnLine(f,t),true);assert.equal(strikeContains(f,t),true);
  assert.ok(Math.abs(f.attack.dy/f.attack.dx)<=.22);
  t.x=f.x;t.y=440;assert.equal(readyOnLine(f,t),false);assert.equal(strikeContains(f,t),false);
});
test('targets that leave the floor corridor are neither hit nor magnetically reached by the renderer',()=>{
  const {w,f,t}=scene();f.attack.elapsed=f.attack.contactAt;t.y+=42;
  const p=visualPose(f),tp=visualPose(t);
  assert.equal(alignContact(f,p,t,tp,1,1),p);assert.equal(f.hit(t,w,'Punch'),false);
});
test('successful contact stores its original floor point instead of following knockback',()=>{
  const {w,f,t}=scene();w.rng=()=>.5;f.attack.elapsed=f.attack.contactAt;f.hit(t,w,'Punch');
  const fixed={...f.attack.contactPoint};assert.equal(fixed.targetId,t.id);
  const p=visualPose(f),tp=visualPose(t),first=alignContact(f,p,t,tp,1,1);
  t.x+=100;t.y+=45;const after=alignContact(f,p,t,tp,1,1);
  assert.deepEqual(after,first);assert.deepEqual(f.attack.contactPoint,fixed);
});
test('rush collision covers the distance travelled between checks without widening sideways',()=>{
  const {f,t}=scene('Dash');f.x=620;f.attack.lastX=500;
  assert.equal(strikeContains(f,t),true);t.y=440;assert.equal(strikeContains(f,t),false);
});
test('back-facing and excessive-height contacts miss while grab release still follows the real hold',()=>{
  const {f,t}=scene();t.x=450;assert.equal(strikeContains(f,t),false);
  t.x=550;t.z=90;assert.equal(strikeContains(f,t),false);
  const g=scene('Grab');g.w.rng=()=>.5;g.t.x=535;
  for(let i=0;i<90;i++)g.w.update();assert.equal(g.w.stats.moves?.Grab,1);
});
