import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../app.js?v=20261205-boxing-weight';
import { cinematicSample, sampleRig, rigPose, CINEMATIC_CLIPS } from '../cinematic-rig.js?v=20261205-boxing-weight';
import { MotionDirector, fighterScale, visualPose } from '../motion-director.js?v=20261205-boxing-weight';
import { judoHeldPose } from '../grappling-motion.js?v=20261205-boxing-weight';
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
