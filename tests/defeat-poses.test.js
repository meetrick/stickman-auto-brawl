import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../app.js?v=20261205-discipline-weight';
import { computePose } from '../pose.js?v=20261205-discipline-weight';
import { captureDefeat, DEFEAT_KINDS, restingDefeatPose } from '../defeat-pose.js?v=20261205-discipline-weight';
import { resolveDominoes } from '../collisions.js?v=20261205-discipline-weight';
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const cases=[['Punch','Boxing','back'],['Kick','Kickboxing','curl'],['Kick','Ninja','trip'],['Dash','Ninja','stretch'],['Grab','Judo','prone']];
test('actual lethal contacts select the five context-specific floor poses once',()=>{
  for(const [move,style,kind]of cases){
    const w=new Match(12,2,{styles:[style,'Boxing']}),[a,f]=w.fighters;
    Object.assign(a,{x:500,y:400,cooldown:0});Object.assign(f,{x:530,y:400,hp:1,facing:-1});w.rng=()=>.5;
    a.startAttack(move,f);assert.ok(a.hit(f,w,move));assert.equal(f.defeat.kind,kind);assert.ok(Object.isFrozen(f.defeat));
    const descriptor=f.defeat;assert.equal(f.receiveHit(1,-900,0,900),false);assert.equal(f.defeat,descriptor);
    f.settleDeath(w);assert.equal(computePose(f).defeatKind,kind);assert.equal(computePose(f).corpse,true);
  }
});
test('all floor forms retain exact bones, distinct silhouettes and mirrored directions',()=>{
  const f=new Match(12,2).fighters[0],signatures=new Set();f.hp=0;f.z=0;
  for(const kind of DEFEAT_KINDS)for(let variation=0;variation<8;variation++)for(const style of ['Ninja','Boxing','Judo','Kickboxing','Taekwondo']){
    f.defeat={kind,variation,style,direction:1};const p=restingDefeatPose(f);
    assert.ok(Math.abs(dist(p.hip,p.waist)-18)<1e-6);assert.ok(Math.abs(dist(p.waist,p.shoulder)-21)<1e-6);assert.ok(Math.abs(dist(p.shoulder,p.head)-16)<1e-6);
    for(const limb of [p.main,p.off]){assert.ok(Math.abs(dist(p.shoulder,limb.joint)-23)<1e-6);assert.ok(Math.abs(dist(limb.joint,limb.tip)-23)<1e-6);}
    for(const limb of [p.front,p.back]){assert.ok(Math.abs(dist(p.hip,limb.joint)-29)<1e-6);assert.ok(Math.abs(dist(limb.joint,limb.tip)-29)<1e-6);}
    f.defeat={...f.defeat,direction:-1};const mirrored=restingDefeatPose(f);
    for(const key of ['hip','waist','shoulder','head'])assert.deepEqual(mirrored[key],[-p[key][0],p[key][1]]);
    if(!variation&&style==='Boxing')signatures.add(JSON.stringify([p.main,p.off,p.front,p.back]));
  }
  assert.equal(signatures.size,5);
});
test('pose variety does not depend on display names, elapsed time or combat RNG',()=>{
  const a=new Match(72,3),b=new Match(72,3),f=a.fighters[0];
  const d=captureDefeat(f,200,0,0,{move:'Punch',style:'Boxing'});f.name='다른 이름';assert.deepEqual(captureDefeat(f,200,0,0,{move:'Punch',style:'Boxing'}),d);
  f.receiveHit(999,200,0,0,{move:'Punch',style:'Boxing'});f.settleDeath(a);const before=structuredClone(f),p=computePose(f);
  for(let i=0;i<1000;i++)f.update(1/120,a);assert.deepEqual(structuredClone(f),before);f.age+=99;assert.deepEqual(computePose(f),p);
  assert.equal(a.rng(),b.rng());
});
test('a fatal allied body collision retains its collateral origin and stretched final pose',()=>{
  const w=new Match(12,3,{names:['A','A','B']}),[a,f]=w.fighters;
  Object.assign(a,{x:500,y:400});Object.assign(f,{x:530,y:400,hp:1});
  a.receiveHit(1,450,0,200);a.previous={x:500,y:400,z:20};a.x=530;a.z=25;resolveDominoes(w);
  assert.equal(w.stats.dominoes,1);assert.equal(f.hp,0);assert.equal(f.defeat.kind,'stretch');
});

test('descending bodies blend by height into the final pose with exact bones and no post-landing clock',()=>{
  const f=new Match(12,3).fighters[0];f.hp=0;
  for(const kind of DEFEAT_KINDS)for(const spin of [-9,-3,0,3,9]){
    f.defeat={kind,direction:spin<0?-1:1,variation:3,style:f.style};f.angularVelocity=spin<0?-4:4;f.tumble=spin;f.vz=-300;
    for(const height of [30,23,18,12,6,.001]){
      f.z=height;const before=structuredClone(f),p=computePose(f);assert.deepEqual(structuredClone(f),before);
      if(height<24){
        assert.ok(p.landingBlend>0&&p.landingBlend<=1);
        assert.ok(Math.abs(dist(p.hip,p.waist)-18)<1e-6);assert.ok(Math.abs(dist(p.waist,p.shoulder)-21)<1e-6);
        for(const limb of [p.main,p.off]){assert.ok(Math.abs(dist(p.shoulder,limb.joint)-23)<1e-6);assert.ok(Math.abs(dist(limb.joint,limb.tip)-23)<1e-6);}
        for(const limb of [p.front,p.back]){assert.ok(Math.abs(dist(p.hip,limb.joint)-29)<1e-6);assert.ok(Math.abs(dist(limb.joint,limb.tip)-29)<1e-6);}
      }
      if(height===.001){const rest=restingDefeatPose(f);for(const key of ['hip','shoulder','head'])assert.ok(dist(p[key],rest[key])<.001);}
    }
    f.z=0;const final=computePose(f);f.age+=100;f.tumble+=1;assert.deepEqual(computePose(f),final);
  }
});
test('rising or high KO bodies keep their physical flight pose and collateral status',()=>{
  const w=new Match(12,3),f=w.fighters[0];f.receiveHit(999,400,0,200,{move:'Grab'});
  for(const [z,vz]of [[10,100],[30,-300]]){f.z=z;f.vz=vz;const p=computePose(f);assert.equal(p.landingBlend,undefined);assert.equal(p.rotation,f.tumble);assert.equal(f.collateralActive,true);}
});

test('small knock-ups do not jump halfway into a floor pose at the apex',()=>{
  const w=new Match(12,3),f=w.fighters[0];f.receiveHit(999,200,0,145,{move:'Grab'});
  assert.ok(f.defeat.landingHeight<10);
  f.z=9;f.vz=-1;assert.equal(computePose(f).landingBlend,undefined);
  f.z=f.defeat.landingHeight*.5;f.vz=-100;assert.ok(Math.abs(computePose(f).landingBlend-.5)<1e-6);
});
