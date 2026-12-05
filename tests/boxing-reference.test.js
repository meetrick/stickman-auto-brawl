import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../app.js?v=20261205-discipline-weight';
import { cinematicSample, rigPose, sampleRig, CINEMATIC_CLIPS } from '../cinematic-rig.js?v=20261205-discipline-weight';
import { contactCues, alignContact } from '../exchange-motion.js?v=20261205-discipline-weight';
import { MotionDirector, visualPose, fighterScale } from '../motion-director.js?v=20261205-discipline-weight';
import { sampleDisciplineStudy, STUDY_PAIRS } from '../discipline-studies.js?v=20261205-discipline-weight';

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function scene(kind, facing = 1) {
  const w = new Match(12, 2, { styles: ['Boxing', 'Boxing'] }), [a, b] = w.fighters;
  Object.assign(a, { x: 500, y: 400, facing, cooldown: 0, age: 2 });
  Object.assign(b, { x: 500 + 58 * facing, y: 400, facing: -facing });
  a.attackVariants.Punch = kind === 'hook' ? 2 : kind === 'cross' ? 1 : 0;
  assert.ok(a.startAttack(kind === 'uppercut' ? 'Uppercut' : 'Punch', b));
  return { w, a, b };
}
test('Boxing weight release leads the chest and hand, then the guard returns before the torso', () => {
  for (const kind of ['jab', 'cross', 'hook', 'uppercut']) {
    const clip = CINEMATIC_CLIPS[kind], load = sampleRig(clip, .14), drive = sampleRig(clip, .23);
    const hand = kind === 'cross' ? 7 : 5;
    assert.ok(drive[0] > load[0] + 3, kind);
    for (let i = 3; i <= 8; i++) assert.ok(Math.abs(drive[i] - load[i]) < 1e-12, 'chest and arms have not released yet');
    const chest = sampleRig(clip, .31);
    assert.ok(chest[3] > drive[3] + .1);
    assert.equal(chest[hand], drive[hand], 'hand stays coiled while the chest starts');
    const hit = rigPose(sampleRig(clip, .4)), folded = rigPose(sampleRig(clip, .59));
    const limb = kind === 'cross' ? 'off' : 'main';
    assert.ok(dist(folded.shoulder, folded[limb].tip) < dist(hit.shoulder, hit[limb].tip) - 6);
    assert.ok(sampleRig(clip, .59)[3] > .3, 'weight remains forward during hand recovery');
    const guard = kind === 'cross' ? 'main' : 'off';
    assert.ok(dist(hit.shoulder, hit[guard].tip) < 29, 'non-striking hand stays folded');
  }
});
test('complete Boxing cycles keep exact bones, planted feet, real timing and bent hooks in either direction', () => {
  for (const facing of [-1, 1]) for (const kind of ['jab', 'cross', 'hook', 'uppercut']) {
    const { a } = scene(kind, facing), director = new MotionDirector();
    const contact = a.attack.contactAt; let prior;
    for (let tick = 0; tick <= 240; tick++) {
      const t = a.attack.duration * tick / 240; a.attack.elapsed = t;
      const s = cinematicSample(a), p = rigPose(s.rig, s.contacts), live = director.poseFor(a, t), scale = fighterScale(a);
      assert.equal(s.contact, contact);
      for (const arm of [p.main, p.off]) for (const [start, end] of [[p.shoulder, arm.joint], [arm.joint, arm.tip]]) assert.ok(Math.abs(dist(start, end) - 23) < 1e-6);
      const feet = [live.front, live.back].map(l => [a.x + l.tip[0] * scale * facing, a.y + l.tip[1] * scale]);
      for (const foot of feet) assert.equal(foot[1], 400);
      if (prior) for (let i = 0; i < 2; i++) if (prior.planted[i] && live.planted[i]) assert.ok(dist(prior.feet[i], feet[i]) < 1e-6);
      prior = { feet, planted: live.planted };
      assert.equal(a.z, 0);
    }
  }
});
test('hook contact correction preserves a bent elbow instead of straightening into a jab', () => {
  for (const facing of [-1, 1]) for (const gap of [42, 58, 65]) {
    const { a, b } = scene('hook', facing); b.x = a.x + gap * facing;
    a.attack.elapsed = a.attack.contactAt;
    const raw = visualPose(a), p = alignContact(a, raw, b, visualPose(b), fighterScale(a), fighterScale(b));
    assert.ok(dist(p.shoulder, p.main.tip) <= 39.000001);
    assert.ok(Math.abs(dist(p.shoulder, p.main.joint) - 23) < 1e-6);
    assert.ok(Math.abs(dist(p.main.joint, p.main.tip) - 23) < 1e-6);
    assert.deepEqual(p.front, raw.front); assert.deepEqual(p.back, raw.back);
  }
});
test('actual Boxing hits retain strike identity after the attacker changes and recoil travels head to hips', () => {
  const samples = {};
  for (const kind of ['jab', 'cross', 'hook', 'uppercut']) {
    const { w, a, b } = scene(kind); w.rng = () => .5;
    assert.equal(contactCues(w).size, 0, 'windup alone must not create a reaction');
    assert.ok(a.hit(b, w, a.attack.name)); a.attack = null;
    const cue = contactCues(w).get(b.id); assert.equal(cue.strike, kind);
    const immediate = cinematicSample(b, cue);
    assert.equal(immediate.rig[0], 0, 'hips have not responded on the first contact frame');
    assert.ok(Math.abs(immediate.rig[4]) > 0, 'head reacts immediately');
    w.time = .025; const peak = cinematicSample(b, contactCues(w).get(b.id));
    assert.ok(Math.abs(peak.rig[0]) > 1); samples[kind] = peak;
    w.time = .3; assert.equal(contactCues(w).size, 0);
  }
  assert.ok(Math.abs(samples.hook.rig[3]) > Math.abs(samples.cross.rig[3]));
  assert.ok(Math.abs(samples.cross.rig[3]) > Math.abs(samples.jab.rig[3]));
  assert.ok(Math.abs(samples.uppercut.rig[4]) > Math.abs(samples.jab.rig[4]));
});
test('Boxing study pairs a guard, cross, curved hook and slip/counter without scoring or fake hit reactions', () => {
  const w = new Match(12, 2, { styles: STUDY_PAIRS.boxing.styles }), before = structuredClone(w.fighters);
  for (const [time, kind] of [[1.70001, 'block'], [2.18001, 'head'], [2.98001, 'head'], [4.58001, 'head']]) {
    const [a, b] = sampleDisciplineStudy(w.fighters, 'boxing', time);
    assert.ok(a.attack); assert.equal(b.visualCue.kind, kind);
    if (time > 2.9 && time < 3) { assert.ok(a.attack.signature); assert.equal(b.visualCue.strike, 'hook'); }
    if (time > 4.5) assert.equal(a.attack.counter, true);
    const director = new MotionDirector(); director.observe({ fighters: [a, b], time, events: [] });
    for (const f of [a, b]) assert.ok(director.poseFor(f, time).head.every(Number.isFinite));
  }
  const [slip, miss] = sampleDisciplineStudy(w.fighters, 'boxing', 4.20001);
  assert.equal(slip.defense.kind, 'dodge'); assert.ok(miss.attack);
  assert.equal(slip.visualCue, null); assert.equal(slip.stun, 0);
  const raw = visualPose(miss);
  assert.equal(alignContact(miss, raw, slip, visualPose(slip), fighterScale(miss), fighterScale(slip)), raw,
    'contact correction must not chase a dodging head in the staged study');
  assert.deepEqual(structuredClone(w.fighters), before); assert.equal(w.stats.hits, 0);
});
test('interrupted Boxing attacks yield to a real hit and a settled KO never keeps a strike reaction', () => {
  const { w, a, b } = scene('hook'); w.rng = () => .5;
  assert.ok(b.hit(a, w, 'Punch')); assert.equal(a.attack, null);
  const director = new MotionDirector(); director.observe(w);
  assert.equal(director.poseFor(a, 0).clip, 'hit');
  a.receiveHit(999, -100, 0, 0, { move: 'Punch', style: 'Boxing' }); a.settleDeath(w);
  const rest = director.poseFor(a, .01); assert.equal(rest.corpse, true);
  assert.deepEqual(director.poseFor(a, 10), rest);
});
