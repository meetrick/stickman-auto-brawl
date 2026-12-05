import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../app.js?v=20261205-discipline-weight';
import { cinematicSample, rigPose } from '../cinematic-rig.js?v=20261205-discipline-weight';
import { contactCues } from '../exchange-motion.js?v=20261205-discipline-weight';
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

import { MotionDirector, visualPose } from '../motion-director.js?v=20261205-discipline-weight';
import { judoTurn } from '../grappling-motion.js?v=20261205-discipline-weight';
test('a real Judo hold pairs a turning grounded holder with a tucking victim and releases cleanly',()=>{
  const {w,f,target}=attack('Judo','Grab'),director=new MotionDirector();f.readyAt=100;w.rng=()=>.5;
  let holds=0, low=false, turned=false, prior=null, sawRelease=false;
  for(let tick=0;tick<110;tick++){
    w.update();const before=structuredClone(w.fighters);director.observe(w);
    const p=director.poseFor(f,w.time),tp=director.poseFor(target,w.time);
    if(target.heldBy===f.id){
      holds++;assert.equal(f.z,0);assert.equal(tp.clip,'heldJudo');
      assert.ok(Math.abs(dist(p.shoulder,p.main.joint)-23)<1e-6);assert.ok(Math.abs(dist(p.main.joint,p.main.tip)-23)<1e-6);
      assert.ok(Math.abs(dist(tp.hip,tp.front.joint)-29)<1e-6);assert.ok(Math.abs(dist(tp.front.joint,tp.front.tip)-29)<1e-6);
      low ||= p.hip[1]>-33;turned ||= judoTurn(f)>2;prior=tp;
    } else if(prior&&!sawRelease){
      sawRelease=true;assert.ok(target.z>1);assert.ok(Math.abs(tp.rotation-prior.rotation)<.5);
    }
    assert.deepEqual(structuredClone(w.fighters),before);
  }
  assert.ok(holds>20&&low&&turned&&sawRelease);assert.equal(f.holdingId,null);assert.equal(target.heldBy,null);
  assert.equal(w.stats.hits,1);
});
test('failed and interrupted Judo grabs cannot retain a fake grip or throw turn',()=>{
  const {w,f,target}=attack('Judo','Grab');f.readyAt=100;target.x=1000;
  for(let i=0;i<30;i++)w.update();
  assert.equal(cinematicSample(f).clip,'gripMiss');assert.equal(judoTurn(f),0);assert.equal(target.heldBy,null);
  f.receiveHit(1,50,0,0);assert.equal(f.attack,null);assert.equal(judoTurn(f),0);
});
test('a KO immediately drops grappling presentation state and remains inert',()=>{
  const {w,f,target}=attack('Judo','Grab'),d=new MotionDirector();f.readyAt=100;
  while(target.heldBy==null&&w.time<.4)w.update();d.observe(w);d.poseFor(target,w.time);
  target.receiveHit(999,0,0,0);target.settleDeath(w);
  const p=d.poseFor(target,w.time+.01);assert.deepEqual(d.poseFor(target,w.time+10),p);assert.equal(target.z,0);
  assert.equal(visualPose(target).clip,undefined);
});

test('Kickboxing punches use their own squared guarded clips and recover to their own stance',()=>{
  for(const variant of [0,1]){
    const {f}=attack('Kickboxing','Punch',variant);const s=at(f);
    assert.equal(s.clip,variant?'kickCross':'kickJab');assert.ok(s.rig[3]>.6);
    assert.ok(dist(s.p.shoulder,(variant?s.p.off:s.p.main).tip)>45);
    const start=at(f,0).rig;f.attack.elapsed=f.attack.duration;
    assert.deepEqual(cinematicSample(f).rig,start);
  }
  assert.equal(at(attack('Kickboxing','Uppercut').f).clip,'kickUpper');
});
test('Kickboxing body kicks drive forward while Taekwondo leans away, and both rechamber',()=>{
  const {f}=attack('Kickboxing','Kick'),body=at(f),tae=at(attack('Taekwondo','Kick').f);
  assert.ok(body.rig[3]>.3&&tae.rig[3]<-.5);assert.ok(body.p.front.tip[1]>tae.p.front.tip[1]+8);
  assert.ok(Math.abs(body.rig[10])<.1);f.attack.elapsed=f.attack.contactAt+(f.attack.duration-f.attack.contactAt)*.42;
  assert.ok(Math.abs(cinematicSample(f).rig[10])>1.8);assert.equal(f.z,0);
});
test('all three refined disciplines keep valid full-cycle bones and planted supports across legal moves',()=>{
  for(const style of ['Ninja','Judo','Kickboxing'])for(const name of ['Punch','Kick','Uppercut','Grab','Dash'])for(const variant of [0,1]){
    const {f}=attack(style,name,variant);
    for(let i=0;i<=90;i++){
      f.attack.elapsed=f.attack.duration*i/90;const s=cinematicSample(f),p=rigPose(s.rig,s.contacts);
      for(const arm of [p.main,p.off]){assert.ok(Math.abs(dist(p.shoulder,arm.joint)-23)<1e-6);assert.ok(Math.abs(dist(arm.joint,arm.tip)-23)<1e-6);}
      for(const [j,leg]of[p.front,p.back].entries()){
        assert.ok(Math.abs(dist(p.hip,leg.joint)-29)<1e-6);assert.ok(Math.abs(dist(leg.joint,leg.tip)-29)<1e-6);
        if(s.contacts[j])assert.ok(Math.abs(leg.tip[1])<1e-6);
      }
    }
  }
});

test('a guarded low sweep stays at the shin rather than becoming a high kick',()=>{
  const {w,f,target}=attack('Ninja','Kick');target.defense={kind:'guard',duration:.32,elapsed:.1,level:'low'};
  const d=new MotionDirector();f.attack.elapsed=f.attack.contactAt;d.observe(w);
  const p=d.poseFor(f,.18),tp=d.poseFor(target,.18);
  assert.ok(p.front.tip[1]>-48);assert.ok(tp.front.tip[1]<-4);assert.ok(Math.abs(tp.back.tip[1])<1e-6);
});
