import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../app.js?v=20261201-discipline-motion';
import { MotionDirector } from '../motion-director.js?v=20261201-discipline-motion';
import { STUDY_PAIRS, normalizeStudyPair, sampleDisciplineStudy } from '../discipline-studies.js?v=20261201-discipline-motion';

test('study selection validates URL values and exposes a separate focused pair for each refinement',()=>{
  for(const value of [null,'nope','__proto__','constructor'])assert.equal(normalizeStudyPair(value),'classic');
  assert.deepEqual(STUDY_PAIRS.ninja.styles,['Ninja','Kickboxing']);
  assert.deepEqual(STUDY_PAIRS.judo.styles,['Judo','Kickboxing']);
  assert.deepEqual(STUDY_PAIRS.kickboxing.styles,['Kickboxing','Boxing']);
});
test('every selectable study has finite complete-cycle geometry without changing fighters, stats, time or RNG',()=>{
  for(const [key,config]of Object.entries(STUDY_PAIRS)){
    const world=new Match(12,2,{styles:config.styles}),reference=new Match(12,2,{styles:config.styles});
    const before=structuredClone(world.fighters),director=new MotionDirector();let holds=0;
    for(let tick=0;tick<config.duration*120;tick++){
      const time=tick/120,fighters=sampleDisciplineStudy(world.fighters,key,time);director.observe({fighters,events:[],time});
      for(const [i,f]of fighters.entries()){
        const p=director.poseFor(f,time,world.fighters[i]);
        if(f.heldBy!=null)holds++;
        for(const point of [p.hip,p.shoulder,p.head,p.main.tip,p.off.tip,p.front.tip,p.back.tip])assert.ok(point.every(Number.isFinite),`${key}/${time}`);
        assert.ok(Number.isFinite(p.rotation));assert.ok(f.alive);
        if(key!=='judo')assert.equal(f.z,0);
      }
    }
    if(key==='judo')assert.ok(holds>70);
    assert.deepEqual(structuredClone(world.fighters),before);assert.equal(world.time,0);assert.equal(world.stats.hits,0);assert.equal(world.eliminations.length,0);assert.equal(world.rng(),reference.rng());
  }
});
test('Judo study catch, pull and release agree with the staged holder and victim relationship',()=>{
  const bases=new Match(12,2,{styles:STUDY_PAIRS.judo.styles}).fighters;
  const [holder,victim]=sampleDisciplineStudy(bases,'judo',2.38);
  assert.equal(holder.holdingId,victim.id);assert.equal(victim.heldBy,holder.id);assert.ok(victim.heldProgress>.5);
  assert.equal(victim.heldStyle,'Judo');assert.equal(holder.z,0);
  const [released,flying]=sampleDisciplineStudy(bases,'judo',2.6);
  assert.equal(released.holdingId,null);assert.equal(flying.heldBy,null);assert.ok(flying.z>0);assert.equal(released.attack.resolved,true);
});
