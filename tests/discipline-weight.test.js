import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../app.js?v=20261205-discipline-weight';
import { cinematicSample, sampleRig, rigPose, CINEMATIC_CLIPS } from '../cinematic-rig.js?v=20261205-discipline-weight';
import { MotionDirector, fighterScale, visualPose } from '../motion-director.js?v=20261205-discipline-weight';
import { judoHeldPose } from '../grappling-motion.js?v=20261205-discipline-weight';
import { contactCues, strikeIdentity, alignContact } from '../exchange-motion.js?v=20261205-discipline-weight';
import { STUDY_PAIRS, sampleDisciplineStudy } from '../discipline-studies.js?v=20261205-discipline-weight';
import { studyContact } from '../motion-study.js?v=20261205-discipline-weight';
const dist = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
function scene(style, name, variant=0, facing=1) {
  const w=new Match(12,2,{styles:[style,'Boxing']}),[a,b]=w.fighters;
  Object.assign(a,{x:500,y:400,cooldown:0,facing}); Object.assign(b,{x:500+45*facing,y:400,facing:-facing,readyAt:100});
  a.attackVariants[name]=variant; assert.ok(a.startAttack(name,b)); return {w,a,b};
}
test('each discipline releases its body in a different order instead of borrowing Boxing cadence',()=>{
  const ninja=CINEMATIC_CLIPS.ninjaPalm,nload=sampleRig(ninja,.1),ndrive=sampleRig(ninja,.21);
  assert.ok(ndrive[0]>nload[0]+5); assert.ok(Math.abs(ndrive[5]-nload[5])<1e-12); assert.ok(Math.abs(ndrive[3]-nload[3])<1e-12);
  const judo=CINEMATIC_CLIPS.judoPush,jload=sampleRig(judo,.16),jdrive=sampleRig(judo,.21);
  assert.ok(jdrive[5]>jload[5]+.2); assert.ok(Math.abs(jdrive[0]-jload[0])<2,'Judo reaches before driving the hips');
  const kick=CINEMATIC_CLIPS.bodyKick,kload=sampleRig(kick,.15),kdrive=sampleRig(kick,.31);
  assert.ok(kdrive[0]>kload[0]+10); assert.ok(Math.abs(kdrive[10])>1.6,'Kickboxing loads the hip before snapping the shin');
  for(const name of ['sideKick','roundhouse','backKick']){
    const load=sampleRig(CINEMATIC_CLIPS[name],.13),drive=sampleRig(CINEMATIC_CLIPS[name],.31);
    assert.ok(Math.abs(drive[10])>1.9,'Taekwondo retains a deep knee chamber');
    assert.ok(Math.abs(drive[2]-load[2])>.03,'waist has already released');
    assert.ok(Math.abs(sampleRig(CINEMATIC_CLIPS[name],.4)[10])<.1);
    assert.ok(Math.abs(sampleRig(CINEMATIC_CLIPS[name],.60)[10])>1.9,'rechamber before lowering');
  }
});
test('new strike sequences preserve exact authored bones, grounded support and contact timing throughout mirrored cycles',()=>{
  for(const style of ['Ninja','Judo','Kickboxing','Taekwondo'])for(const name of ['Punch','Kick','Uppercut'])for(const facing of [-1,1])for(const variant of [0,1]){
    const {a}=scene(style,name,variant,facing),d=new MotionDirector(),contact=a.attack.contactAt;let previous;
    for(let tick=0;tick<=100;tick++){
      const t=a.attack.duration*tick/100;a.attack.elapsed=t;
      const s=cinematicSample(a),p=rigPose(s.rig,s.contacts),live=d.poseFor(a,t),scale=fighterScale(a);
      assert.equal(s.contact,contact);assert.equal(a.z,0);
      for(const arm of [p.main,p.off]){assert.ok(Math.abs(dist(p.shoulder,arm.joint)-23)<1e-6);assert.ok(Math.abs(dist(arm.joint,arm.tip)-23)<1e-6);}
      assert.ok(Math.abs(dist(p.hip,p.waist)-18)<1e-6);assert.ok(Math.abs(dist(p.waist,p.shoulder)-21)<1e-6);
      const feet=[live.front,live.back].map(l=>[a.x+l.tip[0]*scale*facing,a.y+l.tip[1]*scale]);
      for(const [i,leg]of [p.front,p.back].entries()){
        assert.ok(Math.abs(dist(p.hip,leg.joint)-29)<1e-6);assert.ok(Math.abs(dist(leg.joint,leg.tip)-29)<1e-6);
        if(s.contacts[i])assert.ok(Math.abs(leg.tip[1])<1e-6);
        if(previous?.planted[i]&&live.planted[i])assert.ok(dist(previous.feet[i],feet[i])<1e-6);
      }
      previous={feet,planted:live.planted};
    }
  }
});
test('Judo pull precedes hip drive and a held victim pauses on the loaded hip before release',()=>{
  const keys=CINEMATIC_CLIPS.hipThrow,pull=sampleRig(keys,.25),load=sampleRig(keys,.46),drive=sampleRig(keys,.53);
  assert.ok(pull[6]>.8&&pull[8]>.8);assert.ok(load[1]>pull[1]+8);
  assert.ok(drive[0]>load[0]+6&&drive[2]>load[2]+.4);assert.ok(drive[3]<0,'hips release before the chest');
  const {b}=scene('Judo','Grab'); Object.assign(b,{heldBy:0,heldStyle:'Judo'});
  const at=t=>{b.heldProgress=t;return judoHeldPose(b,visualPose(Object.assign(Object.create(Object.getPrototypeOf(b)),b,{heldBy:null})));};
  assert.ok(Math.abs(at(.68).rotation-at(.8).rotation)<1e-8);
  assert.ok(Math.abs(at(.98).rotation-at(.8).rotation)>.45);
  b.heldBy=null;const raw=visualPose(b);assert.equal(judoHeldPose(b,raw),raw);
});
test('real contacts retain each discipline and variant after interruption; body and head impacts propagate differently',()=>{
  const cases=[['Ninja','Punch',0,'palm','body'],['Ninja','Punch',1,'backPalm','body'],['Ninja','Kick',0,'sweep','low'],
    ['Ninja','Dash',0,'rush','body'],['Ninja','Uppercut',0,'risingPalm','head'],
    ['Judo','Punch',0,'judoPush','head'],['Judo','Punch',1,'collarPush','head'],['Judo','Kick',0,'reap','low'],['Judo','Uppercut',0,'judoLift','head'],
    ['Kickboxing','Punch',0,'kickJab','head'],['Kickboxing','Punch',1,'kickCross','head'],['Kickboxing','Kick',0,'bodyKick','body'],
    ['Kickboxing','Kick',1,'heelKick','body'],['Kickboxing','Uppercut',0,'kickUpper','head'],
    ['Taekwondo','Kick',0,'sideKick','body'],['Taekwondo','Kick',1,'roundhouse','head']];
  const reactions=new Map();
  for(const [style,name,variant,strike,level]of cases){
    const {w,a,b}=scene(style,name,variant);w.rng=()=>.5;
    assert.equal(contactCues(w).size,0);assert.ok(a.hit(b,w,name));a.receiveHit(1,-50,0,0);assert.equal(a.attack,null);
    const cue=contactCues(w).get(b.id);assert.equal(cue.strike,strike);assert.equal(cue.level,level);
    const immediate=cinematicSample(b,cue),saved=structuredClone(w.fighters);
    if(level==='head')assert.equal(immediate.rig[0],0);else assert.ok(Math.abs(immediate.rig[0])>0);
    w.time=.025;const peak=cinematicSample(b,contactCues(w).get(b.id));reactions.set(strike,peak.rig);
    assert.equal(b.z,0);assert.equal(b.vz,0);assert.deepEqual(structuredClone(w.fighters),saved);
    w.time=.3;assert.equal(contactCues(w).size,0);
  }
  assert.notDeepEqual(reactions.get('palm'),reactions.get('bodyKick'));
  assert.notDeepEqual(reactions.get('bodyKick'),reactions.get('sideKick'));
  assert.notDeepEqual(reactions.get('sweep'),reactions.get('reap'));
  const {w,a,b}=scene('Taekwondo','Kick',2); // Third kick is a real signature after the age gate.
  a.attack=null;a.age=2;a.attackVariants.Kick=2;a.cooldown=0;assert.ok(a.startAttack('Kick',b));w.rng=()=>.5;
  assert.ok(a.attack.signature);assert.ok(a.hit(b,w,'Kick'));assert.equal(contactCues(w).get(b.id).strike,'hookKick');
});
test('all study responses derive their identity from the authored source rather than the current attacker state',()=>{
  for(const [key,config]of Object.entries(STUDY_PAIRS)){
    if(!config.responses)continue;
    const bases=new Match(12,2,{styles:config.styles}).fighters;
    for(const response of config.responses){
      const metadata=studyContact(config.attacks,config.styles,response);
      assert.ok(metadata.strike,`${key}/${response.at} must pair with its source`);
      const actors=sampleDisciplineStudy(bases,key,response.at+.00001),cue=actors[response.actor].visualCue;
      assert.equal(cue.strike,metadata.strike);assert.equal(cue.level,response.level||metadata.level);
    }
    assert.deepEqual(studyContact(config.attacks,config.styles,{at:99,actor:1}),{});
  }
  assert.equal(strikeIdentity({style:'Unknown',name:'Punch'}),undefined);
});
test('all refined styles preserve misses, real guard compression, interruption and inert KO silhouettes',()=>{
  for(const style of ['Ninja','Judo','Kickboxing','Taekwondo']){
    const name=['Kickboxing','Taekwondo'].includes(style)?'Kick':'Punch';
    const miss=scene(style,name);miss.b.x=1000;miss.w.rng=()=>{throw Error('miss consumed RNG');};
    assert.equal(miss.a.hit(miss.b,miss.w,name),false);assert.equal(contactCues(miss.w).size,0);
    const {w,a,b}=scene(style,name);w.rng=()=>.5;assert.ok(b.startDefense('guard',a,w));b.defense.elapsed=.08;
    assert.ok(a.hit(b,w,name));const cue=contactCues(w).get(b.id);assert.equal(cue.kind,'block');w.time=.025;
    const d=new MotionDirector();d.observe(w);const p=d.poseFor(b,w.time);assert.equal(p.clip,'guard');assert.equal(b.stun,0);
    a.receiveHit(1,30,0,0);assert.equal(a.attack,null);assert.equal(cinematicSample(a).clip,'hit');
    b.receiveHit(999,30,0,0,{move:name,style});b.settleDeath(w);
    const rest=d.poseFor(b,w.time+.01);assert.equal(rest.corpse,true);assert.deepEqual(d.poseFor(b,20),rest);
  }
});
test('an unreachable recoil cannot flatten a high kick and a close Taekwondo study keeps a real high contact',()=>{
  const {a,b}=scene('Taekwondo','Kick',1);a.attack.elapsed=a.attack.contactAt;
  const raw=visualPose(a);b.x=800;
  assert.equal(alignContact(a,raw,b,visualPose(b),fighterScale(a),fighterScale(b)),raw);
  const bases=new Match(12,2,{styles:STUDY_PAIRS.taekwondo.styles}).fighters;
  const actors=sampleDisciplineStudy(bases,'taekwondo',3.47001),d=new MotionDirector();
  d.observe({fighters:actors,time:3.47001,events:[]});
  const [attacker,target]=actors,p=d.poseFor(attacker,3.47001),tp=d.poseFor(target,3.47001);
  const foot=[attacker.x+p.front.tip[0]*fighterScale(attacker),p.front.tip[1]*fighterScale(attacker)];
  const head=[target.x+tp.head[0]*fighterScale(target)*target.facing,(tp.head[1]+5)*fighterScale(target)];
  assert.ok(dist(foot,head)<1,'authored close study reaches the head at the real contact marker');
  assert.ok(p.front.tip[1]<-65,'a high hook kick stays above body height');
});
