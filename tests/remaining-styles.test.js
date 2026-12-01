import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../app.js?v=20261201-grounded-exchanges';
import { cinematicSample, rigPose } from '../cinematic-rig.js?v=20261201-grounded-exchanges';
import { contactCues } from '../exchange-motion.js?v=20261201-grounded-exchanges';
const dist = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
function attack(style, name, variant=0) {
  const w=new Match(12,2,{styles:[style,'Boxing']}),[f,target]=w.fighters;
  Object.assign(f,{x:500,y:400,cooldown:0});Object.assign(target,{x:540,y:400,readyAt:100});
  f.attackVariants[name]=variant;assert.ok(f.startAttack(name,target));return {w,f,target};
}
function at(f, fraction=1) {f.attack.elapsed=f.attack.contactAt*fraction;const s=cinematicSample(f);return {...s,p:rigPose(s.rig,s.contacts)};}
test('ninja palms alternate hands from a low stance; rising palms do not borrow boxing posture',()=>{
  const a=at(attack('Ninja','Punch',0).f),b=at(attack('Ninja','Punch',1).f),up=at(attack('Ninja','Uppercut').f),box=at(attack('Boxing','Uppercut').f);
  assert.equal(a.clip,'ninjaPalm');assert.equal(b.clip,'ninjaBackPalm');assert.equal(up.clip,'risingPalm');
  assert.ok(dist(a.p.shoulder,a.p.main.tip)>45);assert.ok(dist(b.p.shoulder,b.p.off.tip)>45);
  assert.ok(a.p.hip[1]>-35);assert.ok(up.p.hip[1]>box.p.hip[1]+8);
});
test('ninja rush remains low and distinct from the generic running dash through its full cycle',()=>{
  const {f}=attack('Ninja','Dash');
  for(let i=0;i<=120;i++){
    f.attack.elapsed=f.attack.duration*i/120;const s=cinematicSample(f),p=rigPose(s.rig,s.contacts);
    assert.equal(s.clip,'rush');assert.equal(f.z,0);assert.ok(p.hip[1]>-36);
    for(const limb of [p.main,p.off]){assert.ok(Math.abs(dist(p.shoulder,limb.joint)-23)<1e-6);assert.ok(Math.abs(dist(limb.joint,limb.tip)-23)<1e-6);}
  }
  assert.ok(at(f).rig[3]>.9);
});
test('low sweeps buckle the standing victim instead of producing the head-hit silhouette',()=>{
  const {w,f,target}=attack('Ninja','Kick');w.rng=()=>.5;f.hit(target,w,'Kick');w.time=.025;
  const cue=contactCues(w).get(target.id),s=cinematicSample(target,cue),p=rigPose(s.rig,s.contacts);
  assert.equal(cue.kind,'low');assert.equal(s.reaction,'low');assert.ok(p.hip[1]>-38);
  assert.equal(target.z,0);assert.equal(target.vz,0);assert.ok(s.contacts.every(Boolean));
  assert.ok(Math.abs(p.front.tip[1])<1e-6&&Math.abs(p.back.tip[1])<1e-6);
});
